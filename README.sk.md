# Mermaid Editor Web

*[English version](README.md)*

Jednoduchý offline editor [Mermaid](https://mermaid.js.org) diagramov typu `flowchart` a myšlienkových máp (mindmap).
Diagram sa kreslí myšou (uzly, šípky, popisy, farby) **alebo píše ako Mermaid kód** – plátno, kód aj náhľad sú stále zosúladené.
Mindmapa sa píše rýchlo ako odsadený zoznam a dá sa previesť na flowchart.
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

## Kreslenie na plátne

- **Dvojklik na prázdnu plochu** vytvorí uzol; **ťahanie z bodky** pri uzle (alebo Shift + ťahanie uzla) vytvorí šípku – pustená do prázdna vytvorí nový spojený uzol.
- **Dvojklik na uzol alebo šípku** upraví jej text priamo na plátne; nové uzly sa otvoria na písanie hneď.
  **Enter** = hotovo, **Shift+Enter** = nový riadok, **Esc** = zrušiť; **Enter** na označenom prvku otvorí úpravu tiež.
- Tvar, farbu, typ šípky a smer nastavíš v paneli nástrojov; **Delete** zmaže výber, **⌘Z / ⇧⌘Z** späť / znova.
- **Zoom:** ⌘/Ctrl + koliesko myši alebo roztiahnutie prstami na touchpade približuje okolo kurzora; ďalej ⌘+ / ⌘− / ⌘0 alebo tlačidlá v pravom dolnom rohu plátna (**Celý** zobrazí celý diagram). Každá záložka má vlastný zoom.
- Predel medzi plátnom a pravým panelom aj predel medzi kódom a náhľadom sa dajú posúvať ťahaním; dvojklik ich vráti na pôvodné miesto.
- Náhľad má vlastný zoom (−, + a **Na šírku** = prispôsobiť šírke panela / 100 %), aj cez ⌘ + koliesko alebo prsty nad náhľadom.
- V hlavičke je zobrazená verzia programu.

## Skupiny (subgraph)

- **Skupina** (⌘G) vloží označené uzly do nového rámčeka (`subgraph … end`) a otvorí jeho nadpis na písanie; bez výberu pridá prázdny rámček.
  Rámčeky sa dajú vnárať: rámček z uzlov, ktoré sú v inom rámčeku, zostane v ňom.
- Rámček sa prispôsobuje obsahu. **Uzol pretiahnutý do rámčeka** sa doň pridá, **vytiahnutý von** sa z neho odoberie; **ťahanie za nadpis** (alebo okraj) presunie rámček aj s obsahom.
- **Dvojklik na nadpis** premenuje rámček; **Delete** zmaže rámček aj s obsahom, **Zrušiť skupinu** (⇧⌘G) odstráni iba rámček.
- Pri načítaní kódu sa zachová `subgraph id["nadpis"]`, vnorené subgraphy, `direction` vnútri subgraphu, spojenia na subgraph (`A --> S1`) a neviditeľné spojenia `~~~`.
- Riadky `classDef` / `class` / `style` (aj `A:::meno`) sa na plátne zobrazia s rovnakou výplňou, okrajom a čiarkovaním ako v Mermaide.
- Diagram otvorený bez uloženého rozloženia editora sa usporiada tak, ako ho rozloží Mermaid; tlačidlo **Rozložiť** to kedykoľvek zopakuje.

## Záložky, označovanie a kopírovanie

- Naraz môže byť otvorených viac diagramov, každý vo vlastnej záložke (**+** alebo **New** otvorí novú).
  Každá záložka má vlastnú históriu Späť/Znova a vlastný súbor; bodka pri názve znamená neuložené zmeny.
- **Ťahanie po prázdnej ploche** nakreslí výberový obdĺžnik; **⌘/Ctrl + klik** pridá alebo odoberie prvok; **⌘A** označí všetko.
  Označené uzly sa presúvajú spolu; tvar, farba, typ spojenia aj **Delete** platia pre celý výber.
- **⌘C / ⌘X / ⌘V** kopíruje, vystrihne a vloží označené uzly aj so spojeniami, aj medzi záložkami a oknami editora.
  Do schránky ide bežný Mermaid kód (dá sa vložiť napr. do `.qmd` súboru) a komentár s presnými údajmi pre editor.

## Úprava kódu ako textu

- Panel **Mermaid kód** sa dá upravovať: zmeny sa krátko po dopísaní prejavia na plátne aj v náhľade.
  Medzi kódom a plátnom sa dá ľubovoľne prepínať.
- Tvoj text (formátovanie, poradie, `%%` komentáre) ostáva, kým diagram nezmeníš graficky; grafická zmena kód vygeneruje nanovo.
- Existujúce uzly si ponechajú pozíciu na plátne; nové sa umiestnia vedľa uzla, s ktorým sú spojené.
- Prenesie sa len kód, ktorý prijme Mermaid – inak sa pod kódom ukáže chyba a plátno ostane v poslednom platnom stave.
- Riadky `classDef`, `class`, `click`, `linkStyle` a `style` s inými farbami sa zachovajú; bloky `subgraph … end` sa na plátne zobrazia ako rámčeky.
- **Enter** zachová odsadenie, **Tab / ⇧Tab** odsadí alebo vráti aktuálne riadky, **Esc** opustí panel; ⌘Z po opustení panelu vráti celú úpravu textu.

## Myšlienkové mapy (mindmap)

- **New mindmap** otvorí Mermaid `mindmap` v novej záložke: jedna myšlienka na riadok, **odsadenie = hierarchia** (Enter ho zachová, Tab / ⇧Tab ho zmení).
  Tvary uzlov: `((kruh))`, `[štvorec]`, `(zaoblený)`, `{{šesťuholník}}`, `))bang((`, `)oblak(`.
- Plátno zobrazuje strom (každá hlavná vetva má svoju farbu); mindmapa sa upravuje v paneli s kódom.
- **Previesť na flowchart** vytvorí v novej záložke flowchart s rovnakou štruktúrou, tvarmi a farbami, ktorý sa dá ďalej upravovať graficky.
- Záložka, ktorej kód začína riadkom `mindmap`, sa prepne na mindmapu; súbory a vložený text s mindmapou sa otvoria ako mindmapa.

## Ukladanie a otváranie

- **Uložiť** (⌘S) zapíše súbor `.mmd`: na začiatku Mermaid kód (tvoj vlastný text, ak si ho písal), na konci komentár `%% mermaid-editor-layout: …` s rozložením pre editor.
  Mermaid aj Quarto (`%%| file: diagram.mmd`) komentár ignorujú. Mindmapy sa ukladajú ako čistý text.
    - Chrome / Edge: otvorí sa okno *Uložiť ako*, ďalšie *Uložiť* prepisuje ten istý súbor.
    - Safari / Firefox: súbor sa stiahne do priečinka *Stiahnuté*.
- **Otvoriť…** (⌘O) alebo pretiahnutie súborov do okna ich otvorí v nových záložkách (alebo v aktuálnej, ak je prázdna):
    - `.mmd` uložený týmto editorom – o obsahu rozhoduje text, o pozíciách uložené rozloženie (súbory upravené v inom editore sa teda otvoria správne),
    - bežný Mermaid `flowchart` / `graph` kód (rozloženie sa dopočíta) alebo `mindmap`.
- **Vložiť kód** alebo ⌘V na ploche otvorí Mermaid kód zo schránky ako diagram v novej záložke; funguje aj blok ```` ```{mermaid} ```` alebo celý Markdown text (použije sa prvý diagram).
- **Stiahnuť SVG** uloží vykreslený náhľad ako obrázok.
- Prehliadač si pamätá všetky otvorené záložky (aj s napísaným textom) aj po zatvorení.

## Vývoj

Postup pre vývoj a vydávanie nových verzií je v [anglickom README](README.md#development).

## Licencia

Kód editora: MIT, pozri [LICENSE](LICENSE).
Pribalená knižnica Mermaid: MIT, pozri [web/vendor/LICENSE-mermaid.txt](web/vendor/LICENSE-mermaid.txt).
