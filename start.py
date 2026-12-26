#!/usr/bin/env python3
"""Starts SIX trader exam and opens it in the browser.

Put the sample exam into the "test" folder and the training module (PDF) into the "pdfs" folder first.
Needs only Python 3.7 or newer. The app is served on this computer only. Nothing is uploaded.
"""
import argparse
import json
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
NAME = "six-trader-exam-practice"
# Your own files: folder -> the kinds of file the app may read from it.
FOLDERS = {
    "test": {".txt": "text/plain; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"},
    "pdfs": {".pdf": "application/pdf"},
}


def files_in(folder):
    """The files the app may read. "stamp" changes whenever the file changes."""
    path = ROOT / folder
    if not path.is_dir():
        return []
    found = sorted(p for p in path.iterdir() if p.is_file() and p.suffix.lower() in FOLDERS[folder] and not p.name.startswith("."))
    return [{"name": p.name, "stamp": f"{p.stat().st_size}-{p.stat().st_mtime_ns}"} for p in found]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "app"), **kwargs)

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        folder, _, name = path.lstrip("/").partition("/")
        if path == "/sources.json":
            self.reply(json.dumps({"app": NAME, **{f: files_in(f) for f in FOLDERS}}).encode(), "application/json")
        elif folder in FOLDERS:
            if name in [f["name"] for f in files_in(folder)]:
                self.reply((ROOT / folder / name).read_bytes(), FOLDERS[folder][Path(name).suffix.lower()])
            else:
                self.send_error(404)
        else:
            super().do_GET()

    def reply(self, body, kind):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def already_running(url):
    try:
        with urlopen(url + "sources.json", timeout=2) as reply:
            return json.load(reply).get("app") == NAME
    except (OSError, ValueError, AttributeError):
        return False


def main():
    parser = argparse.ArgumentParser(description="Start SIX trader exam.")
    parser.add_argument("--port", type=int, default=8147, help="port to use (default: 8147). Progress is saved per port.")
    parser.add_argument("--no-browser", action="store_true", help="do not open the browser")
    args = parser.parse_args()
    url = f"http://127.0.0.1:{args.port}/"

    if already_running(url):
        print(f"Already running at {url}")
        if not args.no_browser:
            webbrowser.open(url)
        return
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError as error:
        sys.exit(f"Port {args.port} cannot be used ({error.strerror}). Try another one: python3 start.py --port {args.port + 1}")

    print(f"SIX trader exam is running at {url}")
    for folder, what in (("test", "Sample exam"), ("pdfs", "Training module")):
        names = [f["name"] for f in files_in(folder)]
        print(f"{what}: " + (", ".join(names) if names else f'nothing in the "{folder}" folder yet'))
    print("Press Ctrl+C to stop.", flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
