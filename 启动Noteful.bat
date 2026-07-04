@echo off
cd /d "C:\Users\Lenovo\noteful-desktop"

echo ==========================================
echo   Noteful Desktop - Starting...
echo ==========================================

:: Kill existing process on port 5173
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: Start Vite server
start "Noteful-Server" /min cmd /c "npx vite --config vite.config.browser.ts --port 5173"

:: Wait for server to be ready
echo Waiting for server...
:wait
timeout /t 2 /nobreak >nul
curl -s http://localhost:5173 >nul 2>&1
if errorlevel 1 goto wait

:: Launch Electron
set VITE_DEV_SERVER_URL=http://localhost:5173
echo Launching Noteful Desktop...
start "" "node_modules\electron\dist\electron.exe" "dist-electron\main.js"

echo Done! Noteful window should appear.
