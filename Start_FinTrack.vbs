Set WshShell = CreateObject("WScript.Shell")
WshShell.Run chr(34) & "Run_Hidden.bat" & chr(34), 0
Set WshShell = Nothing