// Mermaid Editor (web version) – canvas logic, Mermaid code generation and import.
// Runs entirely in the browser; nothing is sent to a server.
// UI strings live in i18n.js (t(), LANG, applyI18n, setLang).
'use strict';

// ---------------------------------------------------------------- definitions
const SHAPES = {
  rect:          { open: '[',  close: ']' },
  round:         { open: '(',  close: ')' },
  stadium:       { open: '([', close: '])' },
  subroutine:    { open: '[[', close: ']]' },
  cylinder:      { open: '[(', close: ')]' },
  circle:        { open: '((', close: '))' },
  rhombus:       { open: '{',  close: '}' },
  hexagon:       { open: '{{', close: '}}' },
  parallelogram: { open: '[/', close: '/]' },
};
const EDGES = {
  arrow:      { op: '-->',  dash: '',    width: 1.6, end: true,  start: false },
  open:       { op: '---',  dash: '',    width: 1.6, end: false, start: false },
  dotted:     { op: '-.->', dash: '4 4', width: 1.6, end: true,  start: false },
  dottedOpen: { op: '-.-',  dash: '4 4', width: 1.6, end: false, start: false },
  thick:      { op: '==>',  dash: '',    width: 3.5, end: true,  start: false },
  both:       { op: '<-->', dash: '',    width: 1.6, end: true,  start: true },
};
const DEFAULT_FILL = '#ECECFF', DEFAULT_STROKE = '#9370DB';   // colors of the Mermaid "default" theme
const COLORS = [
  { key: 'default', fill: null,      stroke: null },
  { key: 'blue',    fill: '#dbeafe', stroke: '#2563eb' },
  { key: 'green',   fill: '#dcfce7', stroke: '#16a34a' },
  { key: 'yellow',  fill: '#fef9c3', stroke: '#ca8a04' },
  { key: 'orange',  fill: '#ffedd5', stroke: '#ea580c' },
  { key: 'red',     fill: '#fee2e2', stroke: '#dc2626' },
  { key: 'purple',  fill: '#f3e8ff', stroke: '#9333ea' },
  { key: 'gray',    fill: '#f3f4f6', stroke: '#4b5563' },
];
const tr = t;   // alias for places where a local variable is named t
const STORE_KEY = 'mermaidWebEditor.state.v1';
const GRID = 10;

// ---------------------------------------------------------------- state
let state = exampleState();
let sel = null;                 // {kind:'node'|'edge', id}
let drag = null;                // mouse action in progress
const undoStack = [], redoStack = [];
const defaults = { shape: 'rect', color: 0, edge: 'arrow' };

function exampleState() {
  return {
    dir: 'TB', nextId: 4,
    nodes: [
      { id: 'n1', x: 300, y: 80,  text: t('example.start'),   shape: 'stadium', color: 0 },
      { id: 'n2', x: 300, y: 190, text: t('example.process'), shape: 'rect',    color: 0 },
      { id: 'n3', x: 300, y: 310, text: t('example.done'),    shape: 'rhombus', color: 0 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', type: 'arrow', label: '' },
      { id: 'e2', from: 'n2', to: 'n3', type: 'arrow', label: '' },
      { id: 'e3', from: 'n3', to: 'n2', type: 'dotted', label: t('example.no') },
    ],
    edgeNext: 4,
  };
}

// ---------------------------------------------------------------- helpers
const $ = (id) => document.getElementById(id);
const svg = $('canvas'), layer = $('layer');
const measureCtx = document.createElement('canvas').getContext('2d');

function textWidth(s, size = 14) {
  measureCtx.font = `${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  return measureCtx.measureText(s).width;
}
const splitLines = (t) => String(t).split(/<br\s*\/?>/i);
const escXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const node = (id) => state.nodes.find((n) => n.id === id);
const edge = (id) => state.edges.find((e) => e.id === id);
const snap = (v) => Math.round(v / GRID) * GRID;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 1600);
}

function svgPoint(ev) {
  const p = svg.createSVGPoint();
  p.x = ev.clientX; p.y = ev.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

// ---------------------------------------------------------------- geometry
function nodeSize(n) {
  const lines = splitLines(n.text || ' ');
  const tw = Math.max(20, ...lines.map((l) => textWidth(l)));
  const th = lines.length * 18;
  let w = tw + 32, h = th + 22;
  switch (n.shape) {
    case 'circle': w = h = Math.max(tw + 28, th + 28, 50); break;
    case 'rhombus': w = Math.max(tw * 1.5 + 34, 90); h = Math.max(th * 1.6 + 34, 64); break;
    case 'hexagon': w += 26; break;
    case 'parallelogram': w += 30; break;
    case 'cylinder': h += 16; break;
    case 'subroutine': w += 16; break;
  }
  return { w, h };
}

// point on the node border in the direction of (tx, ty)
function borderPoint(n, tx, ty) {
  const { w, h } = nodeSize(n);
  const dx = tx - n.x, dy = ty - n.y;
  if (!dx && !dy) return { x: n.x, y: n.y };
  let t;
  if (n.shape === 'circle') t = (w / 2) / Math.hypot(dx, dy);
  else if (n.shape === 'rhombus') t = 1 / (Math.abs(dx) / (w / 2) + Math.abs(dy) / (h / 2));
  else t = Math.min((w / 2) / Math.abs(dx || 1e-9), (h / 2) / Math.abs(dy || 1e-9));
  return { x: n.x + dx * t, y: n.y + dy * t };
}

function nodeAt(p) {
  for (let i = state.nodes.length - 1; i >= 0; i--) {
    const n = state.nodes[i], { w, h } = nodeSize(n);
    if (Math.abs(p.x - n.x) <= w / 2 + 6 && Math.abs(p.y - n.y) <= h / 2 + 6) return n;
  }
  return null;
}

function shapeSvg(n, w, h, fill, stroke, sw) {
  const x = -w / 2, y = -h / 2;
  const a = `fill="${fill}" stroke="${stroke}" stroke-width="${sw}"`;
  switch (n.shape) {
    case 'round':   return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" ${a}/>`;
    case 'stadium': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${a}/>`;
    case 'subroutine':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>` +
        `<line x1="${x + 8}" y1="${y}" x2="${x + 8}" y2="${-y}" stroke="${stroke}" stroke-width="${sw}"/>` +
        `<line x1="${-x - 8}" y1="${y}" x2="${-x - 8}" y2="${-y}" stroke="${stroke}" stroke-width="${sw}"/>`;
    case 'cylinder': {
      const ry = 8, rx = w / 2, body = h - 2 * ry;
      return `<path d="M${x},${y + ry} a${rx},${ry} 0 0 0 ${w},0 a${rx},${ry} 0 0 0 ${-w},0 v${body} a${rx},${ry} 0 0 0 ${w},0 v${-body}" ${a}/>`;
    }
    case 'circle':  return `<circle r="${w / 2}" ${a}/>`;
    case 'rhombus': return `<polygon points="0,${y} ${-x},0 0,${-y} ${x},0" ${a}/>`;
    case 'hexagon': {
      const c = 14;
      return `<polygon points="${x + c},${y} ${-x - c},${y} ${-x},0 ${-x - c},${-y} ${x + c},${-y} ${x},0" ${a}/>`;
    }
    case 'parallelogram': {
      const c = 14;
      return `<polygon points="${x + c},${y} ${-x},${y} ${-x - c},${-y} ${x},${-y}" ${a}/>`;
    }
    default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${a}/>`;
  }
}

// ---------------------------------------------------------------- canvas rendering
function render() {
  let out = '';

  // links – parallel links between the same pair of nodes are spread into arcs
  const groups = new Map();
  for (const e of state.edges) {
    const key = [e.from, e.to].sort().join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  for (const e of state.edges) {
    const a = node(e.from), b = node(e.to);
    if (!a || !b) continue;
    const grp = groups.get([e.from, e.to].sort().join('|'));
    const i = grp.indexOf(e), m = grp.length;
    let off = (i - (m - 1) / 2) * 40;
    if (e.from > e.to) off = -off; // same normal orientation for both directions
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const px = -(b.y - a.y) / len, py = (b.x - a.x) / len;
    const cx = mx + px * off * 2, cy = my + py * off * 2;
    const p1 = borderPoint(a, off ? cx : b.x, off ? cy : b.y);
    const p2 = borderPoint(b, off ? cx : a.x, off ? cy : a.y);
    const d = off ? `M${p1.x},${p1.y} Q${cx},${cy} ${p2.x},${p2.y}` : `M${p1.x},${p1.y} L${p2.x},${p2.y}`;
    const st = EDGES[e.type] || EDGES.arrow;
    const isSel = sel && sel.kind === 'edge' && sel.id === e.id;
    const color = isSel ? 'var(--sel)' : '#333';
    const mk = isSel ? 'url(#arrowSel)' : 'url(#arrow)';
    out += `<g class="edge" data-kind="edge" data-id="${e.id}">` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${st.width}"` +
      (st.dash ? ` stroke-dasharray="${st.dash}"` : '') +
      (st.end ? ` marker-end="${mk}"` : '') + (st.start ? ` marker-start="${mk}"` : '') + `/>` +
      `<path class="hit" d="${d}"/>`;
    if (e.label) {
      const lx = off ? 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x : (p1.x + p2.x) / 2;
      const ly = off ? 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y : (p1.y + p2.y) / 2;
      const lines = splitLines(e.label);
      const lw = Math.max(...lines.map((l) => textWidth(l, 13))) + 10, lh = lines.length * 16 + 4;
      out += `<rect x="${lx - lw / 2}" y="${ly - lh / 2}" width="${lw}" height="${lh}" rx="3" fill="#fff" stroke="${isSel ? 'var(--sel)' : '#ddd'}"/>`;
      lines.forEach((l, k) => {
        out += `<text x="${lx}" y="${ly - lh / 2 + 15 + k * 16}" text-anchor="middle">${escXml(l)}</text>`;
      });
    }
    out += `</g>`;
  }

  // temporary line while dragging a link
  if (drag && drag.mode === 'connect') {
    const a = node(drag.from);
    out += `<line x1="${a.x}" y1="${a.y}" x2="${drag.x}" y2="${drag.y}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#arrow)"/>`;
  }

  // nodes
  for (const n of state.nodes) {
    const { w, h } = nodeSize(n);
    const c = COLORS[n.color] || COLORS[0];
    const isSel = sel && sel.kind === 'node' && sel.id === n.id;
    const isTarget = drag && drag.mode === 'connect' && drag.target === n.id;
    const stroke = isSel || isTarget ? 'var(--sel)' : (c.stroke || DEFAULT_STROKE);
    out += `<g class="node${isSel ? ' selected' : ''}" data-kind="node" data-id="${n.id}" transform="translate(${n.x},${n.y})">` +
      shapeSvg(n, w, h, c.fill || DEFAULT_FILL, stroke, isSel || isTarget ? 2.5 : 1.3);
    const lines = splitLines(n.text);
    lines.forEach((l, k) => {
      const y = (k - (lines.length - 1) / 2) * 18 + 5;
      out += `<text x="0" y="${y}" text-anchor="middle">${escXml(l)}</text>`;
    });
    out += `<circle class="handle" data-handle="1" cx="${w / 2 + 2}" cy="0" r="6"/></g>`;
  }
  layer.innerHTML = out;
}

// ---------------------------------------------------------------- Mermaid code
const escMermaid = (s) => String(s).replace(/"/g, '#quot;');

function generateCode() {
  const vertical = state.dir === 'TB' || state.dir === 'BT';
  const order = [...state.nodes].sort((a, b) => vertical
    ? (snapRow(a.y) - snapRow(b.y)) || (a.x - b.x)
    : (snapRow(a.x) - snapRow(b.x)) || (a.y - b.y));
  const idx = new Map(order.map((n, i) => [n.id, i]));
  const lines = [`flowchart ${state.dir}`];
  for (const n of order) {
    const s = SHAPES[n.shape] || SHAPES.rect;
    lines.push(`    ${n.id}${s.open}"${escMermaid(n.text)}"${s.close}`);
  }
  const edges = state.edges.filter((e) => idx.has(e.from) && idx.has(e.to))
    .sort((a, b) => (idx.get(a.from) - idx.get(b.from)) || (idx.get(a.to) - idx.get(b.to)));
  for (const e of edges) {
    const op = (EDGES[e.type] || EDGES.arrow).op;
    const lab = e.label ? `|"${escMermaid(e.label)}"|` : '';
    lines.push(`    ${e.from} ${op}${lab} ${e.to}`);
  }
  for (const n of order) {
    const c = COLORS[n.color];
    if (c && c.fill) lines.push(`    style ${n.id} fill:${c.fill},stroke:${c.stroke}`);
  }
  return lines.join('\n');
}
// nodes in roughly the same row/column (±30 px) count as one rank
const snapRow = (v) => Math.round(v / 60);

// ---------------------------------------------------------------- preview
let previewTimer = null, previewSeq = 0;
function schedulePreview(code) {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => renderPreview(code), 300);
}
async function renderPreview(code) {
  const box = $('preview');
  if (!window.mermaid) {
    box.innerHTML = `<div class="err">${escXml(t('preview.unavailable'))}</div>`;
    return;
  }
  const seq = ++previewSeq;
  try {
    const { svg: out } = await mermaid.render('mmdPreview' + seq, code);
    if (seq === previewSeq) box.innerHTML = out;
  } catch (err) {
    if (seq === previewSeq) box.innerHTML = `<div class="err">${escXml(t('preview.error'))}\n${escXml(err.message || err)}</div>`;
    document.getElementById('dmmdPreview' + seq)?.remove();
  }
}

// ---------------------------------------------------------------- update everything
function update({ save = true } = {}) {
  render();
  const code = generateCode();
  const ta = $('code');
  if (ta.value !== code) {
    ta.value = code;
    schedulePreview(code);
  }
  syncProps();
  $('btnUndo').disabled = !undoStack.length;
  $('btnRedo').disabled = !redoStack.length;
  if (save) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
  }
}

function pushUndo() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 200) undoStack.shift();
  redoStack.length = 0;
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  validateSel(); update();
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  validateSel(); update();
}
function validateSel() {
  if (sel && !(sel.kind === 'node' ? node(sel.id) : edge(sel.id))) sel = null;
}

// ---------------------------------------------------------------- operations
function addNode(x, y, text = t('node.default')) {
  pushUndo();
  const n = { id: 'n' + state.nextId++, x: snap(x), y: snap(y), text, shape: defaults.shape, color: defaults.color };
  state.nodes.push(n);
  sel = { kind: 'node', id: n.id };
  return n;
}
function addEdge(from, to) {
  const e = { id: 'e' + state.edgeNext++, from, to, type: defaults.edge, label: '' };
  state.edges.push(e);
  return e;
}
function deleteSelection() {
  if (!sel) return;
  pushUndo();
  if (sel.kind === 'node') {
    state.nodes = state.nodes.filter((n) => n.id !== sel.id);
    state.edges = state.edges.filter((e) => e.from !== sel.id && e.to !== sel.id);
  } else {
    state.edges = state.edges.filter((e) => e.id !== sel.id);
  }
  sel = null;
  update();
}
function focusText() {
  const t = $('propText');
  setTimeout(() => { t.focus(); t.select(); }, 0);
}

// ---------------------------------------------------------------- properties panel
function fillSelect(el, entries) {
  el.innerHTML = entries.map(([v, l]) => `<option value="${v}">${escXml(l)}</option>`).join('');
}
function fillSelects() {
  fillSelect($('propShape'), Object.keys(SHAPES).map((k) => [k, t('shape.' + k)]));
  fillSelect($('propEdge'), Object.keys(EDGES).map((k) => [k, t('edge.' + k)]));
  fillSelect($('propColor'), COLORS.map((c, i) => [i, t('color.' + c.key)]));
}
fillSelects();

function syncProps() {
  const t = $('propText');
  const n = sel && sel.kind === 'node' ? node(sel.id) : null;
  const e = sel && sel.kind === 'edge' ? edge(sel.id) : null;
  t.disabled = !sel;
  const val = n ? n.text : e ? e.label : '';
  if (document.activeElement !== t) t.value = val;
  t.placeholder = e ? tr('prop.edgePlaceholder') : tr('prop.placeholder');
  $('propShape').value = n ? n.shape : defaults.shape;
  $('propColor').value = String(n ? n.color : defaults.color);
  $('propEdge').value = e ? e.type : defaults.edge;
  $('btnDelete').disabled = !sel;
  $('dir').value = state.dir;
}

let textUndoDone = false;
$('propText').addEventListener('focus', () => { textUndoDone = false; });
$('propText').addEventListener('input', (ev) => {
  if (!sel) return;
  if (!textUndoDone) { pushUndo(); textUndoDone = true; }
  if (sel.kind === 'node') node(sel.id).text = ev.target.value;
  else edge(sel.id).label = ev.target.value;
  update();
});
$('propText').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === 'Escape') ev.target.blur();
});
$('propShape').addEventListener('change', (ev) => {
  defaults.shape = ev.target.value;
  if (sel && sel.kind === 'node') { pushUndo(); node(sel.id).shape = ev.target.value; }
  update();
});
$('propColor').addEventListener('change', (ev) => {
  defaults.color = Number(ev.target.value);
  if (sel && sel.kind === 'node') { pushUndo(); node(sel.id).color = defaults.color; }
  update();
});
$('propEdge').addEventListener('change', (ev) => {
  defaults.edge = ev.target.value;
  if (sel && sel.kind === 'edge') { pushUndo(); edge(sel.id).type = ev.target.value; }
  update();
});
$('dir').addEventListener('change', (ev) => { pushUndo(); state.dir = ev.target.value; update(); });
$('btnDelete').addEventListener('click', deleteSelection);
$('btnUndo').addEventListener('click', undo);
$('btnRedo').addEventListener('click', redo);
$('btnAddNode').addEventListener('click', () => {
  const wrap = $('canvasWrap');
  const x = wrap.scrollLeft + wrap.clientWidth / 2 + (Math.random() - 0.5) * 80;
  const y = wrap.scrollTop + wrap.clientHeight / 2 + (Math.random() - 0.5) * 80;
  addNode(x, y);
  update();
  focusText();
});

// ---------------------------------------------------------------- mouse on the canvas
svg.addEventListener('mousedown', (ev) => {
  if (ev.button !== 0) return;
  const p = svgPoint(ev);
  const g = ev.target.closest('[data-kind]');
  if (!g) {
    sel = null; update({ save: false });
    return;
  }
  const id = g.dataset.id;
  sel = { kind: g.dataset.kind, id };
  if (g.dataset.kind === 'node') {
    if (ev.target.dataset.handle || ev.shiftKey) {
      drag = { mode: 'connect', from: id, x: p.x, y: p.y, target: null };
    } else {
      const n = node(id);
      drag = { mode: 'move', id, dx: p.x - n.x, dy: p.y - n.y, moved: false };
    }
  }
  update({ save: false });
  ev.preventDefault();
});

window.addEventListener('mousemove', (ev) => {
  if (!drag) return;
  const p = svgPoint(ev);
  if (drag.mode === 'move') {
    const n = node(drag.id);
    if (!drag.moved) { pushUndo(); drag.moved = true; }
    n.x = snap(Math.max(20, p.x - drag.dx));
    n.y = snap(Math.max(20, p.y - drag.dy));
    update({ save: false });
  } else if (drag.mode === 'connect') {
    drag.x = p.x; drag.y = p.y;
    const t = nodeAt(p);
    drag.target = t && t.id !== drag.from ? t.id : null;
    render();
  }
});

window.addEventListener('mouseup', (ev) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.mode === 'connect') {
    const p = svgPoint(ev);
    const t = nodeAt(p);
    const a = node(d.from);
    if (t && t.id !== d.from) {
      pushUndo();
      const e = addEdge(d.from, t.id);
      sel = { kind: 'edge', id: e.id };
    } else if (!t && Math.hypot(p.x - a.x, p.y - a.y) > 40) {
      // dropped on empty space -> new node linked to the source
      const n = addNode(p.x, p.y);
      addEdge(d.from, n.id);
      update();
      focusText();
      return;
    }
  }
  update();
});

svg.addEventListener('dblclick', (ev) => {
  const g = ev.target.closest('[data-kind]');
  if (!g) {
    const p = svgPoint(ev);
    addNode(p.x, p.y);
    update();
  } else {
    sel = { kind: g.dataset.kind, id: g.dataset.id };
    update({ save: false });
  }
  focusText();
});

// ---------------------------------------------------------------- keyboard
window.addEventListener('keydown', (ev) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  const mod = ev.metaKey || ev.ctrlKey;
  if (mod && ev.key.toLowerCase() === 'z' && !typing) {
    ev.preventDefault();
    ev.shiftKey ? redo() : undo();
  } else if (mod && ev.key.toLowerCase() === 'y' && !typing) {
    ev.preventDefault(); redo();
  } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && !typing && sel) {
    ev.preventDefault(); deleteSelection();
  } else if (ev.key === 'Escape' && !typing) {
    sel = null; update({ save: false });
  } else if (ev.key === 'Enter' && !typing && sel) {
    ev.preventDefault(); focusText();
  }
});

// ---------------------------------------------------------------- copying
async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast(msg);
}
$('btnCopy').addEventListener('click', () => copyText($('code').value, t('toast.copied')));
$('btnCopyQuarto').addEventListener('click', () =>
  copyText('```{mermaid}\n' + $('code').value + '\n```', t('toast.quartoCopied')));

// ---------------------------------------------------------------- Mermaid code import
// A file saved by this editor carries the layout in a comment (Mermaid ignores it).
const LAYOUT_TAG = '%% mermaid-editor-layout:';

const OPENERS = [   // longest first
  ['([', '])', 'stadium'], ['[[', ']]', 'subroutine'], ['[(', ')]', 'cylinder'],
  ['((', '))', 'circle'], ['{{', '}}', 'hexagon'], ['[/', '/]', 'parallelogram'],
  ['[\\', '\\]', 'parallelogram'], ['[/', '\\]', 'parallelogram'], ['[\\', '/]', 'parallelogram'],
  ['[', ']', 'rect'], ['(', ')', 'round'], ['{', '}', 'rhombus'], ['>', ']', 'rect'],
];
const ID_RE = /^[\p{L}\p{N}_]+/u;
const LINK_RE = /^\s*(<?(?:-{2,}>|-{3,}|-\.+->|-\.+-|={2,}>|={3,}|--[ox]))\s*(?:\|([^|]*)\|)?\s*/;
const LINK_TEXT_RE = /^\s*(<?)(--|-\.|==)\s+(.+?)\s+(-{2,}>|-{3,}|\.+->|\.+-|={2,}>|={3,})\s*/;

function linkType(op) {
  const both = op.startsWith('<') && op.endsWith('>');
  if (both) return 'both';
  const head = op.endsWith('>');
  if (op.includes('.')) return head ? 'dotted' : 'dottedOpen';
  if (op.includes('=')) return 'thick';
  return head ? 'arrow' : 'open';
}
const unquote = (s) => {
  s = s.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  return s.replace(/#quot;/g, '"');
};

// reads "id" or "id<shape>text<end>" from the start of the string
function readNode(s) {
  const m = s.match(ID_RE);
  if (!m) return null;
  const id = m[0];
  let rest = s.slice(id.length);
  for (const [open, close, shape] of OPENERS) {
    if (!rest.startsWith(open)) continue;
    let body = rest.slice(open.length), text, end;
    if (body.startsWith('"')) {
      const q = body.indexOf('"', 1);
      if (q < 0) continue;
      text = body.slice(1, q);
      if (!body.slice(q + 1).startsWith(close)) continue;
      end = q + 1 + close.length;
    } else {
      const c = body.indexOf(close);
      if (c < 0) continue;
      text = body.slice(0, c);
      end = c + close.length;
    }
    return { id, text: unquote(text), shape, len: id.length + open.length + end };
  }
  return { id, text: null, shape: null, len: id.length };
}

const OTHER_DIAGRAM_RE = /^(sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|mindmap|journey|gitGraph|timeline|quadrantChart|xychart|block|sankey|requirementDiagram|C4\w*|architecture|packet|kanban|radar)\b/i;

// extracts the Mermaid diagram itself from a longer text (e.g. Quarto/Markdown)
function extractMermaid(text) {
  const blocks = [...text.matchAll(/```+\s*\{?\s*mermaid[^\n]*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  if (blocks.length) return blocks.find((b) => /^\s*(flowchart|graph)\b/im.test(b)) || blocks[0];
  const h = text.match(/^[ \t]*(flowchart|graph)\b/im);
  return h ? text.slice(h.index) : text;
}

function parseMermaid(src) {
  const tagLine = src.split('\n').find((l) => l.trim().startsWith(LAYOUT_TAG));
  if (tagLine) return JSON.parse(tagLine.trim().slice(LAYOUT_TAG.length));

  src = extractMermaid(src);
  const first = src.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('%%') && !l.startsWith('---'));
  if (first && OTHER_DIAGRAM_RE.test(first)) {
    throw new Error(t('err.unsupported', first.split(/\s/)[0]));
  }

  let dir = 'TB', found = false;
  const nodes = new Map(), edges = [];
  const touch = (r) => {
    if (!nodes.has(r.id)) nodes.set(r.id, { id: r.id, text: r.text ?? r.id, shape: r.shape || 'rect', color: 0 });
    else if (r.text !== null) Object.assign(nodes.get(r.id), { text: r.text, shape: r.shape });
    return r.id;
  };
  for (const raw of src.split('\n')) {
    let line = raw.replace(/;\s*$/, '').trim();
    if (!line || line.startsWith('%%') || line.startsWith('```') || line.startsWith('---')) continue;
    const h = line.match(/^(flowchart|graph)\b\s*(TB|TD|BT|LR|RL)?/i);
    if (h) { found = true; dir = (h[2] || 'TB').toUpperCase().replace('TD', 'TB'); continue; }
    if (/^(subgraph|end|classDef|class|click|linkStyle|direction)\b/.test(line)) continue;
    const st = line.match(/^style\s+(\S+)\s+(.*)$/);
    if (st) {
      const fill = (st[2].match(/fill:\s*(#[0-9a-f]{3,8})/i) || [])[1];
      const ci = COLORS.findIndex((c) => c.fill && fill && c.fill.toLowerCase() === fill.toLowerCase());
      if (ci > 0 && nodes.has(st[1])) nodes.get(st[1]).color = ci;
      continue;
    }
    // chain: group (link group)*, group = node (& node)*
    const readGroup = () => {
      const ids = [];
      for (;;) {
        const r = readNode(line);
        if (!r) break;
        ids.push(touch(r));
        line = line.slice(r.len);
        const amp = line.match(/^\s*&\s*/);
        if (!amp) break;
        line = line.slice(amp[0].length);
      }
      return ids;
    };
    let prev = readGroup();
    if (!prev.length) continue;
    while (line.trim()) {
      let op, label = '', m;
      if ((m = line.match(LINK_TEXT_RE))) { op = m[1] + m[2] + m[4]; label = m[3]; }
      else if ((m = line.match(LINK_RE))) { op = m[1]; label = m[2] || ''; }
      else break;
      line = line.slice(m[0].length);
      const next = readGroup();
      if (!next.length) break;
      for (const from of prev) for (const to of next) {
        edges.push({ from, to, type: linkType(op), label: unquote(label) });
      }
      prev = next;
    }
  }
  if (!found && !nodes.size) throw new Error(t('err.noFlowchart'));
  return autoLayout(dir, [...nodes.values()], edges);
}

// simple layered layout (back edges are ignored when ranking)
function autoLayout(dir, nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const out = new Map(ids.map((id) => [id, []]));
  edges.forEach((e) => out.get(e.from).push(e.to));
  const state0 = new Map(), back = new Set();
  const dfs = (u) => {
    state0.set(u, 1);
    for (const v of out.get(u)) {
      if (state0.get(v) === 1) back.add(u + '>' + v);
      else if (!state0.get(v)) dfs(v);
    }
    state0.set(u, 2);
  };
  ids.forEach((id) => { if (!state0.get(id)) dfs(id); });
  const rank = new Map(ids.map((id) => [id, 0]));
  for (let k = 0; k < ids.length; k++) {
    let changed = false;
    for (const e of edges) {
      if (back.has(e.from + '>' + e.to) || e.from === e.to) continue;
      if (rank.get(e.to) < rank.get(e.from) + 1) { rank.set(e.to, rank.get(e.from) + 1); changed = true; }
    }
    if (!changed) break;
  }
  const layers = [];
  ids.forEach((id) => (layers[rank.get(id)] ||= []).push(id));
  const vertical = dir === 'TB' || dir === 'BT';
  const maxW = Math.max(...layers.map((l) => l.length));
  const pos = new Map();
  layers.forEach((layer, r) => layer.forEach((id, i) => {
    const across = 100 + (i + (maxW - layer.length) / 2) * (vertical ? 200 : 110);
    const along = 80 + r * (vertical ? 110 : 220);
    pos.set(id, vertical ? { x: across, y: along } : { x: along, y: across });
  }));
  const res = {
    dir, nextId: 1, edgeNext: 1,
    nodes: nodes.map((n) => ({ ...n, x: snap(pos.get(n.id).x), y: snap(pos.get(n.id).y) })),
    edges: edges.map((e, i) => ({ id: 'e' + (i + 1), ...e })),
  };
  res.edgeNext = res.edges.length + 1;
  // new nodes get ids that do not clash with existing ones
  res.nextId = 1 + Math.max(0, ...res.nodes.map((n) => +(n.id.match(/^n(\d+)$/) || [0, 0])[1]));
  return res;
}

// ---------------------------------------------------------------- files (save / open)
let fileHandle = null;   // Chrome/Edge: write directly to the opened file
const canPick = 'showSaveFilePicker' in window;

function fileContent() {
  const layout = { dir: state.dir, nextId: state.nextId, edgeNext: state.edgeNext, nodes: state.nodes, edges: state.edges };
  return generateCode() + '\n\n' + LAYOUT_TAG + ' ' + JSON.stringify(layout) + '\n';
}
function baseName() {
  return ($('saveName').value.trim() || 'diagram').replace(/\.(mmd|mermaid|json|md|txt)$/i, '').replace(/[\\/:*?"<>|]+/g, '_');
}
function setName(fileName) {
  $('saveName').value = fileName.replace(/\.(mmd|mermaid|json|md|txt)$/i, '');
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save(asNew = false) {
  try {
    if (canPick) {
      if (!fileHandle || asNew) {
        fileHandle = await window.showSaveFilePicker({
          suggestedName: baseName() + '.mmd',
          types: [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }],
        });
        setName(fileHandle.name);
      }
      const w = await fileHandle.createWritable();
      await w.write(fileContent());
      await w.close();
      toast(t('toast.saved', fileHandle.name));
    } else {
      download(baseName() + '.mmd', fileContent(), 'text/plain;charset=utf-8');
      toast(t('toast.downloaded', baseName() + '.mmd'));
    }
  } catch (err) {
    if (err.name !== 'AbortError') toast(t('toast.saveError', err.message));
  }
}

function loadText(text, name, handle = null, msg = null) {
  let next;
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) next = JSON.parse(trimmed);   // .json from the local (Python) version
  else next = parseMermaid(text);
  if (!next || !Array.isArray(next.nodes) || !Array.isArray(next.edges)) throw new Error(t('err.unknownFormat'));
  next.dir ||= 'TB';
  next.nextId ||= next.nodes.length + 1;
  next.edgeNext ||= next.edges.length + 1;
  pushUndo();
  state = next; sel = null;
  fileHandle = handle;
  setName(name);
  update();
  toast(msg || t('toast.opened', name));
}

// ---------------------------------------------------------------- paste code from the clipboard
function importFromText(text) {
  if (!text || !text.trim()) { toast(t('toast.clipboardEmpty')); return false; }
  try {
    loadText(text, $('saveName').value || 'diagram', null, t('toast.pasted'));
    return true;
  } catch (err) {
    toast(t('toast.loadFailed', err.message));
    return false;
  }
}

$('btnPaste').addEventListener('click', async () => {
  const dlg = $('pasteDialog'), ta = $('pasteText');
  ta.value = '';
  dlg.returnValue = '';
  dlg.showModal();
  ta.focus();
  // if the browser allows reading the clipboard, prefill it
  try {
    const clip = await navigator.clipboard.readText();
    if (clip && !ta.value) { ta.value = clip; ta.select(); }
  } catch (_) { /* no permission – the user pastes with ⌘V */ }
});
$('pasteDialog').addEventListener('close', () => {
  if ($('pasteDialog').returnValue === 'ok') importFromText($('pasteText').value);
});
$('pasteText').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); $('pasteOk').click(); }
});

// ⌘V outside text fields = load a diagram from the clipboard
document.addEventListener('paste', (ev) => {
  const el = document.activeElement;
  if (el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)) return;
  if ($('pasteDialog').open) return;
  ev.preventDefault();
  importFromText(ev.clipboardData.getData('text/plain'));
});

async function openFile() {
  if ('showOpenFilePicker' in window) {
    try {
      const [h] = await window.showOpenFilePicker({
        types: [{ description: 'Mermaid / JSON', accept: { 'text/plain': ['.mmd', '.mermaid', '.md', '.txt'], 'application/json': ['.json'] } }],
      });
      const f = await h.getFile();
      // do not overwrite .json from the Python version – saving goes to a new .mmd
      loadText(await f.text(), f.name, /\.json$/i.test(f.name) ? null : h);
    } catch (err) {
      if (err.name !== 'AbortError') toast('Chyba: ' + err.message);
    }
  } else {
    $('fileInput').click();
  }
}
$('fileInput').addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  try { loadText(await f.text(), f.name); } catch (err) { toast('Chyba: ' + err.message); }
});

// dropping a file onto the window
let dragDepth = 0;
window.addEventListener('dragenter', (ev) => {
  if (ev.dataTransfer?.types.includes('Files')) { dragDepth++; document.body.classList.add('dragging'); ev.preventDefault(); }
});
window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); }
});
window.addEventListener('dragover', (ev) => ev.preventDefault());
window.addEventListener('drop', async (ev) => {
  ev.preventDefault();
  dragDepth = 0; document.body.classList.remove('dragging');
  const item = [...(ev.dataTransfer?.items || [])].find((i) => i.kind === 'file');
  if (!item) return;
  try {
    const h = item.getAsFileSystemHandle ? await item.getAsFileSystemHandle() : null;
    const f = item.getAsFile();
    loadText(await f.text(), f.name, h && h.kind === 'file' && !/\.json$/i.test(f.name) ? h : null);
  } catch (err) { toast('Chyba: ' + err.message); }
});

$('btnSave').addEventListener('click', () => save(false));
$('btnSaveAs').addEventListener('click', () => save(true));
$('btnOpen').addEventListener('click', openFile);
$('btnNew').addEventListener('click', () => {
  if (state.nodes.length && !confirm(t('confirm.new'))) return;
  pushUndo();
  state = { dir: state.dir, nextId: 1, edgeNext: 1, nodes: [], edges: [] };
  sel = null; fileHandle = null;
  $('saveName').value = '';
  update();
});
$('btnSvg').addEventListener('click', () => {
  const s = document.querySelector('#preview svg');
  if (!s) { toast(t('toast.previewNotReady')); return; }
  download(baseName() + '.svg', new XMLSerializer().serializeToString(s), 'image/svg+xml');
});

window.addEventListener('keydown', (ev) => {
  if (!(ev.metaKey || ev.ctrlKey)) return;
  const k = ev.key.toLowerCase();
  if (k === 's') { ev.preventDefault(); save(ev.shiftKey); }
  else if (k === 'o') { ev.preventDefault(); openFile(); }
});

// ---------------------------------------------------------------- language switch
const langSel = $('lang');
langSel.value = LANG;
langSel.addEventListener('change', (ev) => setLang(ev.target.value));
window.addEventListener('langchange', () => {
  langSel.value = LANG;
  fillSelects();
  update({ save: false });
  if (!window.mermaid) renderPreview($('code').value);
});

// ---------------------------------------------------------------- start
applyI18n();
if (window.mermaid) mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'strict' });
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved && Array.isArray(saved.nodes)) state = saved;
} catch (_) { /* ignore */ }
update({ save: false });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
