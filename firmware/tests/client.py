"""Exercise the actual TLS client with a temporary local HTTPS endpoint."""
import hashlib
import http.server
import json
from pathlib import Path
import ssl
import subprocess
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import air_client


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        self.server.requests.append((self.path, self.rfile.read(int(self.headers["Content-Length"]))))
        self.send_response(202 if self.headers.get("Authorization") == "Bearer " + "b"*64 else 401)
        self.end_headers()

    def do_GET(self):
        self.server.requests.append(self.path)
        if self.headers.get("Authorization") != "Bearer " + "b" * 64:
            self.send_error(401)
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'{"values":{"fan_level":2}}')


class ClientTest(unittest.TestCase):
    def test_pinned_requests(self):
        with tempfile.TemporaryDirectory() as d:
            cert, key, config = (Path(d) / p for p in ("cert", "key", "config"))
            subprocess.run(["openssl", "req", "-x509", "-nodes", "-newkey", "ec",
                            "-pkeyopt", "ec_paramgen_curve:prime256v1", "-days", "1",
                            "-subj", "/CN=veetr-air.local", "-out", cert, "-keyout", key],
                           check=True, capture_output=True)
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.maximum_version = ssl.TLSVersion.TLSv1_2
            ctx.load_cert_chain(cert, key)
            pin = hashlib.sha256(ssl.PEM_cert_to_DER_cert(cert.read_text())).hexdigest()
            with http.server.HTTPServer(("127.0.0.1", 0), Handler) as server:
                server.socket = ctx.wrap_socket(server.socket, server_side=True)
                server.requests = []
                thread = threading.Thread(target=server.serve_forever)
                thread.start()

                def fetch(fingerprint, token):
                    config.write_text(json.dumps(dict(fingerprint=fingerprint, token=token)))
                    return air_client.read("127.0.0.1", config, port=server.server_port)

                try:
                    with self.assertRaises(ssl.SSLError):
                        fetch("a"*64, "b"*64)
                    with self.assertRaises(ValueError):
                        fetch(pin, "short")
                    self.assertEqual(fetch(pin, "b"*64)["values"]["fan_level"], 2)
                    with self.assertRaisesRegex(OSError, "401"):
                        fetch(pin, "c"*64)
                    self.assertEqual(server.requests, ["/v1/state"]*2)
                    with self.assertRaisesRegex(OSError, "401"):
                        air_client.fan("127.0.0.1", config, "2", port=server.server_port)
                    fetch(pin, "b"*64)
                    for level in ("1", "2", "3", "auto"):
                        air_client.fan("127.0.0.1", config, level, port=server.server_port)
                    self.assertEqual(server.requests[-4:], [("/v1/fan", bytes([n])) for n in b"1230"])
                    with self.assertRaises(ValueError):
                        air_client.fan("127.0.0.1", config, "4", port=server.server_port)
                finally:
                    server.shutdown()
                    thread.join()


if __name__ == "__main__":
    unittest.main()
