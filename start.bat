@echo off
cd /d "%~dp0"

:: Kill existing processes on port 5173
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: Start Vite server
start "Noteful Server" /min cmd /c "npx vite --port 5173"

:: Wait for server
timeout /t 3 /nobreak >nul

:: Launch Electron
set VITE_DEV_SERVER_URL=http://localhost:5173
start "Noteful Desktop" /wait "node_modules\electron\dist\electron.exe" "dist-electron\main.js"
