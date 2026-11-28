-- Mermaid Editor Web launcher.
-- The web app is bundled inside the .app in Contents/Resources/web,
-- so the app works from anywhere (Applications, the DMG, another Mac).
use framework "Foundation"
use scripting additions

set appPath to POSIX path of (path to me)
set indexPath to appPath & "Contents/Resources/web/index.html"

if (do shell script "test -f " & quoted form of indexPath & " && echo y || echo n") is "n" then
	set loc to user locale of (system info)
	if loc starts with "sk" or loc starts with "cs" then
		set msg to "V aplikácii chýba súbor:" & return & indexPath & return & return & "Stiahni a nainštaluj aplikáciu znova."
	else
		set msg to "A file is missing from the app:" & return & indexPath & return & return & "Please download and install the app again."
	end if
	display alert "Mermaid Editor Web" message msg as critical
	return
end if

set theURL to ((current application's NSURL's fileURLWithPath:indexPath)'s absoluteString()) as text

-- Chrome or Edge open the editor in a separate window without tabs (app mode)
-- and support saving through a "Save as" dialog. Otherwise the default browser is used.
set chromiumApps to {"Google Chrome", "Microsoft Edge"}
repeat with appName in chromiumApps
	set appName to appName as text
	set appFound to (do shell script "if test -d " & quoted form of ("/Applications/" & appName & ".app") & " || test -d " & quoted form of ((POSIX path of (path to home folder)) & "Applications/" & appName & ".app") & "; then echo y; else echo n; fi") is "y"
	if appFound then
		do shell script "open -na " & quoted form of appName & " --args --app=" & quoted form of theURL & " --window-size=1500,950"
		return
	end if
end repeat

open location theURL
