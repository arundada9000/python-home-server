"""SajiloCloud: your files on a line between every device in the house.

Run:  python server.py
"""
import gzip
import hmac
import json
import mimetypes
import os
import re
import secrets
import socket
import ssl
import sys
import threading
import time
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, unquote, urlparse

import api_handlers
import audit_logger
import config
import neighbours
import store
from api_handlers import Refuse
from websocket_server import Hub

for _ext, _type in {".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
                    ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".webp": "image/webp",
                    ".avif": "image/avif", ".md": "text/markdown", ".json": "application/json", ".txt": "text/plain",
                    ".mp4": "video/mp4", ".mkv": "video/x-matroska", ".m4a": "audio/mp4", ".flac": "audio/flac",
                    ".opus": "audio/ogg", ".html": "text/html", ".xml": "application/xml"}.items():
    mimetypes.add_type(_type, _ext)

COMPRESS = {".html", ".js", ".css", ".svg", ".json", ".webmanifest", ".txt", ".xml"}
APP_CSP = ("default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
           "connect-src 'self' ws: wss:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; "
           "frame-ancestors 'self'")
# Pages that were separate files in version 1.
OLD_PAGES = {"/Portal.html": "/#/links", "/Commands.html": "/#/commands", "/Todo.html": "/#/chores", "/index.html": "/"}
# Uploaded pages may run, but in a sealed box: they can't use the app's session or API.
GUEST_CSP = "sandbox allow-scripts allow-popups allow-forms allow-modals"


def get_local_ip():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))  # sends nothing, only picks the network card
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


class App:
    """Everything the request handlers share."""

    def __init__(self, cfg):
        self.config = cfg
        self.root = cfg["upload_root"]
        self.bin = os.path.join(self.root, ".recycle_bin")
        os.makedirs(self.bin, exist_ok=True)
        os.makedirs(config.DATA_DIR, exist_ok=True)
        self.hidden = {x.lower() for x in cfg["hidden_folders"]} | {".recycle_bin", ".collaborative"}
        self.sessions = {}
        self.tries = {}
        self.lock = threading.Lock()
        self.thumb_slots = threading.Semaphore(3)
        self.started = time.time()
        self.secure = bool(cfg["cert_file"] and cfg["key_file"])
        ip = get_local_ip()
        self.own_ips = {"127.0.0.1", "::1", ip}
        scheme, usual = ("https", 443) if self.secure else ("http", 80)
        self.url = f"{scheme}://{ip}" + ("" if cfg["port"] == usual else f":{cfg['port']}")
        self.named = False
        self.live = False
        self.hub = Hub(self.root)
        self.gz = {}

    def is_hidden(self, rel):
        return any(p.rstrip(". ").lower() in self.hidden for p in str(rel).replace("\\", "/").split("/"))

    def login(self, ip, key):
        """Return a session token, '' for a wrong key, or None when trying too fast."""
        now = time.time()
        with self.lock:
            recent = [t for t in self.tries.get(ip, []) if now - t < 60]
            if len(recent) >= 6:
                return None
            if not hmac.compare_digest(key.encode(), self.config["admin_key"].encode()):
                self.tries[ip] = [*recent, now]
                return ""
            self.tries.pop(ip, None)
            token = secrets.token_urlsafe(32)
            self.sessions = {t: end for t, end in self.sessions.items() if end > now}
            self.sessions[token] = now + 12 * 3600
            return token


class FileServerHandler(BaseHTTPRequestHandler):
    server_version = "SajiloCloud"
    sys_version = ""
    protocol_version = "HTTP/1.1"
    timeout = 60
    app = None

    # ---------- small tools used by api_handlers ----------

    @property
    def ip(self):
        return self.client_address[0]

    def who(self):
        return unquote(self.headers.get("X-Sajilo-Name") or "")[:40] or neighbours.name_of(self.ip)

    def log(self, action, detail):
        audit_logger.log_activity(action, detail, self.ip, self.who())

    def log_message(self, fmt, *args):
        if "/api/" not in str(args[0] if args else "") or str(args[1] if len(args) > 1 else "")[:1] in "45":
            print(f"[{time.strftime('%H:%M:%S')}] {self.ip} {fmt % args}", flush=True)

    def q(self, name):
        return self.query.get(name, [""])[0]

    def admin_token(self):
        try:
            c = SimpleCookie(self.headers.get("Cookie", "")).get("sajilo_admin")
            return c.value if c else ""
        except CookieError:
            return ""

    def is_admin(self):
        if self.app.sessions.get(self.admin_token(), 0) > time.time():
            return True
        key = self.headers.get("X-Sajilo-Key")  # for scripts
        return bool(key and self.app.login(self.ip, key))

    def body_length(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = -1
        if n < 0:
            raise Refuse(400, "Bad request size.")
        return n

    def body_json(self):
        n = self.body_length()
        if n > 20 * 1024 * 1024:
            raise Refuse(413, "That's too much text for one request.")
        self.body_read = True
        try:
            data = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            raise Refuse(400, "The request wasn't valid JSON.") from None
        if not isinstance(data, dict):
            raise Refuse(400, "The request wasn't valid JSON.")
        return data

    def attachment(self, name):
        plain = re.sub(r'[^\w.\- ()]', "_", name, flags=re.ASCII)
        return f"attachment; filename=\"{plain}\"; filename*=UTF-8''{quote(name)}"

    def send_bytes(self, data, ctype, status=200, cache="no-store", headers=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", cache)
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def send_json(self, value, status=200, headers=None):
        self.send_bytes(json.dumps(value).encode(), "application/json", status, headers=headers)

    def redirect(self, where):
        self.send_bytes(b"", "text/plain", 302, headers={"Location": where})

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        super().end_headers()

    # ---------- files ----------

    def send_file(self, path, ctype=None, cache="no-cache", headers=None, squeeze=False, status=200):
        st = os.stat(path)
        size, tag = st.st_size, f'"{st.st_mtime_ns:x}-{st.st_size:x}"'
        ctype = ctype or mimetypes.guess_type(path)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/json", "text/javascript"):
            ctype += "; charset=utf-8"
        headers = {**(headers or {}), "ETag": tag, "Accept-Ranges": "bytes"}
        if status == 200 and self.headers.get("If-None-Match") == tag:
            self.send_response(304)
            self.send_header("ETag", tag)
            self.send_header("Cache-Control", cache)
            self.end_headers()
            return
        if squeeze and "gzip" in self.headers.get("Accept-Encoding", ""):
            hit = self.app.gz.get(path)
            if not hit or hit[0] != tag:
                with open(path, "rb") as f:
                    hit = self.app.gz[path] = (tag, gzip.compress(f.read(), 6))
            self.send_bytes(hit[1], ctype, status, cache, {**headers, "Content-Encoding": "gzip", "Vary": "Accept-Encoding"})
            return
        start, end = 0, size - 1
        m = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if m and (m[1] or m[2]) and status == 200:
            if m[1]:
                start, end = int(m[1]), min(int(m[2]), size - 1) if m[2] else size - 1
            else:
                start = max(0, size - int(m[2]))
            if start > end or start >= size:
                self.send_bytes(b"", ctype, 416, headers={"Content-Range": f"bytes */{size}"})
                return
            status = 206
            headers["Content-Range"] = f"bytes {start}-{end}/{size}"
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Cache-Control", cache)
        for k, v in headers.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command == "HEAD":
            return
        left = end - start + 1
        with open(path, "rb") as f:
            f.seek(start)
            while left:
                block = f.read(min(262144, left))
                if not block:
                    self.close_connection = True
                    break
                self.wfile.write(block)
                left -= len(block)
        neighbours.touch(self.ip, sent=end - start + 1)

    def send_shared(self, rel):
        """A file from the shared folder."""
        path = api_handlers.locate(self, self.app, rel)
        if not os.path.isfile(path):
            self.redirect("/#/f/" + quote("/".join(store.rel_parts(rel))))
            return
        ctype = mimetypes.guess_type(path)[0] or "application/octet-stream"
        headers = {}
        if ctype in ("text/html", "image/svg+xml", "application/xml", "text/xml", "application/xhtml+xml"):
            headers["Content-Security-Policy"] = GUEST_CSP
        if self.q("download"):
            headers["Content-Disposition"] = self.attachment(os.path.basename(path))
        self.send_file(path, ctype, "private, no-cache", headers)

    def send_web(self, base, rel, status=200):
        """A file that belongs to the app or its website. Returns False if there is none."""
        try:
            path = store.resolve(base, rel)
        except store.BadPath:
            return False
        if os.path.isdir(path):
            if rel and not self.path.split("?")[0].endswith("/"):
                self.redirect(urlparse(self.path).path + "/")
                return True
            path = os.path.join(path, "index.html")
        if not os.path.isfile(path):
            return False
        ext = os.path.splitext(path)[1]
        headers = {}
        if ext == ".html":
            headers["Content-Security-Policy"] = APP_CSP + ("; script-src 'self' 'unsafe-inline'" if base == config.SITE_DIR else "")
        cache = "public, max-age=604800" if ext in (".woff2", ".png", ".ico", ".webp") else "no-cache"
        self.send_file(path, None, cache, headers, ext in COMPRESS, status)
        return True

    # ---------- requests ----------

    def _same_origin(self):
        """Refuse commands that another website sends through a visitor's browser."""
        origin = self.headers.get("Origin")
        if origin:
            return urlparse(origin).netloc == self.headers.get("Host", "")
        return self.headers.get("Sec-Fetch-Site", "same-origin") in ("same-origin", "none")

    def _handle(self, work):
        self.body_read = False
        url = urlparse(self.path)
        self.query = parse_qs(url.query)
        try:
            if neighbours.is_blocked(self.ip) and self.ip not in self.app.own_ips:
                raise Refuse(403, "The owner has locked this device out.")
            neighbours.touch(self.ip, self.headers.get("User-Agent", ""), unquote(self.headers.get("X-Sajilo-Name") or ""))
            work(unquote(url.path))
        except Refuse as e:
            self._fail(e.status, str(e))
        except store.BadPath as e:
            self._fail(400, str(e))
        except (ConnectionError, TimeoutError):
            self.close_connection = True
        except PermissionError:
            self._fail(423, "Another program is using that file, or Windows won't allow it.")
        except OSError as e:
            self._fail(500, f"The disk refused: {e.strerror or e}")
        except Exception as e:  # keep serving other people whatever happens
            print(f"[{time.strftime('%H:%M:%S')}] {self.command} {url.path} failed: {e!r}", flush=True)
            self._fail(500, "Something broke on the server. The details are in its window.")
        if self.command == "POST" and not self.body_read and self.headers.get("Content-Length", "0") != "0":
            self.close_connection = True

    def _fail(self, status, message):
        self.close_connection = True
        try:
            wants_page = "text/html" in self.headers.get("Accept", "") and not self.path.startswith("/api/")
            if wants_page and status in (403, 404) and self.send_web(config.WEB_DIR, f"{status}.html", status):
                return
            self.send_json({"error": message}, status)
        except (ConnectionError, TimeoutError):
            pass

    def do_GET(self):
        self._handle(self._get)

    do_HEAD = do_GET

    def do_POST(self):
        self._handle(self._post)

    def _get(self, path):
        if path.startswith("/api/"):
            handler = api_handlers.GET.get(path)
            if not handler:
                raise Refuse(404, "There's no such endpoint.")
            handler(self, self.app)
        elif path.startswith("/files/"):
            self.send_shared(path[7:])
        elif path == "/site" or path.startswith("/site/"):
            if not self.send_web(config.SITE_DIR, path[5:].strip("/")):
                raise Refuse(404, "That page isn't here.")
        elif path in OLD_PAGES:
            self.redirect(OLD_PAGES[path])
        elif not self.send_web(config.WEB_DIR, path.strip("/")):
            # Links shared before version 2 had no /files/ in front.
            self.send_shared(path)

    def _post(self, path):
        if not self._same_origin():
            raise Refuse(403, "That request came from another website.")
        handler = api_handlers.POST.get(path)
        if not handler:
            raise Refuse(404, "There's no such endpoint.")
        handler(self, self.app)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    # On Windows SO_REUSEADDR lets two servers share a port and steal each other's visitors.
    allow_reuse_address = os.name != "nt"
    request_queue_size = 64

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError, ssl.SSLError)):
            super().handle_error(request, client_address)


def sweep_parts():
    """Forget unfinished uploads after a week."""
    folder = os.path.join(config.DATA_DIR, "parts")
    if os.path.isdir(folder):
        for name in os.listdir(folder):
            path = os.path.join(folder, name)
            if name.endswith(".part") and time.time() - os.path.getmtime(path) > 7 * 86400:
                os.remove(path)


def make_server(cfg):
    """Build a ready-to-run server. Used by main() and by the tests."""
    app = App(cfg)
    context = None
    if app.secure:
        context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        context.load_cert_chain(cfg["cert_file"], cfg["key_file"])
    handler = type("Handler", (FileServerHandler,), {"app": app})
    server = Server(("0.0.0.0", cfg["port"]), handler)
    if context:
        server.socket = context.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
    app.live = app.hub.start(cfg["ws_port"], context)
    server.app = app
    return server


def show_qr(app):
    try:
        import qrcode
        code = qrcode.QRCode(border=2)
        code.add_data(app.url)
        code.make(fit=True)
        code.print_ascii()
    except Exception as e:  # a missing font or package must never stop the server
        print(f"(No QR code in this window: {e})")


def main():
    for stream in (sys.stdout, sys.stderr):
        if stream and hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    cfg = config.load()
    if cfg["problem"]:
        print(cfg["problem"])
    try:
        server = make_server(cfg)
    except OSError as e:
        print(f"Can't open port {cfg['port']}: {e}")
        print('Another program is using it. Close that program, or change "port" in config.json.')
        sys.exit(1)
    app = server.app
    sweep_parts()
    show_qr(app)
    print(f"SajiloCloud {config.VERSION} is on the line.")
    print(f"  This computer:  {app.url.split('://')[0]}://localhost:{cfg['port']}")
    print(f"  Same Wi-Fi:     {app.url}")
    if cfg["key_is_temporary"]:
        print(f"  Admin key for this run only: {cfg['admin_key']}   (set your own in config.json)")
    if not app.live:
        print(f"  Live tools are off: {app.hub.error}")

    names = None
    if cfg["aliases"]:
        try:
            from dns_service import DNSService
            names = DNSService(cfg["port"], cfg["aliases"])

            def announce():  # takes about a second per name, so don't make people wait
                names.register()
                app.named = bool(names.infos)
            threading.Thread(target=announce, daemon=True, name="names").start()
        except Exception as e:
            print(f"  .local names are off: {e}")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        app.hub.save()
        if names:
            names.unregister()
        server.server_close()
        print("The line is down. Bye.")


if __name__ == "__main__":
    main()
