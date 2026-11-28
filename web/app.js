// Mermaid Editor (web version) – canvas logic, Mermaid code generation and import.
// Runs entirely in the browser; nothing is sent to a server.
// UI strings live in i18n.js (t(), LANG, applyI18n, setLang).
// Several diagrams can be open at once in tabs; components can be selected with a
// selection rectangle and copied between tabs with ⌘C / ⌘X / ⌘V.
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
const STORE_KEY = 'mermaidWebEditor.state.v1';   // single diagram (older versions) – read once for migration
const TABS_KEY = 'mermaidWebEditor.tabs.v1';     // all open tabs
const CLIP_TAG = '%% mermaid-editor-clip:';      // marks copied components on the clipboard
const GRID = 10;

// ---------------------------------------------------------------- state
// Each tab: { id, name, state, undo, redo, fileHandle, dirty, sel, scroll }
const tabs = [];
let cur = null;                 // active tab
let state = null;               // diagram of the active tab (=== cur.state)
let sel = emptySel();           // selection in the active tab
let drag = null;                // mouse action in progress
let tabSeq = 1;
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
const blankState = (dir = 'TB') => ({ dir, nextId: 1, edgeNext: 1, nodes: [], edges: [] });

// ---------------------------------------------------------------- selection
function emptySel() { return { nodes: new Set(), edges: new Set() }; }
const selCount = () => sel.nodes.size + sel.edges.size;
const isSel = (kind, id) => (kind === 'node' ? sel.nodes : sel.edges).has(id);
function selectOnly(kind, id) { sel = emptySel(); (kind === 'node' ? sel.nodes : sel.edges).add(id); }
function toggleSel(kind, id) {
  const set = kind === 'node' ? sel.nodes : sel.edges;
  set.has(id) ? set.delete(id) : set.add(id);
}
// the single selected item, or null when nothing / more than one item is selected
function single() {
  if (selCount() !== 1) return null;
  return sel.nodes.size ? { kind: 'node', id: [...sel.nodes][0] } : { kind: 'edge', id: [...sel.edges][0] };
}
function validateSel() {
  sel.nodes.forEach((id) => { if (!node(id)) sel.nodes.delete(id); });
  sel.edges.forEach((id) => { if (!edge(id)) sel.edges.delete(id); });
}
function selectAll() {
  sel = { nodes: new Set(state.nodes.map((n) => n.id)), edges: new Set(state.edges.map((e) => e.id)) };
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
const labelPos = new Map();   // label centre of every link, filled by render()
function render() {
  let out = '';
  labelPos.clear();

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
    const selected = isSel('edge', e.id);
    const color = selected ? 'var(--sel)' : '#333';
    const mk = selected ? 'url(#arrowSel)' : 'url(#arrow)';
    out += `<g class="edge" data-kind="edge" data-id="${e.id}">` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${selected ? st.width + 0.8 : st.width}"` +
      (st.dash ? ` stroke-dasharray="${st.dash}"` : '') +
      (st.end ? ` marker-end="${mk}"` : '') + (st.start ? ` marker-start="${mk}"` : '') + `/>` +
      `<path class="hit" d="${d}"/>`;
    const lx = off ? 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x : (p1.x + p2.x) / 2;
    const ly = off ? 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y : (p1.y + p2.y) / 2;
    labelPos.set(e.id, { x: lx, y: ly });
    if (e.label) {
      const lines = splitLines(e.label);
      const lw = Math.max(...lines.map((l) => textWidth(l, 13))) + 10, lh = lines.length * 16 + 4;
      out += `<rect x="${lx - lw / 2}" y="${ly - lh / 2}" width="${lw}" height="${lh}" rx="3" fill="#fff" stroke="${selected ? 'var(--sel)' : '#ddd'}"/>`;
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
    const selected = isSel('node', n.id);
    const isTarget = drag && drag.mode === 'connect' && drag.target === n.id;
    const stroke = selected || isTarget ? 'var(--sel)' : (c.stroke || DEFAULT_STROKE);
    out += `<g class="node${selected ? ' selected' : ''}" data-kind="node" data-id="${n.id}" transform="translate(${n.x},${n.y})">` +
      shapeSvg(n, w, h, c.fill || DEFAULT_FILL, stroke, selected || isTarget ? 2.5 : 1.3);
    const lines = splitLines(n.text);
    lines.forEach((l, k) => {
      const y = (k - (lines.length - 1) / 2) * 18 + 5;
      out += `<text x="0" y="${y}" text-anchor="middle">${escXml(l)}</text>`;
    });
    out += `<circle class="handle" data-handle="1" cx="${w / 2 + 2}" cy="0" r="6"/></g>`;
  }

  // selection rectangle
  if (drag && drag.mode === 'marquee') {
    const r = marqueeRect(drag);
    out += `<rect class="marquee" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;
  }
  layer.innerHTML = out;
}

// ---------------------------------------------------------------- Mermaid code
const escMermaid = (s) => String(s).replace(/"/g, '#quot;');

function generateCode(nodes = state.nodes, edges = state.edges, dir = state.dir, extra = state.extra || []) {
  const vertical = dir === 'TB' || dir === 'BT';
  const order = [...nodes].sort((a, b) => vertical
    ? (snapRow(a.y) - snapRow(b.y)) || (a.x - b.x)
    : (snapRow(a.x) - snapRow(b.x)) || (a.y - b.y));
  const idx = new Map(order.map((n, i) => [n.id, i]));
  const lines = [`flowchart ${dir}`];
  for (const n of order) {
    const s = SHAPES[n.shape] || SHAPES.rect;
    lines.push(`    ${n.id}${s.open}"${escMermaid(n.text)}"${s.close}`);
  }
  const sorted = edges.filter((e) => idx.has(e.from) && idx.has(e.to))
    .sort((a, b) => (idx.get(a.from) - idx.get(b.from)) || (idx.get(a.to) - idx.get(b.to)));
  for (const e of sorted) {
    const op = (EDGES[e.type] || EDGES.arrow).op;
    const lab = e.label ? `|"${escMermaid(e.label)}"|` : '';
    lines.push(`    ${e.from} ${op}${lab} ${e.to}`);
  }
  for (const n of order) {
    const c = COLORS[n.color];
    if (c && c.fill) lines.push(`    style ${n.id} fill:${c.fill},stroke:${c.stroke}`);
  }
  // lines the editor does not model itself (classDef, class, click, linkStyle, …) are kept as they are
  for (const l of extra) lines.push('    ' + l);
  return lines.join('\n');
}
const codeOf = (st) => (st.kind === 'mindmap' ? st.text : generateCode(st.nodes, st.edges, st.dir, st.extra || []));
// nodes in roughly the same row/column (±30 px) count as one rank
const snapRow = (v) => Math.round(v / 60);

// ---------------------------------------------------------------- preview
let previewTimer = null, previewSeq = 0, previewCode = null;
function schedulePreview(code) {
  if (code === previewCode) return;
  previewCode = code;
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
  const mm = isMindmap(state);
  $('left').classList.toggle('mindmap', mm);
  const gen = codeOf(state);
  // Text typed in the code panel is kept (with its formatting and comments) as long as the
  // diagram has not been changed graphically since; any graphical change regenerates the code.
  if (cur.userText != null && gen !== cur.lastGen) { cur.userText = null; cur.textError = false; }
  const code = cur.userText != null ? cur.userText : gen;
  const ta = $('code');
  if (ta.value !== code && document.activeElement !== ta) ta.value = code;
  schedulePreview(code);
  if (cur.userText != null && cur.textError) setCodeStatus('error', cur.textErrorMsg || '');
  else setCodeStatus(cur.userText != null && cur.textWarn ? 'warn' : 'ok');
  syncProps();
  $('btnUndo').disabled = !cur.undo.length;
  $('btnRedo').disabled = !cur.redo.length;
  renderTabs();
  if (save) persist();
}

function setState(next) { state = next; cur.state = next; }

const snapshot = () => JSON.stringify({ st: state, txt: cur.userText });
function restoreSnapshot(json) {
  const snap = JSON.parse(json);
  const st = snap.st || snap;
  setState(st);
  cur.userText = snap.st ? snap.txt : null;
  cur.lastGen = cur.userText != null ? codeOf(state) : null;
  cur.textError = false;
}
function pushUndo() {
  cur.undo.push(snapshot());
  if (cur.undo.length > 200) cur.undo.shift();
  cur.redo.length = 0;
  cur.dirty = true;
}
function undo() {
  if (!cur.undo.length) return;
  cur.redo.push(snapshot());
  restoreSnapshot(cur.undo.pop());
  cur.dirty = true;
  validateSel(); update();
}
function redo() {
  if (!cur.redo.length) return;
  cur.undo.push(snapshot());
  restoreSnapshot(cur.redo.pop());
  cur.dirty = true;
  validateSel(); update();
}

// ---------------------------------------------------------------- operations
function freshNodeId() {
  let id;
  do { id = 'n' + state.nextId++; } while (node(id));
  return id;
}
function freshEdgeId() {
  let id;
  do { id = 'e' + state.edgeNext++; } while (edge(id));
  return id;
}
function addNode(x, y, text = t('node.default')) {
  pushUndo();
  const n = { id: freshNodeId(), x: snap(x), y: snap(y), text, shape: defaults.shape, color: defaults.color };
  state.nodes.push(n);
  selectOnly('node', n.id);
  return n;
}
function addEdge(from, to) {
  const e = { id: freshEdgeId(), from, to, type: defaults.edge, label: '' };
  state.edges.push(e);
  return e;
}
function deleteSelection() {
  if (!selCount()) return;
  pushUndo();
  state.nodes = state.nodes.filter((n) => !sel.nodes.has(n.id));
  state.edges = state.edges.filter((e) => !sel.edges.has(e.id) && !sel.nodes.has(e.from) && !sel.nodes.has(e.to));
  sel = emptySel();
  update();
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

const selNodes = () => state.nodes.filter((n) => sel.nodes.has(n.id));
const selEdges = () => state.edges.filter((e) => sel.edges.has(e.id));

function syncProps() {
  const input = $('propText');
  const one = single();
  const n = one && one.kind === 'node' ? node(one.id) : null;
  const e = one && one.kind === 'edge' ? edge(one.id) : null;
  input.disabled = !one;
  const val = n ? n.text : e ? e.label : '';
  if (document.activeElement !== input) input.value = val;
  input.placeholder = e ? tr('prop.edgePlaceholder')
    : selCount() > 1 ? tr('prop.multi', selCount()) : tr('prop.placeholder');
  const firstNode = selNodes()[0], firstEdge = selEdges()[0];
  $('propShape').value = firstNode ? firstNode.shape : defaults.shape;
  $('propColor').value = String(firstNode ? firstNode.color : defaults.color);
  $('propEdge').value = firstEdge ? firstEdge.type : defaults.edge;
  $('btnDelete').disabled = !selCount();
  $('dir').value = state.dir;
}

let textUndoDone = false;
$('propText').addEventListener('focus', () => { textUndoDone = false; });
$('propText').addEventListener('input', (ev) => {
  const one = single();
  if (!one) return;
  if (!textUndoDone) { pushUndo(); textUndoDone = true; }
  if (one.kind === 'node') node(one.id).text = ev.target.value;
  else edge(one.id).label = ev.target.value;
  update();
});
$('propText').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === 'Escape') ev.target.blur();
});
// shape, color and link type apply to all selected nodes / links
$('propShape').addEventListener('change', (ev) => {
  defaults.shape = ev.target.value;
  const ns = selNodes();
  if (ns.length) { pushUndo(); ns.forEach((n) => { n.shape = ev.target.value; }); }
  update();
});
$('propColor').addEventListener('change', (ev) => {
  defaults.color = Number(ev.target.value);
  const ns = selNodes();
  if (ns.length) { pushUndo(); ns.forEach((n) => { n.color = defaults.color; }); }
  update();
});
$('propEdge').addEventListener('change', (ev) => {
  defaults.edge = ev.target.value;
  const es = selEdges();
  if (es.length) { pushUndo(); es.forEach((e) => { e.type = ev.target.value; }); }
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
function marqueeRect(d) {
  return { x: Math.min(d.x0, d.x), y: Math.min(d.y0, d.y), w: Math.abs(d.x - d.x0), h: Math.abs(d.y - d.y0) };
}
// nodes touched by the selection rectangle, plus links whose both ends are selected
function applyMarquee(d) {
  const r = marqueeRect(d);
  sel = { nodes: new Set(d.base.nodes), edges: new Set(d.base.edges) };
  for (const n of state.nodes) {
    const { w, h } = nodeSize(n);
    if (n.x + w / 2 >= r.x && n.x - w / 2 <= r.x + r.w && n.y + h / 2 >= r.y && n.y - h / 2 <= r.y + r.h) sel.nodes.add(n.id);
  }
  for (const e of state.edges) {
    if (sel.nodes.has(e.from) && sel.nodes.has(e.to)) sel.edges.add(e.id);
  }
}

let lastDown = null;   // last mousedown on a node/link (for double-click detection)
svg.addEventListener('mousedown', (ev) => {
  if (ev.button !== 0 || isMindmap(state)) return;
  document.activeElement?.blur?.();
  const p = svgPoint(ev);
  const g = ev.target.closest('[data-kind]');
  const additive = ev.metaKey || ev.ctrlKey;
  if (!g) {
    // empty canvas: selection rectangle (⌘/Ctrl adds to the current selection)
    const base = additive ? sel : emptySel();
    drag = { mode: 'marquee', x0: p.x, y0: p.y, x: p.x, y: p.y, base: { nodes: [...base.nodes], edges: [...base.edges] } };
    if (!additive) sel = emptySel();
    update({ save: false });
    ev.preventDefault();
    return;
  }
  const kind = g.dataset.kind, id = g.dataset.id;
  // Double-click is detected here: the first click re-renders the canvas, so the browser's own
  // dblclick event does not reach nodes and links reliably.
  const now = performance.now();
  const dbl = lastDown && lastDown.kind === kind && lastDown.id === id && now - lastDown.t < 450 && !additive;
  lastDown = dbl ? null : { kind, id, t: now };
  if (dbl) {
    selectOnly(kind, id);
    drag = null;
    update({ save: false });
    ev.preventDefault();
    editInPlace(kind, id);
    return;
  }
  if (additive) {
    toggleSel(kind, id);
    update({ save: false });
    ev.preventDefault();
    return;
  }
  if (kind === 'node' && (ev.target.dataset.handle || ev.shiftKey)) {
    selectOnly('node', id);
    drag = { mode: 'connect', from: id, x: p.x, y: p.y, target: null };
  } else if (kind === 'node') {
    if (!isSel('node', id)) selectOnly('node', id);
    // move all selected nodes together
    const orig = new Map(selNodes().map((n) => [n.id, { x: n.x, y: n.y }]));
    drag = { mode: 'move', x0: p.x, y0: p.y, orig, moved: false };
  } else {
    selectOnly(kind, id);
  }
  update({ save: false });
  ev.preventDefault();
});

window.addEventListener('mousemove', (ev) => {
  if (!drag) return;
  const p = svgPoint(ev);
  if (drag.mode === 'move') {
    const dx = p.x - drag.x0, dy = p.y - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) { pushUndo(); drag.moved = true; }
    for (const [id, o] of drag.orig) {
      const n = node(id);
      if (!n) continue;
      n.x = snap(Math.max(20, o.x + dx));
      n.y = snap(Math.max(20, o.y + dy));
    }
    update({ save: false });
  } else if (drag.mode === 'connect') {
    drag.x = p.x; drag.y = p.y;
    const target = nodeAt(p);
    drag.target = target && target.id !== drag.from ? target.id : null;
    render();
  } else if (drag.mode === 'marquee') {
    drag.x = p.x; drag.y = p.y;
    applyMarquee(drag);
    render();
    syncProps();
  }
});

window.addEventListener('mouseup', (ev) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.mode === 'marquee') {
    const p = svgPoint(ev);
    d.x = p.x; d.y = p.y;
    if (Math.hypot(d.x - d.x0, d.y - d.y0) > 3) applyMarquee(d);
    update({ save: false });
    return;
  }
  if (d.mode === 'connect') {
    const p = svgPoint(ev);
    const target = nodeAt(p);
    const a = node(d.from);
    if (target && target.id !== d.from) {
      pushUndo();
      const e = addEdge(d.from, target.id);
      selectOnly('edge', e.id);
    } else if (!target && Math.hypot(p.x - a.x, p.y - a.y) > 40) {
      // dropped on empty space -> new node linked to the source
      const n = addNode(p.x, p.y);
      addEdge(d.from, n.id);
      update();
      focusText();
      return;
    }
  }
  if (d.mode === 'move' && !d.moved) { update({ save: false }); return; }
  update();
});

svg.addEventListener('dblclick', (ev) => {
  if (isMindmap(state) || inplace) return;
  const g = ev.target.closest('[data-kind]');
  if (!g) {
    const p = svgPoint(ev);
    addNode(p.x, p.y);
    update();
  } else {
    selectOnly(g.dataset.kind, g.dataset.id);
    update({ save: false });
  }
  focusText();
});

// ---------------------------------------------------------------- keyboard
const isTyping = () => {
  const el = document.activeElement;
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

window.addEventListener('keydown', (ev) => {
  if ($('pasteDialog').open) return;
  const typing = isTyping();
  const mod = ev.metaKey || ev.ctrlKey;
  const k = ev.key.toLowerCase();
  if (isMindmap(state) && !(mod && (k === 'z' || k === 'y'))) return;   // a mindmap is edited as text
  if (mod && k === 'z' && !typing) {
    ev.preventDefault();
    ev.shiftKey ? redo() : undo();
  } else if (mod && k === 'y' && !typing) {
    ev.preventDefault(); redo();
  } else if (mod && k === 'a' && !typing) {
    ev.preventDefault(); selectAll(); update({ save: false });
  } else if (mod && (k === 'c' || k === 'x') && !typing && sel.nodes.size) {
    ev.preventDefault();
    copySelection(k === 'x');
  } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && !typing && selCount()) {
    ev.preventDefault(); deleteSelection();
  } else if (ev.key === 'Escape' && !typing) {
    sel = emptySel(); update({ save: false });
  } else if (ev.key === 'Enter' && !typing && single()) {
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
  if (msg) toast(msg);
}
$('btnCopy').addEventListener('click', () => copyText($('code').value, t('toast.copied')));
$('btnCopyQuarto').addEventListener('click', () =>
  copyText('```{mermaid}\n' + $('code').value + '\n```', t('toast.quartoCopied')));

// Copied components go to the system clipboard as plain Mermaid code (usable anywhere)
// followed by a comment line with the exact data, so they can be pasted into another tab
// (or another editor window) with the same shapes, colors and positions.
function copySelection(cut = false) {
  const nodes = selNodes().map((n) => ({ ...n }));
  const ids = new Set(nodes.map((n) => n.id));
  const edges = state.edges.filter((e) => ids.has(e.from) && ids.has(e.to)).map((e) => ({ ...e }));
  const text = generateCode(nodes, edges, state.dir, []) + '\n' + CLIP_TAG + ' ' + JSON.stringify({ nodes, edges }) + '\n';
  copyText(text, t(cut ? 'toast.cutN' : 'toast.copiedN', nodes.length, edges.length));
  if (cut) deleteSelection();
}

function pasteComponents(data) {
  if (!data || !Array.isArray(data.nodes) || !data.nodes.length) return;
  if (isMindmap(state)) { toast(t('toast.mindmapNoPaste')); return; }
  // shift the pasted copy while it would land exactly on existing nodes
  let off = 0;
  const taken = (dx) => data.nodes.some((n) => state.nodes.some((m) => Math.abs(m.x - (n.x + dx)) < 5 && Math.abs(m.y - (n.y + dx)) < 5));
  while (off < 600 && taken(off)) off += 30;
  pushUndo();
  const idMap = new Map();
  sel = emptySel();
  for (const n of data.nodes) {
    const copy = { ...n, id: freshNodeId(), x: snap(Math.max(20, n.x + off)), y: snap(Math.max(20, n.y + off)) };
    if (!SHAPES[copy.shape]) copy.shape = 'rect';
    if (!COLORS[copy.color]) copy.color = 0;
    idMap.set(n.id, copy.id);
    state.nodes.push(copy);
    sel.nodes.add(copy.id);
  }
  let edgeCount = 0;
  for (const e of data.edges || []) {
    if (!idMap.has(e.from) || !idMap.has(e.to)) continue;
    const copy = { ...e, id: freshEdgeId(), from: idMap.get(e.from), to: idMap.get(e.to) };
    if (!EDGES[copy.type]) copy.type = 'arrow';
    state.edges.push(copy);
    sel.edges.add(copy.id);
    edgeCount++;
  }
  update();
  toast(t('toast.pastedN', data.nodes.length, edgeCount));
}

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

const OTHER_DIAGRAM_RE = /^(sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|journey|gitGraph|timeline|quadrantChart|xychart|block|sankey|requirementDiagram|C4\w*|architecture|packet|kanban|radar)\b/i;

// extracts the Mermaid diagram itself from a longer text (e.g. Quarto/Markdown)
function extractMermaid(text) {
  const blocks = [...text.matchAll(/```+\s*\{?\s*mermaid[^\n]*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  if (blocks.length) return blocks.find((b) => /^\s*(flowchart|graph)\b/im.test(b)) || blocks[0];
  const h = text.match(/^[ \t]*(flowchart|graph|mindmap)\b/im);
  return h ? text.slice(h.index) : text;
}

// the Mermaid part of a text as the user wrote it: comments and front matter before the
// header are kept; from a longer Markdown/Quarto text only the diagram is taken
function mermaidSource(text) {
  if (/```/.test(text)) return extractMermaid(text);
  const h = text.match(/^[ \t]*(flowchart|graph|mindmap)\b/im);
  if (!h) return text;
  const before = text.slice(0, h.index).split('\n').map((l) => l.trim());
  const onlyPreamble = before.every((l) => !l || l.startsWith('%%') || l.startsWith('---') || /^[\w-]+:/.test(l));
  return onlyPreamble ? text : text.slice(h.index);
}

function parseMermaid(src, { useLayoutTag = true } = {}) {
  const tagLine = src.split('\n').find((l) => l.trim().startsWith(LAYOUT_TAG));
  if (tagLine && useLayoutTag) return JSON.parse(tagLine.trim().slice(LAYOUT_TAG.length));

  src = extractMermaid(src);
  const first = src.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('%%') && !l.startsWith('---'));
  if (first && OTHER_DIAGRAM_RE.test(first)) {
    throw new Error(t('err.unsupported', first.split(/\s/)[0]));
  }

  let dir = 'TB', found = false;
  const nodes = new Map(), edges = [], extra = [];
  let unsupported = false;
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
    if (/^(subgraph|end|direction)\b/.test(line)) { unsupported = true; continue; }
    if (/^(classDef|class|click|linkStyle)\b/.test(line)) { extra.push(line); continue; }
    const st = line.match(/^style\s+(\S+)\s+(.*)$/);
    if (st) {
      const fill = (st[2].match(/fill:\s*(#[0-9a-f]{3,8})/i) || [])[1];
      const ci = COLORS.findIndex((c) => c.fill && fill && c.fill.toLowerCase() === fill.toLowerCase());
      if (ci > 0 && nodes.has(st[1])) nodes.get(st[1]).color = ci;
      else extra.push(line);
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
  const res = autoLayout(dir, [...nodes.values()], edges);
  res.extra = extra;
  res.unsupported = unsupported;
  return res;
}

// Keeps the canvas positions of nodes that already exist (same id) and places new nodes
// next to a node they are linked to, so editing the text does not rearrange the diagram.
function mergeLayout(next, prev) {
  const old = new Map((prev ? prev.nodes : []).map((n) => [n.id, n]));
  const kept = next.nodes.filter((n) => old.has(n.id));
  if (!kept.length) return next;   // completely new diagram: keep the automatic layout
  const placed = new Map();
  for (const n of kept) { n.x = old.get(n.id).x; n.y = old.get(n.id).y; placed.set(n.id, n); }
  const vertical = next.dir === 'TB' || next.dir === 'BT';
  const sign = next.dir === 'BT' || next.dir === 'RL' ? -1 : 1;
  const busy = (x, y) => [...placed.values()].some((m) => Math.abs(m.x - x) < 130 && Math.abs(m.y - y) < 60);
  let pending = next.nodes.filter((n) => !placed.has(n.id));
  while (pending.length) {
    let progress = false;
    for (const n of pending) {
      const e = next.edges.find((x) => (x.to === n.id && placed.has(x.from)) || (x.from === n.id && placed.has(x.to)));
      if (!e) continue;
      const nb = placed.get(e.to === n.id ? e.from : e.to);
      const d = (e.to === n.id ? 1 : -1) * sign;
      let x = nb.x + (vertical ? 0 : 220 * d), y = nb.y + (vertical ? 110 * d : 0);
      for (let k = 0; k < 30 && busy(x, y); k++) { if (vertical) x += 160; else y += 80; }
      n.x = snap(Math.max(40, x)); n.y = snap(Math.max(40, y));
      placed.set(n.id, n); progress = true;
    }
    pending = pending.filter((n) => !placed.has(n.id));
    if (!progress) {
      // not linked to anything placed yet: put it below / right of the diagram
      const n = pending.shift();
      const maxY = Math.max(...[...placed.values()].map((m) => m.y)), maxX = Math.max(...[...placed.values()].map((m) => m.x));
      let x = vertical ? Math.min(...[...placed.values()].map((m) => m.x)) : maxX + 220, y = vertical ? maxY + 110 : Math.min(...[...placed.values()].map((m) => m.y));
      for (let k = 0; k < 30 && busy(x, y); k++) { if (vertical) x += 160; else y += 80; }
      n.x = snap(x); n.y = snap(y);
      placed.set(n.id, n);
    }
  }
  next.nextId = Math.max(next.nextId || 1, prev.nextId || 1);
  return next;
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

// ---------------------------------------------------------------- tabs
const UNTITLED = 'diagram';

function untitledName(base = UNTITLED) {
  const names = new Set(tabs.map((tb) => tb.name));
  if (!names.has(base)) return base;
  let i = 2;
  while (names.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}
function makeTab(st, name, handle = null, dirty = false) {
  return { id: 't' + tabSeq++, name: name || untitledName(), state: st, undo: [], redo: [], fileHandle: handle, dirty, sel: emptySel(), scroll: null,
    userText: null, lastGen: null, textError: false, textWarn: false };
}
// a tab that can be reused when opening a file (empty, untouched, not tied to a file)
const isBlank = (tb) => !tb.state.nodes.length && !tb.dirty && !tb.fileHandle && !tb.undo.length;

function activateTab(tb) {
  flushText();
  const wrap = $('canvasWrap');
  if (cur) { cur.sel = sel; cur.scroll = { x: wrap.scrollLeft, y: wrap.scrollTop }; }
  cur = tb;
  state = tb.state;
  sel = tb.sel || emptySel();
  validateSel();
  drag = null;
  $('saveName').value = tb.name;
  update();
  if (tb.scroll) { wrap.scrollLeft = tb.scroll.x; wrap.scrollTop = tb.scroll.y; }
}
function newTab(st = blankState(state ? state.dir : 'TB'), name = null, handle = null) {
  const tb = makeTab(st, name, handle);
  const i = cur ? tabs.indexOf(cur) + 1 : tabs.length;
  tabs.splice(i, 0, tb);
  activateTab(tb);
  return tb;
}
function closeTab(tb) {
  if (tb.dirty && tb.state.nodes.length && !confirm(t('confirm.closeTab', tb.name))) return;
  const i = tabs.indexOf(tb);
  tabs.splice(i, 1);
  if (!tabs.length) { cur = null; newTab(blankState()); return; }
  if (tb === cur) { cur = null; activateTab(tabs[Math.min(i, tabs.length - 1)]); }
  else update();
}

function renderTabs() {
  $('tabList').innerHTML = tabs.map((tb) =>
    `<div class="tab${tb === cur ? ' active' : ''}" data-tab="${tb.id}" title="${escXml(tb.name)}">` +
    `<span class="tabName">${escXml(tb.name)}</span>` +
    (tb.dirty ? '<span class="tabDirty">●</span>' : '') +
    `<button class="tabClose" data-close="${tb.id}" title="${escXml(t('tab.close.title'))}">×</button></div>`).join('');
}
$('tabList').addEventListener('mousedown', (ev) => {
  const el = ev.target.closest('[data-tab]');
  if (!el) return;
  const tb = tabs.find((x) => x.id === el.dataset.tab);
  if (ev.button === 1) { ev.preventDefault(); closeTab(tb); return; }   // middle click closes
  if (ev.button !== 0 || ev.target.closest('[data-close]')) return;
  if (tb !== cur) activateTab(tb);
});
$('tabList').addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-close]');
  if (btn) closeTab(tabs.find((x) => x.id === btn.dataset.close));
});
$('btnNewTab').addEventListener('click', () => newTab());

// all tabs are remembered by the browser (undo history is not)
function persist() {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify({
      active: tabs.indexOf(cur),
      tabs: tabs.map((tb) => ({ name: tb.name, dirty: tb.dirty, state: tb.state, text: tb.userText })),
    }));
  } catch (_) { /* ignore (storage full or unavailable) */ }
}
const validState = (s) => s && Array.isArray(s.nodes) && Array.isArray(s.edges);

function restoreTabs() {
  try {
    const saved = JSON.parse(localStorage.getItem(TABS_KEY) || 'null');
    if (saved && Array.isArray(saved.tabs)) {
      for (const s of saved.tabs) {
        if (!validState(s.state)) continue;
        s.state.dir ||= 'TB';
        s.state.nextId ||= s.state.nodes.length + 1;
        s.state.edgeNext ||= s.state.edges.length + 1;
        const tb = makeTab(s.state, s.name, null, !!s.dirty);
        if (typeof s.text === 'string') { tb.userText = s.text; tb.lastGen = codeOf(s.state); }
        tabs.push(tb);
      }
      if (tabs.length) { activateTab(tabs[Math.max(0, Math.min(saved.active || 0, tabs.length - 1))]); return; }
    }
  } catch (_) { /* ignore */ }
  // first start: take over the diagram remembered by older versions, otherwise show the example
  let st = null;
  try {
    const v1 = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (validState(v1)) st = v1;
  } catch (_) { /* ignore */ }
  newTab(st || exampleState());
}

// ---------------------------------------------------------------- files (save / open)
const canPick = 'showSaveFilePicker' in window;   // Chrome/Edge: write directly to the opened file

function fileContent(tb = cur) {
  const st = tb.state;
  if (isMindmap(st)) return (tb.userText != null && !tb.textError ? tb.userText : st.text).replace(/\s+$/, '') + '\n';
  const layout = { dir: st.dir, nextId: st.nextId, edgeNext: st.edgeNext, nodes: st.nodes, edges: st.edges, extra: st.extra || [] };
  const code = tb.userText != null && !tb.textError ? tb.userText.replace(/\s+$/, '') : codeOf(st);
  return code + '\n\n' + LAYOUT_TAG + ' ' + JSON.stringify(layout) + '\n';
}
function baseName() {
  return ($('saveName').value.trim() || 'diagram').replace(/\.(mmd|mermaid|json|md|txt)$/i, '').replace(/[\\/:*?"<>|]+/g, '_');
}
const stripExt = (fileName) => fileName.replace(/\.(mmd|mermaid|json|md|txt)$/i, '');
function setName(name) {
  cur.name = name || untitledName();
  $('saveName').value = cur.name;
}
$('saveName').addEventListener('input', (ev) => {
  cur.name = ev.target.value.trim() || UNTITLED;
  renderTabs(); persist();
});
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save(asNew = false) {
  await flushText();
  const tb = cur;
  try {
    if (canPick) {
      if (!tb.fileHandle || asNew) {
        tb.fileHandle = await window.showSaveFilePicker({
          suggestedName: baseName() + '.mmd',
          types: [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }],
        });
        if (tb === cur) setName(stripExt(tb.fileHandle.name)); else tb.name = stripExt(tb.fileHandle.name);
      }
      const w = await tb.fileHandle.createWritable();
      await w.write(fileContent(tb));
      await w.close();
      toast(t('toast.saved', tb.fileHandle.name));
    } else {
      download(baseName() + '.mmd', fileContent(tb), 'text/plain;charset=utf-8');
      toast(t('toast.downloaded', baseName() + '.mmd'));
    }
    tb.dirty = false;
    update();
  } catch (err) {
    if (err.name !== 'AbortError') toast(t('toast.saveError', err.message));
  }
}

// Opens a diagram in a new tab (or in the current one, if it is empty and untouched).
function loadText(text, name, handle = null, msg = null) {
  let next, src = null;
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) next = JSON.parse(trimmed);   // .json from the local (Python) version
  else {
    // the Mermaid text decides the content; a layout saved by this editor only the positions
    const tagLine = text.split('\n').find((l) => l.trim().startsWith(LAYOUT_TAG));
    const body = text.split('\n').filter((l) => !l.trim().startsWith(LAYOUT_TAG)).join('\n');
    if (isMindmapText(mermaidSource(body))) {
      src = mermaidSource(body).replace(/\s+$/, '');
      next = parseMindmap(src);
    } else next = parseMermaid(body, { useLayoutTag: false });
    if (tagLine && !isMindmap(next)) {
      try { next = mergeLayout(next, JSON.parse(tagLine.trim().slice(LAYOUT_TAG.length))); } catch (_) { /* keep automatic layout */ }
    }
    if (!isMindmap(next)) src = mermaidSource(body).replace(/\s+$/, '');
  }
  if (!validState(next)) throw new Error(t('err.unknownFormat'));
  next.extra ||= [];
  next.dir ||= 'TB';
  next.nextId ||= next.nodes.length + 1;
  next.edgeNext ||= next.edges.length + 1;
  const title = stripExt(name || '') || (isMindmap(next) ? untitledName('mindmap') : null);
  const unsupported = !!next.unsupported;
  delete next.unsupported;
  const useText = (tb) => {
    tb.userText = src; tb.lastGen = src != null ? codeOf(next) : null;
    tb.textError = false; tb.textWarn = unsupported;
  };
  if (cur && isBlank(cur)) {
    setState(next);
    sel = emptySel();
    cur.fileHandle = handle;
    cur.dirty = false;
    useText(cur);
    setName(title);
    update();
  } else {
    const tb = makeTab(next, title, handle);
    useText(tb);
    const i = cur ? tabs.indexOf(cur) + 1 : tabs.length;
    tabs.splice(i, 0, tb);
    activateTab(tb);
  }
  toast(msg || t('toast.opened', name));
}

// ---------------------------------------------------------------- paste from the clipboard
function importFromText(text) {
  if (!text || !text.trim()) { toast(t('toast.clipboardEmpty')); return false; }
  try {
    loadText(text, null, null, t('toast.pasted'));
    return true;
  } catch (err) {
    toast(t('toast.loadFailed', err.message));
    return false;
  }
}
function clipData(text) {
  const line = text.split('\n').find((l) => l.trim().startsWith(CLIP_TAG));
  if (!line) return null;
  try { return JSON.parse(line.trim().slice(CLIP_TAG.length)); } catch (_) { return null; }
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

// ⌘V outside text fields: copied components are inserted into the current diagram,
// any other Mermaid code is opened as a diagram (in a new tab)
document.addEventListener('paste', (ev) => {
  if (isTyping() || $('pasteDialog').open) return;
  ev.preventDefault();
  const text = ev.clipboardData.getData('text/plain');
  const data = clipData(text);
  if (data) pasteComponents(data);
  else importFromText(text);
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
      if (err.name !== 'AbortError') toast(t('toast.error', err.message));
    }
  } else {
    $('fileInput').click();
  }
}
$('fileInput').addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  try { loadText(await f.text(), f.name); } catch (err) { toast(t('toast.error', err.message)); }
});

// dropping files onto the window (each opens in its own tab)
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
  const items = [...(ev.dataTransfer?.items || [])].filter((i) => i.kind === 'file');
  const entries = await Promise.all(items.map(async (item) => ({
    file: item.getAsFile(),
    handle: item.getAsFileSystemHandle ? await item.getAsFileSystemHandle().catch(() => null) : null,
  })));
  for (const { file, handle } of entries) {
    try {
      loadText(await file.text(), file.name, handle && handle.kind === 'file' && !/\.json$/i.test(file.name) ? handle : null);
    } catch (err) { toast(t('toast.error', err.message)); }
  }
});

$('btnSave').addEventListener('click', () => save(false));
$('btnSaveAs').addEventListener('click', () => save(true));
$('btnOpen').addEventListener('click', openFile);
$('btnNew').addEventListener('click', () => newTab());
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

// ---------------------------------------------------------------- editing the code as text
// Typing in the code panel updates the canvas and the preview (after a short pause);
// switching back to the canvas and editing there regenerates the code.
const codeArea = $('code');
let textTimer = null, textSeq = 0, textUndoOpen = false;

function setCodeStatus(kind, msg = '') {
  const el = $('codeStatus');
  el.className = 'codeStatus ' + kind;
  el.textContent = kind === 'error' ? t('code.error', msg.replace(/\s+/g, ' ')) : kind === 'warn' ? t('code.warnUnsupported') : t('code.synced');
  el.title = kind === 'error' ? msg : '';
}

// Applies the text of the code panel to the diagram of tab tb. Only text that Mermaid itself
// accepts is applied; otherwise the canvas keeps the last valid state and the error is shown.
async function syncFromText(tb = cur, text = codeArea.value) {
  const seq = ++textSeq;
  let err = null, parsed = null;
  if (window.mermaid) {
    try { await mermaid.parse(text); } catch (e) { err = e; }
  }
  if (!err) {
    try {
      parsed = isMindmapText(text) ? parseMindmap(text) : parseMermaid(text, { useLayoutTag: false });
    } catch (e) { err = e; }
  }
  if (seq !== textSeq) return;   // newer text is already being processed
  if (err) {
    tb.userText = text;
    tb.lastGen = codeOf(tb.state);
    tb.textError = true;
    tb.textErrorMsg = String(err.message || err);
    if (tb === cur) setCodeStatus('error', tb.textErrorMsg);
    persist();
    return;
  }
  // one undo step per editing session in the code panel
  if (!(textUndoOpen && tb === cur)) {
    tb.undo.push(JSON.stringify({ st: tb.state, txt: tb.userText }));
    if (tb.undo.length > 200) tb.undo.shift();
    tb.redo.length = 0;
    textUndoOpen = tb === cur;
  }
  tb.dirty = true;
  tb.textWarn = !!parsed.unsupported;
  delete parsed.unsupported;
  parsed.edgeNext = parsed.edges.length + 1;
  const next = isMindmap(parsed) || isMindmap(tb.state) ? parsed : mergeLayout(parsed, tb.state);
  tb.state = next;
  tb.userText = text;
  tb.lastGen = codeOf(next);
  tb.textError = false;
  if (tb === cur) { state = next; validateSel(); update(); } else persist();
}
// applies pending typing right away (before saving, switching tabs, leaving the code panel)
function flushText() {
  if (!textTimer) return Promise.resolve();
  clearTimeout(textTimer);
  textTimer = null;
  return syncFromText(cur, codeArea.value);
}

codeArea.addEventListener('focus', () => { textUndoOpen = false; });
codeArea.addEventListener('input', () => {
  schedulePreview(codeArea.value);
  clearTimeout(textTimer);
  textTimer = setTimeout(() => { textTimer = null; syncFromText(cur, codeArea.value); }, 400);
});
codeArea.addEventListener('blur', () => { flushText(); });
codeArea.addEventListener('keydown', (ev) => {
  const v = codeArea.value, s = codeArea.selectionStart, e = codeArea.selectionEnd;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  if (ev.key === 'Tab' && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
    // Tab / Shift+Tab indent or outdent the current line(s); a mindmap uses 2 spaces, a flowchart 4
    ev.preventDefault();
    const unit = isMindmapText(v) ? '  ' : '    ';
    let lineEnd = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e);
    if (lineEnd < 0) lineEnd = v.length;
    const block = v.slice(lineStart, lineEnd);
    const out = block.split('\n').map((l) => (ev.shiftKey ? l.replace(new RegExp('^ {1,' + unit.length + '}'), '') : unit + l)).join('\n');
    codeArea.setSelectionRange(lineStart, lineEnd);
    document.execCommand('insertText', false, out);
    if (s === e && !block.includes('\n')) {
      const pos = Math.max(lineStart, s + out.length - block.length);
      codeArea.setSelectionRange(pos, pos);
    } else codeArea.setSelectionRange(lineStart, lineStart + out.length);
  } else if (ev.key === 'Enter' && !ev.shiftKey && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !ev.isComposing) {
    // a new line starts with the same indentation (quick note-taking in a mindmap)
    ev.preventDefault();
    const indent = v.slice(lineStart, s).match(/^[ \t]*/)[0];
    document.execCommand('insertText', false, '\n' + indent);
  } else if (ev.key === 'Escape') {
    codeArea.blur();
  }
});

// ---------------------------------------------------------------- mindmap
// A mindmap tab is edited as text (indentation = hierarchy); the canvas shows the tree
// read-only and "Convert to flowchart" turns it into an ordinary, graphically editable diagram.
const isMindmap = (st) => !!st && st.kind === 'mindmap';

// first meaningful line (after comments and front matter) is "mindmap"
function isMindmapText(text) {
  let front = false;
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    if (l === '---') { front = !front; continue; }
    if (front || !l || l.startsWith('%%')) continue;
    return /^mindmap\b/.test(l);
  }
  return false;
}

// node: "text", "id[text]", "id(text)", "id((text))", "id))text((", "id)text(", "id{{text}}"
const MM_SHAPES = [['((', '))', 'circle'], ['))', '((', 'hexagon'], ['{{', '}}', 'hexagon'], [')', '(', 'round'], ['(', ')', 'round'], ['[', ']', 'rect']];
function mmCleanText(s) {
  s = s.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  if (s.length >= 2 && s.startsWith('`') && s.endsWith('`')) s = s.slice(1, -1);
  return s.replace(/#quot;/g, '"').trim();
}
function mmNode(s) {
  // like Mermaid: everything before the first shape bracket is the id (it may contain spaces)
  const m = s.match(/^([^()[\]{}]*?)(\(\(|\)\)|\{\{|\(|\)|\[)/u);
  if (m) {
    for (const [open, close, shape] of MM_SHAPES) {
      if (m[2] === open && s.endsWith(close) && s.length >= m[0].length + close.length) {
        return { id: m[1].trim() || null, text: mmCleanText(s.slice(m[0].length, s.length - close.length)), shape };
      }
    }
  }
  return { id: null, text: mmCleanText(s), shape: 'round' };
}

function parseMindmap(src) {
  const nodes = [], edges = [], stack = [];
  const used = new Set();
  let header = false, front = false, auto = 1;
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (!header) {
      if (l === '---') front = !front;
      else if (!front && /^mindmap\b/.test(l)) header = true;
      continue;
    }
    if (!l || l.startsWith('%%') || l.startsWith('::icon') || l.startsWith(':::')) continue;
    const indent = raw.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length;
    const r = mmNode(l);
    let id = r.id && /^[\p{L}\p{N}_]+$/u.test(r.id) && !used.has(r.id) ? r.id : null;
    while (!id) { const c = 'm' + auto++; if (!used.has(c)) id = c; }
    used.add(id);
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack.length ? stack[stack.length - 1].id : null;
    nodes.push({ id, text: r.text || id, shape: r.shape, color: 0, x: 0, y: 0 });
    if (parent) edges.push({ id: 'e' + (edges.length + 1), from: parent, to: id, type: 'open', label: '' });
    stack.push({ indent, id });
  }
  if (!nodes.length) throw new Error(t('err.emptyMindmap'));
  colorBranches(nodes, edges);
  treeLayout(nodes, edges);
  return { kind: 'mindmap', text: src, dir: 'LR', nodes, edges, extra: [], nextId: nodes.length + 1, edgeNext: edges.length + 1 };
}

// every main branch gets its own color (like Mermaid's mindmap)
function colorBranches(nodes, edges) {
  const kids = new Map(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => kids.get(e.from).push(e.to));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const paint = (id, c) => { byId.get(id).color = c; kids.get(id).forEach((k) => paint(k, c)); };
  const roots = nodes.filter((n) => !edges.some((e) => e.to === n.id));
  for (const r of roots) kids.get(r.id).forEach((k, i) => paint(k, 1 + (i % (COLORS.length - 1))));
}

// left-to-right tree: depth -> column, leaves stacked, parents centered on their children
function treeLayout(nodes, edges) {
  const kids = new Map(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => kids.get(e.from).push(e.to));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depth = new Map(), colW = [];
  const roots = nodes.filter((n) => !edges.some((e) => e.to === n.id));
  const walkDepth = (id, d) => {
    depth.set(id, d);
    colW[d] = Math.max(colW[d] || 0, nodeSize(byId.get(id)).w);
    kids.get(id).forEach((k) => walkDepth(k, d + 1));
  };
  roots.forEach((r) => walkDepth(r.id, 0));
  const colX = [];
  colW.forEach((w, d) => { colX[d] = d ? colX[d - 1] + colW[d - 1] / 2 + 70 + w / 2 : 60 + w / 2; });
  let nextY = 60;
  const place = (id) => {
    const n = byId.get(id), ks = kids.get(id);
    n.x = snap(colX[depth.get(id)]);
    if (!ks.length) { n.y = snap(nextY); nextY += nodeSize(n).h + 26; return; }
    ks.forEach(place);
    n.y = snap((byId.get(ks[0]).y + byId.get(ks[ks.length - 1]).y) / 2);
  };
  roots.forEach((r) => { place(r.id); nextY += 30; });
}

function newMindmap() {
  const text = `mindmap\n  root((${t('mm.ex.topic')}))\n    ${t('mm.ex.idea')} 1\n      ${t('mm.ex.detail')}\n    ${t('mm.ex.idea')} 2`;   // the cursor ends on the last idea: Enter continues at its level
  const st = parseMindmap(text);
  const tb = makeTab(st, untitledName('mindmap'));
  tb.userText = text; tb.lastGen = text;
  const i = cur ? tabs.indexOf(cur) + 1 : tabs.length;
  tabs.splice(i, 0, tb);
  activateTab(tb);
  codeArea.focus();
  codeArea.setSelectionRange(text.length, text.length);
}

// mindmap -> flowchart in a new tab (the mindmap stays as it is)
function convertMindmap() {
  if (!isMindmap(state)) return;
  const nodes = state.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, text: n.text, shape: SHAPES[n.shape] ? n.shape : 'rect', color: n.color }));
  const edges = state.edges.map((e, i) => ({ id: 'e' + (i + 1), from: e.from, to: e.to, type: 'arrow', label: '' }));
  const st = { dir: 'LR', nodes, edges, extra: [], edgeNext: edges.length + 1,
    nextId: 1 + Math.max(0, ...nodes.map((n) => +(n.id.match(/^n(\d+)$/) || [0, 0])[1])) };
  newTab(st, `${cur.name} – flowchart`);
  toast(t('toast.converted'));
}
$('btnNewMindmap').addEventListener('click', newMindmap);
$('btnConvert').addEventListener('click', convertMindmap);


// ---------------------------------------------------------------- in-place text editing
// Double-click (or Enter) on a node or link opens a text box right on the canvas.
// Enter = done, Shift+Enter = new line, Esc = cancel; the diagram updates while typing.
let inplace = null;   // { kind, id, orig, pushed, cx, cy, minW, minH }
const inplaceBox = $('inplace');

function focusText() {
  const one = single();
  if (one) editInPlace(one.kind, one.id);
}
function editInPlace(kind, id) {
  if (isMindmap(state)) return;
  closeInPlace(true);
  const item = kind === 'node' ? node(id) : edge(id);
  if (!item) return;
  let cx, cy, minW, minH;
  if (kind === 'node') {
    const s = nodeSize(item);
    cx = item.x; cy = item.y; minW = Math.max(s.w, 110); minH = Math.max(s.h, 32);
  } else {
    const p = labelPos.get(id);
    if (!p) return;
    cx = p.x; cy = p.y; minW = 130; minH = 30;
  }
  const text = (kind === 'node' ? item.text : item.label) || '';
  inplace = { kind, id, orig: text, pushed: false, cx, cy, minW, minH };
  inplaceBox.value = text.replace(/<br\s*\/?>/gi, '\n');
  inplaceBox.placeholder = kind === 'edge' ? t('prop.edgePlaceholder') : '';
  inplaceBox.hidden = false;
  sizeInPlace();
  inplaceBox.focus();
  inplaceBox.select();
}
function sizeInPlace() {
  if (!inplace) return;
  const lines = inplaceBox.value.split('\n');
  const w = Math.max(inplace.minW, ...lines.map((l) => textWidth(l) + 28));
  const h = Math.max(inplace.minH, lines.length * 18 + 14);
  Object.assign(inplaceBox.style, {
    left: inplace.cx - w / 2 + 'px', top: inplace.cy - h / 2 + 'px', width: w + 'px', height: h + 'px',
  });
}
function setInPlaceText(value) {
  const item = inplace.kind === 'node' ? node(inplace.id) : edge(inplace.id);
  if (!item) return;
  if (inplace.kind === 'node') item.text = value; else item.label = value;
}
// commit = keep the typed text; otherwise restore the original and drop the undo step
function closeInPlace(commit) {
  if (!inplace) return;
  const ip = inplace;
  inplace = null;
  inplaceBox.hidden = true;
  if (!commit && ip.pushed) {
    inplace = ip; setInPlaceText(ip.orig); inplace = null;
    cur.undo.pop();
    update();
  } else if (ip.pushed) {
    update();
  }
}
inplaceBox.addEventListener('input', () => {
  if (!inplace) return;
  if (!inplace.pushed) { pushUndo(); inplace.pushed = true; }
  setInPlaceText(inplaceBox.value.replace(/\n/g, '<br>'));
  sizeInPlace();
  update();
});
inplaceBox.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); closeInPlace(true); inplaceBox.blur(); }
  else if (ev.key === 'Escape') { ev.preventDefault(); closeInPlace(false); inplaceBox.blur(); }
  else if (ev.key === 'Tab') { ev.preventDefault(); closeInPlace(true); inplaceBox.blur(); }
  ev.stopPropagation();
});
inplaceBox.addEventListener('blur', () => closeInPlace(true));
inplaceBox.addEventListener('mousedown', (ev) => ev.stopPropagation());

// ---------------------------------------------------------------- program version
$('appVersion').textContent = 'v' + (window.APP_VERSION || '?');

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
restoreTabs();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
