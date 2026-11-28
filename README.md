# Mermaid Editor Web

Jednoduchý offline editor [Mermaid](https://mermaid.js.org) diagramov typu `flowchart`.
Diagram sa kreslí myšou (uzly, šípky, popisy, farby) a vedľa sa priebežne generuje Mermaid kód a náhľad.
Výsledný súbor `.mmd` sa dá priamo použiť v Quarte, Markdowne alebo na GitHube.

Celá aplikácia je statické HTML + JavaScript, nepotrebuje server ani Python.
`mermaid.js` je pribalený, takže editor funguje aj bez internetu a diagramy sa nikam neodosielajú.

## Použitie

### A. Priamo v prehliadači (odporúčané)

Otvor **https://&lt;používateľ&gt;.github.io/mermaid-editor-web/** (najlepšie v Chrome alebo Edge).

Inštalácia ako aplikácia do Docku a Spotlightu:

- **Chrome / Edge:** ikona inštalácie v adresnom riadku, alebo *⋮ → Prenášať, uložiť a zdieľať → Inštalovať stránku ako aplikáciu*.
- **Safari:** *Súbor → Pridať do Docku*.

Takto nainštalovaná aplikácia funguje aj offline.

### B. Aplikácia pre macOS (DMG)

1. Stiahni `MermaidEditorWeb-<verzia>.dmg` z [Releases](../../releases/latest).
2. Otvor DMG a pretiahni **Mermaid Editor Web** do priečinka **Applications**.
3. Pri prvom spustení macOS upozorní, že aplikáciu nevie overiť (nie je podpísaná certifikátom Apple Developer):
    1. klikni na *Hotovo*,
    2. otvor *Systémové nastavenia → Súkromie a bezpečnosť*,
    3. dole pri hlásení o zablokovanej aplikácii klikni na *Napriek tomu otvoriť*.

   Stačí to urobiť raz.
   Alternatívne v Termináli: `xattr -dr com.apple.quarantine "/Applications/Mermaid Editor Web.app"`.

Aplikácia otvorí editor v samostatnom okne Google Chrome alebo Microsoft Edge, inak v predvolenom prehliadači.

## Ukladanie a otváranie

- **Uložiť** (⌘S) zapíše súbor `.mmd`: na začiatku je čistý Mermaid kód, na konci komentár `%% mermaid-editor-layout: …` s rozložením pre editor.
  Mermaid aj Quarto (`%%| file: diagram.mmd`) komentár ignorujú.
    - Chrome / Edge: otvorí sa okno *Uložiť ako*, ďalšie *Uložiť* prepisuje ten istý súbor.
    - Safari / Firefox: súbor sa stiahne do priečinka *Stiahnuté*.
- **Otvoriť…** (⌘O) alebo pretiahnutie súboru do okna načíta:
    - `.mmd` uložený týmto editorom (s presným rozložením),
    - bežný Mermaid `flowchart` / `graph` kód (rozloženie sa dopočíta; `subgraph`, `classDef`, `linkStyle` a pod. sa ignorujú).
- **Vložiť kód** alebo ⌘V na ploche vloží Mermaid kód zo schránky; funguje aj blok ```` ```{mermaid} ```` alebo celý Markdown text (použije sa prvý flowchart).
- **Stiahnuť SVG** uloží vykreslený náhľad ako obrázok.
- Rozpracovaný diagram si prehliadač pamätá aj po zatvorení.

## Vývoj

```
web/          aplikácia (index.html, app.js, style.css, vendor/mermaid.min.js, PWA súbory)
packaging/    spúšťač pre macOS (AppleScript), ikona, návod a skript na zostavenie DMG
VERSION       aktuálna verzia
```

Lokálne spustenie ako na webe:

```bash
python3 -m http.server 8790 --directory web
```

a otvoriť http://127.0.0.1:8790/.

Zostavenie DMG lokálne (výstup v `dist/`):

```bash
./packaging/build_dmg.command
```

### Nové vydanie

1. Pri zmene súborov v `web/` zvýš v `web/sw.js` číslo v `CACHE = 'mermaid-editor-vN'`, aby si prehliadače stiahli novú verziu.
2. Zvýš verziu v súbore `VERSION` a commitni.
3. Vytvor a pošli tag:

   ```bash
   git tag v1.0.1
   git push origin main --tags
   ```

Push do `main` nasadí web na GitHub Pages (workflow `pages.yml`).
Tag `v*` zostaví DMG na macOS runneri a priloží ho k novému vydaniu v Releases (workflow `release.yml`).

## Licencia

Kód editora: MIT, pozri [LICENSE](LICENSE).
Pribalená knižnica Mermaid: MIT, pozri [web/vendor/LICENSE-mermaid.txt](web/vendor/LICENSE-mermaid.txt).
