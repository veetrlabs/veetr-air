"""Read and control Veetr Air over HTTPS using an identity provisioned over USB."""
import hashlib
import hmac
import http.client
import ipaddress
import json
from pathlib import Path
import re
import ssl
import sys


def connect(ip, config, timeout=10, port=443):
    address = ipaddress.IPv4Address(ip)
    if not address.is_private:
        raise ValueError("Use a LAN address")
    credentials = json.loads(Path(config).read_text(encoding="utf-8"))
    for field in ("token", "fingerprint"):
        if not re.fullmatch("[0-9a-f]{64}", credentials[field]):
            raise ValueError("Invalid Veetr Air credentials")

    # Trust the exact USB-provisioned certificate instead of public CAs/DNS.
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    conn = http.client.HTTPSConnection(str(address), port, timeout=timeout, context=ctx)
    conn.auto_open = False  # Never send on a fresh, unchecked connection.
    try:
        conn.connect()
        cert = conn.sock.getpeercert(binary_form=True)
        if not cert or not hmac.compare_digest(
            hashlib.sha256(cert).hexdigest(), credentials["fingerprint"]
        ):
            raise ssl.SSLError("Wrong controller certificate")
        return conn, {"Authorization": "Bearer " + credentials["token"]}
    except Exception:
        conn.close()
        raise


def read(ip, config, path="/v1/state", port=443):
    conn, headers = connect(ip, config, port=port)
    try:
        conn.request("GET", path, headers=headers)
        response = conn.getresponse()
        if response.status != 200:
            raise OSError("Veetr Air HTTP status %d" % response.status)
        return json.loads(response.read(65536))
    finally:
        conn.close()


def fan(ip, config, level, port=443):
    if level not in ("auto", "1", "2", "3"):
        raise ValueError("Invalid fan request")
    conn, headers = connect(ip, config, port=port)
    try:
        conn.request("POST", "/v1/fan", body="0" if level == "auto" else level, headers=headers)
        response = conn.getresponse()
        if response.status != 202:
            raise OSError("Veetr Air HTTP status %d" % response.status)
    finally:
        conn.close()


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit("Usage: python3 air_client.py IP_ADDRESS CONFIG_FILE [auto|1|2|3]")
    try:
        if len(sys.argv) == 4:
            fan(*sys.argv[1:])
        else:
            print(json.dumps(read(sys.argv[1], sys.argv[2])["values"], allow_nan=False))
    except OSError as error:
        sys.exit(str(error))
    except (ValueError, TypeError, KeyError, http.client.HTTPException):
        sys.exit("Check controller address, certificate and API key")
