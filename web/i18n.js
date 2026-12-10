// UI translations (Slovak / English).
// Language: the user's choice from the selector (stored in localStorage), otherwise English.
'use strict';

const LANG_KEY = 'mermaidWebEditor.lang';

const STRINGS = {
  en: {
    'btn.new': 'New',
    'btn.new.title': 'New empty diagram in a new tab',
    'btn.newMindmap': 'New mindmap',
    'btn.newMindmap.title': 'New mindmap in a new tab – quick notes as an indented list',
    'btn.convert': 'Convert to flowchart',
    'btn.convert.title': 'Creates a flowchart with the same structure in a new tab (it can then be edited graphically)',
    'mm.info': '<b>Mindmap</b> – write in the code panel: one idea per line, <b>indentation</b> = hierarchy (<b>Enter</b> keeps it, <b>Tab / ⇧Tab</b> changes it). The canvas only shows the tree.',
    'mm.ex.topic': 'Topic',
    'mm.ex.idea': 'Idea',
    'mm.ex.detail': 'Detail',
    'toast.converted': 'Converted to a flowchart in a new tab',
    'toast.mindmapNoPaste': 'Components can only be pasted into a flowchart',
    'err.emptyMindmap': 'The mindmap has no nodes.',
    'btn.open': 'Open…',
    'btn.open.title': 'Open a .mmd or .json file (⌘O); you can also drop a file onto the window',
    'btn.paste': 'Paste code',
    'btn.paste.title': 'Load Mermaid code from the clipboard (or press ⌘V on the canvas)',
    'save.name.placeholder': 'file name',
    'save.name.title': 'File name used when saving',
    'btn.save': 'Save',
    'btn.save.title': 'Save (⌘S)',
    'btn.saveAs': 'Save as…',
    'btn.saveAs.title': 'Save as a new file (⇧⌘S)',
    'lang.title': 'Language',

    'tb.dir': 'Direction',
    'tb.addNode': '+ Node',
    'zoom.in.title': 'Zoom in (⌘+, or ⌘ + wheel / pinch)',
    'zoom.out.title': 'Zoom out (⌘−)',
    'zoom.reset.title': 'Back to 100 % (⌘0)',
    'zoom.fit': 'Fit',
    'zoom.fit.title': 'Show the whole diagram',
    'pzoom.in.title': 'Zoom the preview in (or ⌘ + wheel / pinch over the preview)',
    'pzoom.out.title': 'Zoom the preview out',
    'pzoom.reset.title': 'Switch between “fit to width” and 100 %',
    'pzoom.fit': 'Fit',
    'split.title': 'Drag to resize; double-click = default',
    'tb.group': 'Subgraph',
    'tb.group.title': 'Put the selected nodes into a new subgraph (⌘G); with nothing selected, adds an empty one',
    'tb.ungroup': 'Ungroup',
    'tb.ungroup.title': 'Remove the selected subgraph frame and keep its content (⇧⌘G)',
    'tb.layout': 'Auto-layout',
    'tb.layout.title': 'Arrange the diagram the way Mermaid lays it out (as in the preview)',
    'group.default': 'Subgraph',
    'toast.layoutFailed': 'Auto-layout is not available (the Mermaid code has an error or mermaid.js did not load)',
    'tb.text': 'Text',
    'tb.shape': 'Shape',
    'tb.color': 'Color',
    'tb.edge': 'Link',
    'tb.delete': 'Delete',
    'tb.undo.title': 'Undo (⌘Z)',
    'tb.redo.title': 'Redo (⇧⌘Z)',
    'prop.placeholder': 'select a node / link / subgraph',
    'prop.edgePlaceholder': 'link label (optional)',

    'hint': '<b>Double-click</b> the canvas = new node · ' +
      '<b>drag from the dot</b> (or Shift + drag a node) = link; dropping on empty space creates a new node · ' +
      '<b>double-click</b> a node/link = edit text (<code>&lt;br&gt;</code> = line break) · ' +
      '<b>drag on empty canvas</b> = select · <b>⌘/Ctrl + click</b> = add to selection · <b>⌘A</b> = select all · ' +
      '<b>⌘G</b> = subgraph from the selection; drag a node into / out of a frame = add / remove; drag the frame title = move it · ' +
      '<b>⌘ + wheel</b> or pinch = zoom (⌘+ / ⌘− / ⌘0) · ' +
      '<b>⌘C / ⌘X / ⌘V</b> = copy / cut / paste (also between tabs) · ' +
      '<b>Del</b> = delete · <b>⌘Z</b> = undo · <b>⌘S</b> = save',

    'panel.code': 'Mermaid code',
    'code.title': 'Editable: changes appear on the canvas and in the preview',
    'code.synced': 'Editable – text and canvas are in sync',
    'code.error': 'Not applied to the canvas: {0}',
    'code.warnUnsupported': 'some lines are not supported by the canvas and were ignored',
    'btn.copy': 'Copy',
    'btn.copyQuarto': 'Copy for Quarto',
    'btn.copyQuarto.title': 'Wraps the code in a ```{mermaid} … ``` block',
    'panel.preview': 'Preview',
    'btn.svg': 'Download SVG',
    'btn.svg.title': 'Download the rendered diagram as SVG',

    'paste.heading': 'Paste Mermaid code',
    'paste.text': 'Paste the diagram code (⌘V). It can also be a whole <code>```{mermaid} … ```</code> block or text that contains one.',
    'paste.placeholder': 'flowchart TB\n    A[Start] --> B{Question?}\n    B -->|yes| C[End]',
    'paste.cancel': 'Cancel',
    'paste.ok': 'Load',
    'drop.hint': 'Drop a .mmd / .json file to open it',

    'shape.rect': 'Rectangle',
    'shape.round': 'Rounded',
    'shape.stadium': 'Stadium',
    'shape.subroutine': 'Subroutine',
    'shape.cylinder': 'Database',
    'shape.circle': 'Circle',
    'shape.rhombus': 'Decision',
    'shape.hexagon': 'Hexagon',
    'shape.parallelogram': 'Input/output',

    'edge.arrow': 'arrow -->',
    'edge.open': 'line ---',
    'edge.dotted': 'dotted -.->',
    'edge.dottedOpen': 'dotted -.-',
    'edge.thick': 'thick ==>',
    'edge.both': 'two-way <-->',
    'edge.invisible': 'invisible ~~~',

    'color.default': 'default',
    'color.blue': 'blue',
    'color.green': 'green',
    'color.yellow': 'yellow',
    'color.orange': 'orange',
    'color.red': 'red',
    'color.purple': 'purple',
    'color.gray': 'gray',

    'example.start': 'Start',
    'example.process': 'Process',
    'example.done': 'Done?',
    'example.no': 'no',
    'node.default': 'Node',

    'preview.unavailable': 'Preview is not available (mermaid.js failed to load). The code on the left works anyway.',
    'preview.error': 'Error in Mermaid code:',
    'toast.copied': 'Mermaid code copied ✓',
    'toast.quartoCopied': 'Quarto block copied ✓',
    'toast.saved': 'Saved: {0}',
    'toast.downloaded': 'Downloaded: {0}',
    'toast.saveError': 'Error while saving: {0}',
    'toast.opened': 'Opened: {0}',
    'toast.clipboardEmpty': 'The clipboard is empty',
    'toast.pasted': 'Diagram loaded from the clipboard',
    'toast.copiedN': 'Copied: {0} nodes, {1} links',
    'toast.cutN': 'Cut: {0} nodes, {1} links',
    'toast.pastedN': 'Pasted: {0} nodes, {1} links',
    'prop.multi': '{0} items selected',
    'tab.new.title': 'New tab',
    'tab.close.title': 'Close tab',
    'confirm.closeTab': 'Close "{0}"? Unsaved changes will be lost.',
    'toast.loadFailed': 'Could not load: {0}',
    'toast.error': 'Error: {0}',
    'toast.previewNotReady': 'The preview has not been rendered yet',
    'err.unsupported': 'Only flowchart/graph diagrams are supported (not {0}).',
    'err.noFlowchart': 'No flowchart diagram found.',
    'err.unknownFormat': 'Unknown file format.',
  },

  sk: {
    'btn.new': 'Nový',
    'btn.new.title': 'Nový prázdny diagram v novej záložke',
    'btn.newMindmap': 'Nová mindmapa',
    'btn.newMindmap.title': 'Nová myšlienková mapa v novej záložke – rýchle poznámky ako odsadený zoznam',
    'btn.convert': 'Previesť na flowchart',
    'btn.convert.title': 'Vytvorí flowchart s rovnakou štruktúrou v novej záložke (ten sa dá ďalej upravovať graficky)',
    'mm.info': '<b>Mindmapa</b> – píš v paneli s kódom: jedna myšlienka na riadok, <b>odsadenie</b> = hierarchia (<b>Enter</b> ho zachová, <b>Tab / ⇧Tab</b> ho zmení). Plátno strom len zobrazuje.',
    'mm.ex.topic': 'Téma',
    'mm.ex.idea': 'Myšlienka',
    'mm.ex.detail': 'Detail',
    'toast.converted': 'Prevedené na flowchart v novej záložke',
    'toast.mindmapNoPaste': 'Prvky sa dajú vložiť len do flowchartu',
    'err.emptyMindmap': 'Mindmapa nemá žiadne uzly.',
    'btn.open': 'Otvoriť…',
    'btn.open.title': 'Otvoriť .mmd alebo .json (⌘O); súbor môžeš aj pretiahnuť do okna',
    'btn.paste': 'Vložiť kód',
    'btn.paste.title': 'Načítať mermaid kód zo schránky (alebo stlač ⌘V na ploche)',
    'save.name.placeholder': 'názov súboru',
    'save.name.title': 'Názov súboru pri ukladaní',
    'btn.save': 'Uložiť',
    'btn.save.title': 'Uložiť (⌘S)',
    'btn.saveAs': 'Uložiť ako…',
    'btn.saveAs.title': 'Uložiť ako nový súbor (⇧⌘S)',
    'lang.title': 'Jazyk',

    'tb.dir': 'Smer',
    'tb.addNode': '+ Uzol',
    'zoom.in.title': 'Priblížiť (⌘+, alebo ⌘ + koliesko / roztiahnutie prstami)',
    'zoom.out.title': 'Oddialiť (⌘−)',
    'zoom.reset.title': 'Späť na 100 % (⌘0)',
    'zoom.fit': 'Celý',
    'zoom.fit.title': 'Zobraziť celý diagram',
    'pzoom.in.title': 'Priblížiť náhľad (alebo ⌘ + koliesko / prsty nad náhľadom)',
    'pzoom.out.title': 'Oddialiť náhľad',
    'pzoom.reset.title': 'Prepnúť medzi „na šírku“ a 100 %',
    'pzoom.fit': 'Na šírku',
    'split.title': 'Ťahaním zmeníš veľkosť; dvojklik = pôvodná',
    'tb.group': 'Skupina',
    'tb.group.title': 'Vloží vybrané uzly do nového subgraphu (⌘G); bez výberu pridá prázdny',
    'tb.ungroup': 'Zrušiť skupinu',
    'tb.ungroup.title': 'Odstráni rámček vybraného subgraphu, obsah zostane (⇧⌘G)',
    'tb.layout': 'Rozložiť',
    'tb.layout.title': 'Usporiada diagram tak, ako ho rozloží Mermaid (ako v náhľade)',
    'group.default': 'Skupina',
    'toast.layoutFailed': 'Automatické rozloženie nie je dostupné (chyba v mermaid kóde alebo sa nenačítal mermaid.js)',
    'tb.text': 'Text',
    'tb.shape': 'Tvar',
    'tb.color': 'Farba',
    'tb.edge': 'Spojenie',
    'tb.delete': 'Zmazať',
    'tb.undo.title': 'Späť (⌘Z)',
    'tb.redo.title': 'Znova (⇧⌘Z)',
    'prop.placeholder': 'vyber uzol / spojenie / skupinu',
    'prop.edgePlaceholder': 'popis spojenia (nepovinný)',

    'hint': '<b>Dvojklik</b> na plochu = nový uzol · ' +
      '<b>ťahaj z bodky</b> (alebo Shift + ťahaj uzol) = spojenie, pustenie do prázdna vytvorí nový uzol · ' +
      '<b>dvojklik</b> na uzol/spojenie = úprava textu (<code>&lt;br&gt;</code> = nový riadok) · ' +
      '<b>ťahanie po prázdnej ploche</b> = označiť · <b>⌘/Ctrl + klik</b> = pridať k výberu · <b>⌘A</b> = označiť všetko · ' +
      '<b>⌘G</b> = skupina (subgraph) z výberu; uzol pretiahnutý do / z rámčeka = pridať / odobrať; ťahanie za nadpis = presun rámčeka · ' +
      '<b>⌘ + koliesko</b> alebo prsty = zoom (⌘+ / ⌘− / ⌘0) · ' +
      '<b>⌘C / ⌘X / ⌘V</b> = kopírovať / vystrihnúť / vložiť (aj medzi záložkami) · ' +
      '<b>Del</b> = zmazať · <b>⌘Z</b> = späť · <b>⌘S</b> = uložiť',

    'panel.code': 'Mermaid kód',
    'code.title': 'Dá sa upravovať: zmeny sa prejavia na plátne aj v náhľade',
    'code.synced': 'Dá sa upravovať – text a plátno sú zosúladené',
    'code.error': 'Neprenesené na plátno: {0}',
    'code.warnUnsupported': 'niektoré riadky plátno nepodporuje, boli vynechané',
    'btn.copy': 'Kopírovať',
    'btn.copyQuarto': 'Kopírovať pre Quarto',
    'btn.copyQuarto.title': 'Obalí kód do bloku ```{mermaid} … ```',
    'panel.preview': 'Náhľad',
    'btn.svg': 'Stiahnuť SVG',
    'btn.svg.title': 'Stiahnuť vykreslený diagram ako SVG',

    'paste.heading': 'Vložiť mermaid kód',
    'paste.text': 'Vlož kód diagramu (⌘V). Môže byť aj celý blok <code>```{mermaid} … ```</code> alebo text, ktorý taký blok obsahuje.',
    'paste.placeholder': 'flowchart TB\n    A[Začiatok] --> B{Otázka?}\n    B -->|áno| C[Koniec]',
    'paste.cancel': 'Zrušiť',
    'paste.ok': 'Načítať',
    'drop.hint': 'Pusť súbor .mmd / .json na otvorenie',

    'shape.rect': 'Obdĺžnik',
    'shape.round': 'Zaoblený',
    'shape.stadium': 'Štadión',
    'shape.subroutine': 'Podprogram',
    'shape.cylinder': 'Databáza',
    'shape.circle': 'Kruh',
    'shape.rhombus': 'Rozhodnutie',
    'shape.hexagon': 'Šesťuholník',
    'shape.parallelogram': 'Vstup/výstup',

    'edge.arrow': 'šípka -->',
    'edge.open': 'čiara ---',
    'edge.dotted': 'bodkovaná -.->',
    'edge.dottedOpen': 'bodkovaná -.-',
    'edge.thick': 'hrubá ==>',
    'edge.both': 'obojsmerná <-->',
    'edge.invisible': 'neviditeľná ~~~',

    'color.default': 'predvolená',
    'color.blue': 'modrá',
    'color.green': 'zelená',
    'color.yellow': 'žltá',
    'color.orange': 'oranžová',
    'color.red': 'červená',
    'color.purple': 'fialová',
    'color.gray': 'sivá',

    'example.start': 'Štart',
    'example.process': 'Spracovanie',
    'example.done': 'Hotovo?',
    'example.no': 'nie',
    'node.default': 'Uzol',

    'preview.unavailable': 'Náhľad nie je dostupný (mermaid.js sa nenačítal). Kód vľavo funguje aj tak.',
    'preview.error': 'Chyba v mermaid kóde:',
    'toast.copied': 'Mermaid kód skopírovaný ✓',
    'toast.quartoCopied': 'Quarto blok skopírovaný ✓',
    'toast.saved': 'Uložené: {0}',
    'toast.downloaded': 'Stiahnuté: {0}',
    'toast.saveError': 'Chyba pri ukladaní: {0}',
    'toast.opened': 'Otvorené: {0}',
    'toast.clipboardEmpty': 'Schránka je prázdna',
    'toast.pasted': 'Diagram načítaný zo schránky',
    'toast.copiedN': 'Skopírované: uzly {0}, spojenia {1}',
    'toast.cutN': 'Vystrihnuté: uzly {0}, spojenia {1}',
    'toast.pastedN': 'Vložené: uzly {0}, spojenia {1}',
    'prop.multi': 'vybraných položiek: {0}',
    'tab.new.title': 'Nová záložka',
    'tab.close.title': 'Zavrieť záložku',
    'confirm.closeTab': 'Zavrieť „{0}“? Neuložené zmeny sa stratia.',
    'toast.loadFailed': 'Nepodarilo sa načítať: {0}',
    'toast.error': 'Chyba: {0}',
    'toast.previewNotReady': 'Náhľad ešte nie je vykreslený',
    'err.unsupported': 'Podporovaný je iba diagram typu flowchart/graph (nie {0}).',
    'err.noFlowchart': 'Nenašiel som flowchart diagram.',
    'err.unknownFormat': 'Neznámy formát súboru.',
  },
};

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch (_) { /* storage unavailable */ }
  return 'en';
}

let LANG = detectLang();

// t('toast.saved', name) -> "Saved: name"
function t(key, ...args) {
  const s = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\d+)\}/g, (_, i) => (args[i] ?? ''));
}

// Translate static elements marked with data-i18n* attributes.
function applyI18n(root = document) {
  document.documentElement.lang = LANG;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

function setLang(lang) {
  if (!STRINGS[lang] || lang === LANG) return;
  LANG = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (_) { /* storage unavailable */ }
  applyI18n();
  window.dispatchEvent(new Event('langchange'));
}
