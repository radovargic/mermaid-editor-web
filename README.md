# Mermaid Editor Web

*[Slovenská verzia](README.sk.md)*

A simple offline editor for [Mermaid](https://mermaid.js.org) `flowchart` diagrams and mindmaps.
You draw the diagram with the mouse (nodes, links, labels, colors) **or write the Mermaid code** – the canvas, the code and a live preview stay in sync.
Mindmaps are written as a quick indented list and can be converted to a flowchart.
The resulting `.mmd` file can be used directly in Quarto, Markdown or on GitHub.

The whole app is static HTML + JavaScript; it needs no server and no Python.
`mermaid.js` is bundled, so the editor works without internet access and diagrams are never sent anywhere.
The interface is in English by default; Slovak can be selected in the top-right corner (the choice is remembered).

## Usage

### A. In the browser (recommended)

Open **https://radovargic.github.io/mermaid-editor-web/** (Chrome or Edge work best).

To install it as an app in the Dock and Spotlight:

- **Chrome / Edge:** the install icon in the address bar, or *⋮ → Cast, save and share → Install page as app*.
- **Safari:** *File → Add to Dock*.

An app installed this way also works offline.

### B. macOS app (DMG)

1. Download `MermaidEditorWeb-<version>.dmg` from [Releases](../../releases/latest).
2. Open the DMG and drag **Mermaid Editor Web** into the **Applications** folder.
3. On first launch macOS warns that it cannot verify the app (it is not signed with an Apple Developer certificate):
    1. click *Done*,
    2. open *System Settings → Privacy & Security*,
    3. at the bottom, next to the message about the blocked app, click *Open Anyway*.

   You only need to do this once.
   Alternatively, in Terminal: `xattr -dr com.apple.quarantine "/Applications/Mermaid Editor Web.app"`.

The app opens the editor in its own Google Chrome or Microsoft Edge window, otherwise in the default browser.

## Drawing on the canvas

- **Double-click on empty canvas** creates a node; **drag from the dot** at a node (or Shift + drag a node) creates a link – dropping it on empty space creates a new linked node.
- **Double-click a node or a link** edits its text right on the canvas; new nodes open for typing immediately.
  **Enter** = done, **Shift+Enter** = new line, **Esc** = cancel; **Enter** on a selected item opens the text box too.
- Shape, color, link type and direction are set in the toolbar; **Delete** removes the selection, **⌘Z / ⇧⌘Z** undo / redo.
- **Zoom:** ⌘/Ctrl + mouse wheel or a trackpad pinch zooms around the pointer; ⌘+ / ⌘− / ⌘0 or the buttons in the bottom-right corner of the canvas (**Fit** shows the whole diagram). Each tab keeps its own zoom.
- The divider between the canvas and the right panel, and the one between the code and the preview, can be dragged; a double-click returns it to the default position.
- The preview has its own zoom (−, +, and **Fit** = fit to the panel width / 100 %), also with ⌘ + wheel or a pinch over the preview.
- The header shows the program version.

## Subgraphs

- **Subgraph** (⌘G) puts the selected nodes into a new frame (`subgraph … end`) and opens its title for typing; with nothing selected it adds an empty frame.
  Frames can be nested: a frame made from nodes inside another frame stays inside it.
- The frame follows its content. **Drag a node into a frame** to add it, **drag it out** to remove it; **drag the frame by its title** (or border) to move it with everything inside.
- **Double-click the title** renames the frame; **Delete** removes the frame together with its content, **Ungroup** (⇧⌘G) removes only the frame.
- Imported code keeps `subgraph id["title"]`, nested subgraphs, `direction` inside a subgraph, links to a subgraph (`A --> S1`) and invisible links `~~~`.
- `classDef` / `class` / `style` lines (also `A:::name`) are shown on the canvas with the same fills, borders and dashes as in Mermaid.
- A diagram opened without a saved editor layout is arranged the way Mermaid lays it out; **Auto-layout** does it again at any time.

## Tabs, selection and copying

- Several diagrams can be open at once, each in its own tab (**+** or **New** opens a new one).
  Each tab has its own undo history and its own file; a dot next to the name marks unsaved changes.
- **Drag on empty canvas** draws a selection rectangle; **⌘/Ctrl + click** adds or removes an item; **⌘A** selects all.
  Selected nodes move together; shape, color, link type and **Delete** apply to the whole selection.
- **⌘C / ⌘X / ⌘V** copy, cut and paste selected nodes with their links, also between tabs and between editor windows.
  The clipboard holds plain Mermaid code (so it can be pasted e.g. into a `.qmd` file) plus a comment line with the exact data for the editor.

## Editing the code as text

- The **Mermaid code** panel is editable: changes appear on the canvas and in the preview shortly after you stop typing.
  Switch freely between the code and the canvas.
- Your text (formatting, order, `%%` comments) is kept as long as the diagram is not changed graphically; a graphical change regenerates the code.
- Existing nodes keep their canvas positions; new nodes are placed next to a linked node.
- Only code accepted by Mermaid is applied – otherwise the error is shown under the code and the canvas keeps the last valid diagram.
- `classDef`, `class`, `click`, `linkStyle` and `style` lines with other colors are kept; `subgraph … end` blocks become frames on the canvas.
- **Enter** keeps the indentation, **Tab / ⇧Tab** indent or outdent the current line(s), **Esc** leaves the panel; ⌘Z after leaving the panel undoes the whole text edit.

## Mindmaps

- **New mindmap** opens a Mermaid `mindmap` in a new tab: one idea per line, **indentation = hierarchy** (Enter keeps it, Tab / ⇧Tab change it).
  Node shapes: `((circle))`, `[square]`, `(rounded)`, `{{hexagon}}`, `))bang((`, `)cloud(`.
- The canvas shows the tree (one color per main branch); a mindmap is edited in the code panel.
- **Convert to flowchart** creates a flowchart with the same structure, shapes and colors in a new tab, which can then be edited graphically.
- A tab whose code starts with `mindmap` becomes a mindmap tab; mindmap files and pasted mindmaps open as mindmap tabs.

## Saving and opening

- **Save** (⌘S) writes a `.mmd` file: the Mermaid code (your own text, if you typed it) first, then a `%% mermaid-editor-layout: …` comment with the editor layout.
  Mermaid and Quarto (`%%| file: diagram.mmd`) ignore the comment. Mindmaps are saved as plain text.
    - Chrome / Edge: a *Save as* dialog opens; subsequent saves overwrite the same file.
    - Safari / Firefox: the file is downloaded to the *Downloads* folder.
- **Open…** (⌘O) or dropping files onto the window opens them in new tabs (or in the current tab if it is empty):
    - a `.mmd` file saved by this editor – the text decides the content, the saved layout the positions (so files edited in another editor open correctly),
    - plain Mermaid `flowchart` / `graph` code (the layout is computed) or a `mindmap`.
- **Paste code**, or ⌘V on the canvas, opens Mermaid code from the clipboard as a diagram in a new tab; a ```` ```{mermaid} ```` block or a whole Markdown text also works (the first diagram is used).
- **Download SVG** saves the rendered preview as an image.
- The browser remembers all open tabs (including the typed text), even after closing it.

## Development

```
web/          the app (index.html, app.js, i18n.js, style.css, vendor/mermaid.min.js, PWA files)
packaging/    macOS launcher (AppleScript), icon, install notes and the DMG build script
VERSION       current version
```

UI texts are in `web/i18n.js` (`en` and `sk`); to add a language, add another block there and an option to the `#lang` selector in `index.html`.
The version shown in the header comes from `web/version.js`; the DMG build and the GitHub Pages deploy overwrite it from `VERSION` / the tag.

Run locally, as on the web:

```bash
python3 -m http.server 8790 --directory web
```

and open http://127.0.0.1:8790/.

Build the DMG locally (output in `dist/`):

```bash
./packaging/build_dmg.command
```

### New release

1. When files in `web/` change, bump `CACHE = 'mermaid-editor-vN'` in `web/sw.js` so browsers fetch the new version.
2. Bump the version in `VERSION`, write the release notes to `release-notes/vX.Y.Z.md` and commit.
3. Create and push a tag:

   ```bash
   git tag v1.0.1
   git push origin main --tags
   ```

A push to `main` deploys the web app to GitHub Pages (workflow `pages.yml`; it can also be run manually from the *Actions* tab).
A `v*` tag builds the DMG on a macOS runner and attaches it to a new release (workflow `release.yml`);
the release description is taken from `release-notes/<tag>.md` if that file exists.

## License

Editor code: MIT, see [LICENSE](LICENSE).
Bundled Mermaid library: MIT, see [web/vendor/LICENSE-mermaid.txt](web/vendor/LICENSE-mermaid.txt).
