"""Exercise the actual loopback confirmation handler with no device, key or network."""
from io import BytesIO
from types import SimpleNamespace
from pathlib import Path
import hashlib
import re
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ota_web


class Socket:
    def __init__(self, request):
        self.data = BytesIO(request)
        self.response = BytesIO()

    def makefile(self, *args):
        return self.data

    def sendall(self, data):
        self.response.write(data)

    def settimeout(self, value):
        pass


class Update(unittest.TestCase):
    def setUp(self):
        image = bytearray(256)
        image[0], image[12], image[23], image[48] = 233, 13, 1, 56
        image[80:89] = b"veetr_c28"
        self.image = bytes(image) + hashlib.sha256(image).digest()
        self.status = dict(model="C28", version="7", trial=0, pairing=0, thread=1)
        self.writes = []
        args = SimpleNamespace(ip="192.168.1.2", config=None)
        self.handler = ota_web.handler(args, self.image, lambda *args: self.writes.append(args))
        self.handler.log_message = lambda *args: None

    def request(self, path="/check/192.168.1.2/7", token=None, origin="http://127.0.0.1:8765"):
        body = "" if token is None else "confirm=" + token
        method = "POST" if body else "GET"
        request = (f"{method} {path} HTTP/1.0\r\nHost: 127.0.0.1:8765\r\nOrigin: {origin}\r\n"
                   f"Content-Type: application/x-www-form-urlencoded\r\nContent-Length: {len(body)}\r\n\r\n{body}")
        sock = Socket(request.encode())
        with patch.object(ota_web, "read", return_value=self.status):
            self.handler(sock, ("127.0.0.1", 1), None)
        return sock.response.getvalue().decode()

    def test_confirm(self):
        token = re.search(r'value="([a-f0-9]{64})"', self.request())[1]
        self.assertIn("403", self.request("/install", token, "https://example.com"))
        self.assertIn("403", self.request("/install", "0"*64))
        self.assertFalse(self.writes)
        self.assertIn("303", self.request("/install", token))
        self.assertIn("403", self.request("/install", token))
        self.assertEqual(len(self.writes), 1)
        self.status.update(version="8", trial=1)
        self.assertIn("Refresh:", self.request("/result"))
        self.status["trial"] = 0
        self.assertIn("Instalace dokončena", self.request("/result"))

    def test_guard(self):
        with self.assertRaises(ValueError):
            ota_web.candidate(self.image[:-1])
        self.assertIn("404", self.request("/check/192.168.1.3/7"))
        self.assertIn("409", self.request("/check/192.168.1.2/6"))
        for changes in (dict(model="H2"), dict(trial=1), dict(pairing=1), dict(thread=0)):
            with patch.dict(self.status, changes):
                self.assertIn("409", self.request())
        token = re.search(r'value="([a-f0-9]{64})"', self.request())[1]
        self.status.update(version="8")
        self.assertIn("409", self.request("/install", token))
        self.assertNotIn("<form", self.request("/check/192.168.1.2/8"))
        self.assertFalse(self.writes)


if __name__ == "__main__":
    unittest.main()
