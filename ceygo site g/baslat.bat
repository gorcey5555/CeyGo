@echo off
title CeyGo Yerel Sunucu
cd /d "%~dp0"
echo CeyGo baslatiliyor: http://localhost:8000
start "" "http://localhost:8000"
python -m http.server 8000
pause
