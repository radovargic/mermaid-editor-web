Mermaid Editor Web – installing on macOS
=========================================
(Slovenský návod: PRECITAJ_MA.txt)

1. Drag "Mermaid Editor Web" into the "Applications" folder.
2. Open it from Applications, Launchpad or Spotlight.

On first launch macOS warns that it cannot verify the app
(it is not signed with a paid Apple Developer certificate).
What to do:

  a. Click "Done" (not "Move to Trash").
  b. Open System Settings → Privacy & Security.
  c. At the very bottom, next to "Mermaid Editor Web was blocked…", click "Open Anyway"
     and confirm with your password or Touch ID.

You only need to do this once; after that it opens normally.

Alternatively, in Terminal (after copying it to Applications):

  xattr -dr com.apple.quarantine "/Applications/Mermaid Editor Web.app"

How it works
------------
The app is an offline web editor for Mermaid diagrams (HTML + JS, mermaid.js is bundled).
It opens in its own Google Chrome or Microsoft Edge window;
if neither is installed, it opens in the default browser (e.g. Safari).
Diagrams are never sent anywhere.
The interface is in English; Slovak can be selected in the top-right corner.

Saving: in Chrome/Edge a "Save as" dialog opens (.mmd file),
in Safari the file is downloaded to the Downloads folder.
A .mmd file can be used directly in Quarto:  %%| file: diagram.mmd

Uninstall: move "Mermaid Editor Web" from Applications to the Trash.

Source code and new versions: https://github.com/radovargic/mermaid-editor-web
