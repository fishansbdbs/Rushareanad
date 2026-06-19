@echo off
setlocal
cd /d "%~dp0"
echo Installing Rune Rush Arena dependencies...
call npm run install:all
if errorlevel 1 goto fail
echo.
echo Starting Render-style Socket.IO server and Vite client...
start "Rune Rush Arena Server" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 2 >nul
start "Rune Rush Arena Client" cmd /k "cd /d %~dp0client && npm run dev -- --host 127.0.0.1"
echo.
echo Open http://127.0.0.1:5173 in your browser.
echo Local Rush works even if the server is stopped.
goto end
:fail
echo Dependency install failed. Check the error above.
:end
endlocal
