#!/usr/bin/env python3
import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

LOG_FILE = os.path.join(os.path.dirname(__file__), "numeros_sorteados.txt")


class BingoHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length).decode("utf-8") if length else ""

        if self.path == "/log-number":
            try:
                data = json.loads(body)
                num = data.get("num", "")
                letter = data.get("letter", "")
                with open(LOG_FILE, "a", encoding="utf-8") as f:
                    f.write(f"{letter}-{num}\n")
                self._ok()
            except Exception:
                self._err()

        elif self.path == "/reset-log":
            try:
                open(LOG_FILE, "w", encoding="utf-8").close()
                self._ok()
            except Exception:
                self._err()

        else:
            self.send_response(404)
            self.end_headers()

    def _ok(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()

    def _err(self):
        self.send_response(500)
        self.end_headers()

    def log_message(self, format, *args):
        pass  # silencia logs de requisição no terminal


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5501"))
    server = HTTPServer(("localhost", port), BingoHandler)
    print(f"Bingo rodando em http://localhost:{port}")
    server.serve_forever()
