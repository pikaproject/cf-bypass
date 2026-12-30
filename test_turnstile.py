import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

API_URL = "http://cf.pika.web.id/cloudflare"
LINK = "https://vik1ngf1le.online/f/TsFVCsS8Hd"
SITEKEY = "0x4AAAAAAAgbsMNBuk2d3Qp6"
PROXY = {
    "host": "182.253.42.6",
    "port": 2026,
    "username": "",
    "password": "",
}

payload = {
    "mode": "turnstile",
    "domain": LINK,
    "siteKey": SITEKEY,
}

if PROXY["host"]:
    payload["proxy"] = PROXY

request = Request(
    API_URL,
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST",
)

try:
    with urlopen(request, timeout=90) as response:
        print(json.dumps(json.load(response), indent=2))
except HTTPError as error:
    print(f"HTTP {error.code}: {error.read().decode('utf-8')}")
except (URLError, TimeoutError) as error:
    print(f"Pengujian gagal: {error}")
