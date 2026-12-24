import argparse
import json
import os
import socket
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def main():
    parser = argparse.ArgumentParser(description="Uji layanan lokal dari Python.")
    parser.add_argument("domain", nargs="?", help="Alamat situs yang akan diuji")
    parser.add_argument("--url", default="http://localhost:8742", help="Alamat layanan")
    parser.add_argument("--mode", choices=("iuam", "turnstile"), default="iuam")
    parser.add_argument("--site-key", help="Site key untuk mode turnstile")
    parser.add_argument("--proxy-host", help="Host proxy HTTP")
    parser.add_argument("--proxy-port", type=int, help="Port proxy HTTP")
    parser.add_argument("--timeout", type=float, default=90, help="Batas waktu dalam detik")
    parser.add_argument("--check", action="store_true", help="Periksa koneksi saja")
    args = parser.parse_args()

    if args.timeout <= 0:
        parser.error("Batas waktu harus lebih dari 0.")
    if not args.check and not args.domain:
        parser.error("Masukkan alamat situs atau gunakan --check.")
    if not args.check and args.mode == "turnstile" and not args.site_key:
        parser.error("Tambahkan --site-key untuk mode turnstile.")
    if bool(args.proxy_host) != (args.proxy_port is not None):
        parser.error("Isi --proxy-host dan --proxy-port secara lengkap.")
    if args.proxy_port is not None and not 1 <= args.proxy_port <= 65535:
        parser.error("Port proxy harus antara 1 dan 65535.")

    payload = {} if args.check else {"mode": args.mode, "domain": args.domain}
    if not args.check:
        if args.site_key:
            payload["siteKey"] = args.site_key
        if os.environ.get("CF_AUTH_TOKEN"):
            payload["authToken"] = os.environ["CF_AUTH_TOKEN"]
        if args.proxy_host:
            payload["proxy"] = {"host": args.proxy_host, "port": args.proxy_port}
            username = os.environ.get("CF_PROXY_USERNAME")
            password = os.environ.get("CF_PROXY_PASSWORD")
            if username is not None or password is not None:
                if username is None or password is None:
                    parser.error("Isi CF_PROXY_USERNAME dan CF_PROXY_PASSWORD secara lengkap.")
                payload["proxy"].update(username=username, password=password)

    request = Request(
        args.url.rstrip("/") + "/cloudflare",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "cf-bypass-test/1.0",
        },
        method="POST",
    )
    started = time.monotonic()
    try:
        try:
            response = urlopen(request, timeout=args.timeout)
        except HTTPError as error:
            response = error
        with response:
            status = response.code
            result = json.load(response)
    except (TimeoutError, socket.timeout):
        print("Waktu tunggu habis. Coba lagi atau tambah --timeout.", file=sys.stderr)
        return 1
    except (URLError, OSError, ValueError) as error:
        print(f"Pengujian gagal: {error}", file=sys.stderr)
        return 1

    if args.check:
        passed = status == 400 and result == {"message": "Bad Request: missing or invalid mode"}
    else:
        field = "token" if args.mode == "turnstile" else "cf_clearance"
        passed = status == 200 and isinstance(result, dict) and bool(result.get(field))

    print(f"Status HTTP: {status}")
    print(f"Durasi: {time.monotonic() - started:.2f} detik")
    if not args.check or not passed:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    print("Pengujian berhasil." if passed else "Pengujian gagal. Periksa respons di atas.")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
