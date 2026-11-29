#!/usr/bin/env bash
# ========================================================
# Linux / macOS Launcher for Sign Language Recognition Web App
# ========================================================
set -e
echo "========================================================"
echo " Launching Sign Language Recognition Web Application..."
echo " Environment: signenv (Python 3.10)"
echo " Server: http://127.0.0.1:8000"
echo "========================================================"
echo ""

conda run -n signenv python run.py
