-- Spúšťač Mermaid Editor Web.
-- Webová aplikácia je pribalená vnútri .app v Contents/Resources/web,
-- takže aplikácia funguje kdekoľvek (Programy, DMG, iný Mac).
use framework "Foundation"
use scripting additions

set appPath to POSIX path of (path to me)
set indexPath to appPath & "Contents/Resources/web/index.html"

if (do shell script "test -f " & quoted form of indexPath & " && echo y || echo n") is "n" then
	display alert "Mermaid Editor Web" message "V aplikácii chýba súbor:" & return & indexPath & return & return & "Stiahni a nainštaluj aplikáciu znova." as critical
	return
end if

set theURL to ((current application's NSURL's fileURLWithPath:indexPath)'s absoluteString()) as text

-- Chrome alebo Edge otvoria editor v samostatnom okne bez panelov (režim aplikácie)
-- a podporujú ukladanie cez okno „Uložiť ako“. Inak sa použije predvolený prehliadač.
set chromiumApps to {"Google Chrome", "Microsoft Edge"}
repeat with appName in chromiumApps
	set appName to appName as text
	set appFound to (do shell script "test -d " & quoted form of ("/Applications/" & appName & ".app") & " && echo y || test -d " & quoted form of ((POSIX path of (path to home folder)) & "Applications/" & appName & ".app") & " && echo y || echo n") is "y"
	if appFound then
		do shell script "open -na " & quoted form of appName & " --args --app=" & quoted form of theURL & " --window-size=1500,950"
		return
	end if
end repeat

open location theURL
