@echo off
title AI Support Agent [Port 8007]
color 0B
cd /d "%~dp0"
set "PORT=8007"
set "PATH=%~dp0..\PortableTools;E:\PortableTools;D:\PortableTools;F:\PortableTools;%PATH%"
start "" cmd /c "ping 127.0.0.1 -n 4 >nul && start "" http://127.0.0.1:8007"
node.exe serve.js
pause