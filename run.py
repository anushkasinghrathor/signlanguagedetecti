"""
Cross-Platform Application Runner
---------------------------------
Launches the FastAPI Uvicorn web server and automatically opens the browser.
Usage:
    conda run -n signenv python run.py
"""

import sys
import threading
import time
import webbrowser
from pathlib import Path

import uvicorn

HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}"


def open_browser_delayed(delay_seconds: float = 1.2) -> None:
    """Waits for the server socket to bind, then opens the default web browser."""
    time.sleep(delay_seconds)
    print(f"\n[+] Opening browser at: {URL}\n")
    try:
        webbrowser.open(URL)
    except Exception as e:
        print(f"[-] Could not automatically launch browser: {e}")
        print(f"[-] Please navigate manually to: {URL}")


def main() -> None:
    # Ensure current directory is in Python path
    root_dir = Path(__file__).resolve().parent
    if str(root_dir) not in sys.path:
        sys.path.insert(0, str(root_dir))

    print("=" * 65)
    print(" SIGN LANGUAGE RECOGNITION — REAL-TIME WEB APPLICATION")
    print("=" * 65)
    print(f" Server URL: {URL}")
    print(" Press CTRL+C to stop the application gracefully.")
    print("=" * 65 + "\n")

    # Launch browser in a background thread once uvicorn starts
    browser_thread = threading.Thread(target=open_browser_delayed, daemon=True)
    browser_thread.start()

    # Start Uvicorn ASGI server
    try:
        uvicorn.run(
            "src.web.app:app",
            host=HOST,
            port=PORT,
            log_level="info",
            access_log=True,
            reload=False,
        )
    except KeyboardInterrupt:
        print("\n[+] Application stopped by user.")


if __name__ == "__main__":
    main()
