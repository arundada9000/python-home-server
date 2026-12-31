"""Neighbours: the devices that have used this server, and the ones locked out."""
import os
import threading
import time

import config
import store

BLOCK_FILE = os.path.join(config.DATA_DIR, "blocked.json")
ONLINE_FOR = 45

_seen = {}
_lock = threading.Lock()
_blocked = set(store.read_json(BLOCK_FILE, []))


def _kind(ua):
    ua = ua.lower()
    if "ipad" in ua or "tablet" in ua:
        return "tablet"
    if "iphone" in ua or "android" in ua or "mobile" in ua:
        return "phone"
    return "computer" if "mozilla" in ua else "script"


def _system(ua):
    for needle, name in (("iPhone", "iPhone"), ("iPad", "iPad"), ("Android", "Android"), ("Windows", "Windows"),
                         ("Mac OS", "Mac"), ("CrOS", "Chromebook"), ("Linux", "Linux")):
        if needle in ua:
            return name
    return "Unknown"


def touch(ip, ua="", name="", sent=0, received=0):
    now = time.time()
    with _lock:
        d = _seen.setdefault(ip, {"ip": ip, "name": "", "first": now, "visits": 0, "sent": 0, "received": 0,
                                  "kind": "computer", "system": "Unknown"})
        d["last"] = now
        d["visits"] += 1
        d["sent"] += sent
        d["received"] += received
        if name:
            d["name"] = name[:40]
        if ua:
            d["kind"], d["system"] = _kind(ua), _system(ua)
        if len(_seen) > 500:
            _seen.pop(min(_seen, key=lambda k: _seen[k]["last"]))


def name_of(ip):
    with _lock:
        return _seen.get(ip, {}).get("name", "")


def listing(admin=False):
    now = time.time()
    with _lock:
        rows = [dict(d, online=now - d["last"] < ONLINE_FOR, blocked=d["ip"] in _blocked) for d in _seen.values()]
        for ip in _blocked - set(_seen):
            rows.append({"ip": ip, "name": "", "kind": "computer", "system": "Unknown", "online": False,
                         "blocked": True, "last": 0, "first": 0, "visits": 0, "sent": 0, "received": 0})
    rows.sort(key=lambda d: (not d["online"], -d["last"]))
    if not admin:
        keep = ("name", "kind", "system", "online", "last")
        rows = [{k: d[k] for k in keep} for d in rows if not d["blocked"]]
    return rows


def is_blocked(ip):
    return ip in _blocked


def set_blocked(ip, blocked):
    with _lock:
        (_blocked.add if blocked else _blocked.discard)(ip)
        store.write_json(BLOCK_FILE, sorted(_blocked))
