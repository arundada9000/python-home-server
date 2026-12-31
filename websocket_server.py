"""The live line: presence, throws, the shared sheet and the shared note.

server.py starts this in a background thread, so there is only one thing to run.
"""
import asyncio
import json
import threading
import time
from urllib.parse import urlparse

import neighbours
import textops
from collaborative_manager import CollaborativeManager

try:
    import websockets
except ImportError:
    websockets = None

COLORS = ["#2743d9", "#d8336d", "#0b8a6b", "#c2530f", "#7a3fc4", "#a86a00", "#0a7fa8", "#b3261e"]
MAX_STROKES = 5000
MAX_POINTS = 4000
MAX_NOTE = 400_000
KEEP_OPS = 2000
TOOLS = {"pen", "marker", "line", "box", "oval", "eraser"}


def _clean_stroke(d):
    """Accept only a drawing stroke of a sane size. Returns None otherwise."""
    try:
        points = [[round(float(p[0]), 1), round(float(p[1]), 1)] for p in d["points"][:MAX_POINTS]]
        color = str(d["color"])
        if not points or d["tool"] not in TOOLS or len(color) != 7 or color[0] != "#":
            return None
        int(color[1:], 16)
        return {"id": str(d["id"])[:40], "tool": d["tool"], "color": color,
                "size": max(1, min(80, float(d["size"]))), "points": points}
    except (KeyError, TypeError, ValueError, IndexError):
        return None


class Hub:
    def __init__(self, upload_root):
        self.files = CollaborativeManager(upload_root)
        self.clients = {}
        self.loop = None
        self.next_id = 0
        self.strokes = self.files.load_canvas("default")
        self.note = self.files.load_scratchpad("default")
        self.rev = 0
        self.ops = []
        self.dirty = set()
        self.ready = threading.Event()
        self.error = None

    # Called from HTTP threads
    def notify(self, message):
        if self.loop and self.clients:
            asyncio.run_coroutine_threadsafe(self.send_all(message), self.loop)

    def people(self):
        return [{k: c[k] for k in ("id", "name", "color", "room", "kind")} for c in list(self.clients.values())]

    async def send(self, ws, message):
        try:
            await ws.send(json.dumps(message))
        except websockets.exceptions.ConnectionClosed:
            pass

    async def send_all(self, message, room=None, skip=None):
        targets = [ws for ws, c in self.clients.items() if ws is not skip and (room is None or c["room"] == room)]
        if targets:
            websockets.broadcast(targets, json.dumps(message))

    async def handle(self, ws):
        ip = ws.remote_address[0] if ws.remote_address else ""
        request = getattr(ws, "request", None)
        headers = request.headers if request else {}
        origin, host = headers.get("Origin"), headers.get("Host", "")
        if neighbours.is_blocked(ip) or (origin and urlparse(origin).hostname != urlparse("//" + host).hostname):
            await ws.close(1008, "not allowed")
            return
        self.next_id += 1
        me = {"id": self.next_id, "name": "Neighbour", "color": COLORS[self.next_id % len(COLORS)],
              "room": "", "kind": "computer", "ip": ip}
        self.clients[ws] = me
        try:
            await self.send(ws, {"type": "hello", "id": me["id"], "color": me["color"]})
            async for raw in ws:
                try:
                    message = json.loads(raw)
                    if isinstance(message, dict):
                        await self.on_message(ws, me, message)
                except (ValueError, TypeError, KeyError) as e:
                    await self.send(ws, {"type": "problem", "text": str(e)[:200]})
        except websockets.exceptions.ConnectionClosed:
            pass
        finally:
            self.clients.pop(ws, None)
            await self.send_all({"type": "people", "people": self.people()})

    async def on_message(self, ws, me, m):
        kind = m.get("type")
        if kind == "iam":
            me["name"] = (str(m.get("name") or "").strip() or "Neighbour")[:40]
            me["kind"] = m.get("kind") if m.get("kind") in ("phone", "tablet", "computer") else "computer"
            neighbours.touch(me["ip"], name=me["name"])
            await self.send_all({"type": "people", "people": self.people()})
        elif kind == "room":
            me["room"] = m.get("room") if m.get("room") in ("board", "note") else ""
            if me["room"] == "board":
                await self.send(ws, {"type": "board", "strokes": self.strokes})
            elif me["room"] == "note":
                await self.send(ws, {"type": "note", "text": self.note, "rev": self.rev})
            await self.send_all({"type": "people", "people": self.people()})
        elif kind == "stroke":
            stroke = _clean_stroke(m.get("stroke") or {})
            if stroke:
                stroke["by"] = me["id"]
                self.strokes = [*self.strokes, stroke][-MAX_STROKES:]
                self.dirty.add("board")
                await self.send_all({"type": "stroke", "stroke": stroke}, "board", ws)
        elif kind == "unstroke":
            self.strokes = [s for s in self.strokes if s.get("id") != m.get("id")]
            self.dirty.add("board")
            await self.send_all({"type": "unstroke", "id": m.get("id")}, "board", ws)
        elif kind == "clear":
            self.strokes = []
            self.dirty.add("board")
            await self.send_all({"type": "clear", "name": me["name"]}, "board", ws)
        elif kind == "cursor":
            await self.send_all({"type": "cursor", "id": me["id"], "name": me["name"], "color": me["color"],
                                 "x": float(m["x"]), "y": float(m["y"])}, "board", ws)
        elif kind == "op":
            await self.on_op(ws, me, m)
        elif kind == "throw":
            await self.on_throw(ws, me, m)
        elif kind == "ping":
            neighbours.touch(me["ip"])
            await self.send(ws, {"type": "pong"})

    async def on_op(self, ws, me, m):
        ops, rev = m.get("ops"), m.get("rev")
        first = self.rev - len(self.ops)
        try:
            if not textops.valid(ops) or not isinstance(rev, int) or not first <= rev <= self.rev:
                raise ValueError("out of date")
            for past in self.ops[rev - first:]:
                _, ops = textops.transform(past, ops)
            text = textops.apply(self.note, ops)
            if len(text) > MAX_NOTE:
                raise ValueError("the note is full")
        except ValueError as e:
            # Hand the sender a fresh copy instead of letting two notes drift apart.
            await self.send(ws, {"type": "note", "text": self.note, "rev": self.rev, "problem": str(e)})
            return
        self.note = text
        self.rev += 1
        self.ops = [*self.ops, ops][-KEEP_OPS:]
        self.dirty.add("note")
        await self.send(ws, {"type": "ack", "rev": self.rev})
        await self.send_all({"type": "op", "ops": ops, "rev": self.rev, "name": me["name"], "color": me["color"]},
                            "note", ws)

    async def on_throw(self, ws, me, m):
        target = next((w for w, c in self.clients.items() if c["id"] == m.get("to")), None)
        if target is None:
            await self.send(ws, {"type": "throw_missed"})
            return
        item = m.get("item") or {}
        parcel = {"text": str(item.get("text") or "")[:20000]} if item.get("text") else {
            "path": str(item.get("path") or "")[:1000], "name": str(item.get("name") or "")[:200],
            "is_dir": bool(item.get("is_dir"))}
        await self.send(target, {"type": "catch", "from": me["name"], "color": me["color"], "item": parcel})
        await self.send(ws, {"type": "throw_landed", "to": self.clients[target]["name"]})

    def save(self):
        if "board" in self.dirty:
            self.dirty.discard("board")
            self.files.save_canvas("default", self.strokes)
        if "note" in self.dirty:
            self.dirty.discard("note")
            self.files.save_scratchpad("default", self.note)

    async def _autosave(self):
        while True:
            await asyncio.sleep(1.5)
            try:
                self.save()
            except OSError as e:
                print(f"Could not save the shared sheet or note: {e}")

    async def _run(self, port, ssl_context):
        self.loop = asyncio.get_running_loop()
        async with websockets.serve(self.handle, "0.0.0.0", port, ssl=ssl_context, max_size=2 ** 21):
            self.ready.set()
            await self._autosave()

    def start(self, port, ssl_context=None):
        """Start in the background. Returns True when the live line is up."""
        if websockets is None:
            self.error = "the 'websockets' package is not installed"
            return False

        def work():
            try:
                asyncio.run(self._run(port, ssl_context))
            except OSError as e:
                self.error = str(e)
                self.ready.set()

        threading.Thread(target=work, daemon=True, name="live-line").start()
        self.ready.wait(5)
        return self.error is None


if __name__ == "__main__":
    print("The live line is part of server.py now. Run: python server.py")
