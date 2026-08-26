@echo off
chcp 65001 >nul
title PflanzMich

echo.
echo   PflanzMich wird gestartet ...
echo.

cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel%==0 (
    echo   Server laeuft auf http://localhost:8123
    echo   Dieses Fenster offen lassen. Zum Beenden: Strg + C
    echo.
    start "" "http://localhost:8123/index.html"
    python -m http.server 8123
    goto ende
)

where node >nul 2>nul
if %errorlevel%==0 (
    echo   Server laeuft auf http://localhost:8123
    echo   Dieses Fenster offen lassen. Zum Beenden: Strg + C
    echo.
    start "" "http://localhost:8123/index.html"
    npx --yes http-server -p 8123 -c-1
    goto ende
)

echo   Weder Python noch Node.js gefunden.
echo.
echo   Kein Problem: Du kannst index.html auch einfach doppelklicken.
echo   Die Seite laedt dann die Daten aus data/pflanzen-fallback.js.
echo.
start "" "index.html"
pause

:ende
