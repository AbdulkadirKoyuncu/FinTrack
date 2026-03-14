@echo off
taskkill /F /IM python.exe /T >nul 2>&1
taskkill /F /IM pythonw.exe /T >nul 2>&1

cd /d "%~dp0"

cd backend
start /b pythonw main.py > server.log 2>&1

timeout /t 3 /nobreak >nul
start http://127.0.0.1:8000
exit