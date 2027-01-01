"""Loopback confirmation UI. The operator fixes the image and target at launch."""
import hashlib
import http.client
from http.server import BaseHTTPRequestHandler, HTTPServer
import re
import secrets
import subprocess
import time
from air_client import read

HOST = "127.0.0.1"
PORT = 8765
AUTHORITY = f"{HOST}:{PORT}"
ERRORS = (OSError, ValueError, TypeError, KeyError, http.client.HTTPException, subprocess.SubprocessError)


def version(value):
    if not re.fullmatch(r"[1-9][0-9]{0,8}", str(value)):
        raise ValueError("Invalid version")
    return int(value)


def candidate(image):
    if not (144 <= len(image) <= 0x1e0000 and image[0] == 0xe9 and
            image[12:14] == b"\x0d\x00" and image[23] == 1 and
            image[80:112].rstrip(b"\0") == b"veetr_c28" and
            hashlib.sha256(image[:-32]).digest() == image[-32:]):
        raise ValueError("Invalid Veetr Air C28 image")
    return version(image[48:80].rstrip(b"\0").decode("ascii"))


def handler(args, image, upload):
    target = candidate(image)
    token = None
    deadline = None
    old = None

    def current():
        status = read(args.ip, args.config, "/status")
        if status["model"] != "C28" or version(status["version"]) < 6:
            raise ValueError("Incompatible controller")
        return status

    def ready():
        status = current()
        if status["trial"] or status["pairing"] or not status["thread"]:
            raise ValueError("Not ready")
        return status

    class Updater(BaseHTTPRequestHandler):
        timeout = 5

        def page(self, text, code=200, refresh=False):
            body = ('<!doctype html><html lang="cs"><meta charset="utf-8">'
                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                    '<title>Veetr Air · Firmware</title><h1>Veetr Air · Firmware</h1>'
                    f'<p>{args.ip} · C28</p>{text}</html>').encode()
            self.send_response(code)
            self.send_header("Content-Type", "text/html;charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "same-origin")
            self.send_header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'")
            if refresh:
                self.send_header("Refresh", "5;url=/result")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            nonlocal token, old
            if self.headers.get("Host") != AUTHORITY:
                return self.send_error(403)
            if deadline is not None:
                try:
                    status = current()
                    actual = version(status["version"])
                    if actual == target and status["trial"] == 0:
                        return self.page(f"Instalace dokončena. Centrála potvrdila verzi {target}.")
                    if actual == old and time.monotonic() > deadline:
                        return self.page(f"Centrála stále hlásí původní verzi {old}.")
                except ERRORS:
                    pass
                if time.monotonic() > deadline:
                    return self.page("Výsledek nelze ověřit. Zkontrolujte verzi a stav centrály.")
                return self.page(f"Čekám na restart a potvrzení verze {target}. Neodpojujte napájení.", refresh=True)
            prefix = f"/check/{args.ip}/"
            if not self.path.startswith(prefix):
                return self.send_error(404)
            try:
                status = ready()
                installed = version(status["version"])
                if installed != version(self.path[len(prefix):]):
                    raise ValueError()
            except ERRORS:
                return self.page("Nelze ověřit centrálu, její verzi nebo připravenost.", 409)
            if installed >= target:
                return self.page(f"V centrále je verze {installed}. Vybraný soubor (v{target}) není novější.")
            old = installed
            token = secrets.token_hex(32)
            return self.page(f'<p>Aktuální verze {old} → nová verze {target}</p>'
                             '<p>Centrála se restartuje. Neodpojujte napájení. Ověření trvá až pět minut.</p>'
                             '<form method="post" action="/install">'
                             f'<input type="hidden" name="confirm" value="{token}">'
                             '<button>Potvrdit instalaci a restart</button></form>')

        def do_POST(self):
            nonlocal token, deadline
            if (self.path != "/install" or token is None or deadline is not None or
                    self.headers.get("Host") != AUTHORITY or
                    self.headers.get("Origin") != "http://" + AUTHORITY or
                    self.headers.get("Content-Type") != "application/x-www-form-urlencoded" or
                    self.headers.get("Content-Length") != "72" or
                    not secrets.compare_digest(self.rfile.read(72), b"confirm=" + token.encode())):
                return self.send_error(403)
            token = None
            try:
                status = ready()
                if version(status["version"]) != old or old >= target:
                    raise ValueError()
                upload(args, image, status)
            except ERRORS:
                return self.page("Instalace nebyla potvrzena. Zkontrolujte připojení, klíč a aktuální verzi.", 409)
            deadline = time.monotonic() + 300
            self.send_response(303)
            self.send_header("Location", "/result")
            self.end_headers()

    return Updater


def serve(args, image, upload):
    with HTTPServer((HOST, PORT), handler(args, image, upload)) as server:
        print("Open the updater from the Veetr Air card on this computer. Stop with Ctrl+C.")
        server.serve_forever()
