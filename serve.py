#!/usr/bin/env python3
"""
Simple local HTTP server to serve the Material Classifier app.
Run: python serve.py
Then open: http://localhost:8080
"""
import http.server, socketserver, webbrowser, os, threading

PORT = 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))

Handler = http.server.SimpleHTTPRequestHandler
Handler.extensions_map.update({".js": "application/javascript"})

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    url = f"http://localhost:{PORT}"
    print(f"Serving at {url}")
    print(f"Press Ctrl+C to stop.\n")
    threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    httpd.serve_forever()
