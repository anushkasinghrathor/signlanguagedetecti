@echo off
REM ========================================================
REM Interactive Static Gesture Dataset Collector
REM ========================================================
title Static Gesture Dataset Collector
echo ========================================================
echo  Launching Static Gesture Dataset Collector...
echo  Environment: signenv (Python 3.10)
echo  Dataset target: data/static/static_dataset.csv
echo.
echo  REMINDER: If your web app browser tab is open and using
echo  the webcam, click "Stop Camera" in the browser first!
echo ========================================================
echo.

conda run -n signenv python -m src.data.collector --mode static

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Dataset collector encountered an error.
    pause
) else (
    echo.
    echo [SUCCESS] Static gesture collection finished cleanly.
    pause
)
