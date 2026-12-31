import asyncio
import json
import random
import unittest

import textops
from tests.helpers import ServerCase

try:
    import websockets
except ImportError:
    websockets = None


class Merging(unittest.TestCase):
    def edit(self, text):
        ops = []
        for ch in text:
            r = random.random()
            if r < .15:
                textops._add(ops, random.choice("xyz\U0001F600"))
            textops._add(ops, textops.units(ch) * (-1 if r > .8 else 1))
        return ops

    def test_two_people_always_end_up_with_the_same_note(self):
        random.seed(7)
        for _ in range(3000):
            text = "".join(random.choice("ab\n\U0001F600") for _ in range(random.randint(0, 12)))
            a, b = self.edit(text), self.edit(text)
            a2, b2 = textops.transform(a, b)
            self.assertEqual(textops.apply(textops.apply(text, a), b2), textops.apply(textops.apply(text, b), a2))


@unittest.skipUnless(websockets, "websockets is not installed")
class Live(ServerCase):
    def run_two(self, work):
        async def go():
            url = f"ws://127.0.0.1:{self.cfg['ws_port']}"
            async with websockets.connect(url) as a, websockets.connect(url) as b:
                await work(a, b)
        asyncio.run(asyncio.wait_for(go(), 10))

    async def until(self, ws, kind):
        while True:
            m = json.loads(await ws.recv())
            if m["type"] == kind:
                return m

    def test_note_merges_and_saves(self):
        async def work(a, b):
            for ws in (a, b):
                await ws.send(json.dumps({"type": "room", "room": "note"}))
            start = await self.until(a, "note")
            await self.until(b, "note")
            n = textops.units(start["text"])
            keep = [n] if n else []
            await a.send(json.dumps({"type": "op", "rev": start["rev"], "ops": ["left", *keep]}))
            await self.until(a, "ack")
            await b.send(json.dumps({"type": "op", "rev": start["rev"], "ops": [*keep, "right"]}))
            await self.until(b, "ack")
            await b.send(json.dumps({"type": "op", "rev": 99, "ops": ["x"]}))
            self.assertEqual((await self.until(b, "note"))["text"], "left" + start["text"] + "right")
        self.run_two(work)

    def test_throw_and_bad_messages(self):
        async def work(a, b):
            me = await self.until(b, "hello")
            await a.send(json.dumps({"type": "iam", "name": "Arun"}))
            await a.send("not json")
            await self.until(a, "problem")
            await a.send(json.dumps({"type": "throw", "to": me["id"], "item": {"text": "hi"}}))
            got = await self.until(b, "catch")
            self.assertEqual((got["from"], got["item"]["text"]), ("Arun", "hi"))
            await a.send(json.dumps({"type": "throw", "to": 9999, "item": {"text": "hi"}}))
            await self.until(a, "throw_missed")
        self.run_two(work)

    def test_board_remembers(self):
        async def work(a, b):
            await a.send(json.dumps({"type": "room", "room": "board"}))
            await self.until(a, "board")
            for s in ({"id": "s1", "tool": "pen", "color": "#112233", "size": 4, "points": [[1, 2], [3, 4]]},
                      {"id": "bad", "tool": "pen", "color": "url(x)", "size": 4, "points": [[1, 2]]}):
                await a.send(json.dumps({"type": "stroke", "stroke": s}))
            await a.send(json.dumps({"type": "ping"}))
            await self.until(a, "pong")
            await b.send(json.dumps({"type": "room", "room": "board"}))
            self.assertEqual([s["id"] for s in (await self.until(b, "board"))["strokes"]], ["s1"])
        self.run_two(work)

    def test_other_sites_cannot_listen(self):
        async def go():
            async with websockets.connect(f"ws://127.0.0.1:{self.cfg['ws_port']}", origin="http://evil.example") as ws:
                with self.assertRaises(websockets.exceptions.ConnectionClosed):
                    await ws.recv()
        asyncio.run(asyncio.wait_for(go(), 10))
