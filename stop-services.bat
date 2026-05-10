@echo off
echo ========================================
echo Stopping Interview Copilot Services
echo ========================================

echo.
echo Killing all Node.js processes...
taskkill /F /IM node.exe 2>nul

echo.
echo ========================================
echo All services stopped!
echo ========================================
echo.
pause
