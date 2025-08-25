@echo off
echo Starting SafeTrace Test Services...
echo.

echo Starting ML API...
start "ML API" cmd /k "python ml-api.py"

echo Waiting 3 seconds...
timeout /t 3 /nobreak > nul

echo Starting Simple Server...
start "Simple Server" cmd /k "node index-simple.js"

echo.
echo Services started!
echo Frontend: http://localhost:5174
echo Backend: http://localhost:5000
echo ML API: http://localhost:5001
echo.
pause
