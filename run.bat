@echo off
REM ========================================================
REM One-Click Windows Launcher for Sign Language Recognition Web App
REM ========================================================
title Sign Language Recognition Web App
echo ========================================================
echo  Launching Sign Language Recognition Web Application...
echo  Environment: signenv (Python 3.10)
echo  Server: http://127.0.0.1:8000
echo ========================================================
echo.

conda run -n signenv python run.py

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] An error occurred while running the application.
    pause
)
