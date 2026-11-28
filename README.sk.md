# Mermaid Editor Web

*[English version](README.md)*

Jednoduchý offline editor [Mermaid](https://mermaid.js.org) diagramov typu `flowchart`.
Diagram sa kreslí myšou (uzly, šípky, popisy, farby) a vedľa sa priebežne generuje Mermaid kód a náhľad.
Výsledný súbor `.mmd` sa dá priamo použiť v Quarte, Markdowne alebo na GitHube.

Celá aplikácia je statické HTML + JavaScript, nepotrebuje server ani Python.
`mermaid.js` je pribalený, takže editor funguje aj bez internetu a diagramy sa nikam neodosielajú.
Rozhranie je predvolene po anglicky; slovenčinu si zvolíš vpravo hore (voľba sa zapamätá).

## Použitie

### A. Priamo v prehliadači (odporúčané)

Otvor **https://radovargic.github.io/mermaid-editor-web/** (najlepšie v Chrome alebo Edge).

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

## Záložky, označovanie a kopírovanie

- Naraz môže byť otvorených viac diagramov, každý vo vlastnej záložke (**+** alebo **New** otvorí novú).
  Každá záložka má vlastnú históriu Späť/Znova a vlastný súbor; bodka pri názve znamená neuložené zmeny.
- **Ťahanie po prázdnej ploche** nakreslí výberový obdĺžnik; **⌘/Ctrl + klik** pridá alebo odoberie prvok; **⌘A** označí všetko.
  Označené uzly sa presúvajú spolu; tvar, farba, typ spojenia aj **Delete** platia pre celý výber.
- **⌘C / ⌘X / ⌘V** kopíruje, vystrihne a vloží označené uzly aj so spojeniami, aj medzi záložkami a oknami editora.
  Do schránky ide bežný Mermaid kód (dá sa vložiť napr. do `.qmd` súboru) a komentár s presnými údajmi pre editor.

## Ukladanie a otváranie

- **Uložiť** (⌘S) zapíše súbor `.mmd`: na začiatku je čistý Mermaid kód, na konci komentár `%% mermaid-editor-layout: …` s rozložením pre editor.
  Mermaid aj Quarto (`%%| file: diagram.mmd`) komentár ignorujú.
    - Chrome / Edge: otvorí sa okno *Uložiť ako*, ďalšie *Uložiť* prepisuje ten istý súbor.
    - Safari / Firefox: súbor sa stiahne do priečinka *Stiahnuté*.
- **Otvoriť…** (⌘O) alebo pretiahnutie súborov do okna ich otvorí v nových záložkách (alebo v aktuálnej, ak je prázdna):
    - `.mmd` uložený týmto editorom (s presným rozložením),
    - bežný Mermaid `flowchart` / `graph` kód (rozloženie sa dopočíta; `subgraph`, `classDef`, `linkStyle` a pod. sa ignorujú).
- **Vložiť kód** alebo ⌘V na ploche otvorí Mermaid kód zo schránky ako diagram v novej záložke; funguje aj blok ```` ```{mermaid} ```` alebo celý Markdown text (použije sa prvý flowchart).
- **Stiahnuť SVG** uloží vykreslený náhľad ako obrázok.
- Prehliadač si pamätá všetky otvorené záložky aj po zatvorení.

## Vývoj

Postup pre vývoj a vydávanie nových verzií je v [anglickom README](README.md#development).

## Licencia

Kód editora: MIT, pozri [LICENSE](LICENSE).
Pribalená knižnica Mermaid: MIT, pozri [web/vendor/LICENSE-mermaid.txt](web/vendor/LICENSE-mermaid.txt).
