"""Starts a real server on free ports, with its own temporary folders."""
import http.client
import json
import os
import socket
import tempfile
import threading
import unittest

TMP = tempfile.TemporaryDirectory(prefix="sajilo-test-", ignore_cleanup_errors=True) if os.sys.version_info >= (3, 10) else tempfile.TemporaryDirectory(prefix="sajilo-test-")
os.environ["SAJILOCLOUD_DATA"] = os.path.join(TMP.name, "data")
os.environ["SAJILOCLOUD_CONFIG"] = os.path.join(TMP.name, "none.json")

import config  # noqa: E402
import server  # noqa: E402


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ServerCase(unittest.TestCase):
    guests = {}

    @classmethod
    def setUpClass(cls):
        cls.top = tempfile.mkdtemp(dir=TMP.name)
        cls.root = os.path.join(cls.top, "Home")
        os.makedirs(cls.root)
        cfg = config.load()
        cfg.update(port=free_port(), ws_port=free_port(), upload_root=cls.root, admin_key="right-key", aliases=[])
        cfg["guests"] = {**cfg["guests"], **cls.guests}
        cls.cfg, cls.server = cfg, server.make_server(cfg)
        cls.server.RequestHandlerClass.log_message = lambda *a: None
        threading.Thread(target=cls.server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def req(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.cfg["port"], timeout=5)
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        c.request(method, path, body, headers or {})
        r = c.getresponse()
        data = r.read()
        c.close()
        r.body = data
        try:
            r.data = json.loads(data)
        except ValueError:
            r.data = None
        return r

    def get(self, path, **headers):
        return self.req("GET", path, headers={k.replace("_", "-"): v for k, v in headers.items()})

    def post(self, path, body=None, **headers):
        return self.req("POST", path, {} if body is None else body, {k.replace("_", "-"): v for k, v in headers.items()})

    def put(self, rel, text="hello"):
        path = os.path.join(self.root, *rel.split("/"))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(text if isinstance(text, bytes) else text.encode())
        return path

    def has(self, rel):
        return os.path.exists(os.path.join(self.root, *rel.split("/")))
