"""A small window to start and stop SajiloCloud. Closing it leaves the server running."""
import json
import os
import socket
import subprocess
import sys
import time
import tkinter as tk
import webbrowser
from datetime import datetime

import psutil

import config
from dns_service import local_ip

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "server.py")
STATE = os.path.join(config.DATA_DIR, "server_state.json")
LOG = os.path.join(config.DATA_DIR, "server.log")

DAY = {"top": "#a9d3f5", "low": "#e4f0f8", "ink": "#101a3a", "soft": "#48557a", "panel": "#ffffff", "wall": "#d98f6c", "wall2": "#8fa9bf", "off": "#5b6c86", "neel": "#2743d9", "on": "#ffffff"}
NIGHT = {"top": "#0d1434", "low": "#232a5e", "ink": "#eef1ff", "soft": "#b6c0ea", "panel": "#1c2450", "wall": "#3a2c52", "wall2": "#262d58", "off": "#171c40", "neel": "#9aabff", "on": "#0d1538"}


def our_server():
    """The running server's process, or None. Checks the command line, because Windows reuses process numbers."""
    try:
        with open(STATE, encoding="utf-8") as f:
            pid = int(json.load(f)["pid"])
        p = psutil.Process(pid)
        if any(os.path.normcase(os.path.abspath(a)) == os.path.normcase(SCRIPT) for a in p.cmdline()[1:]):
            return p
    except (OSError, ValueError, KeyError, TypeError, psutil.Error):
        pass
    return None


def port_open(port):
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0


class Panel:
    W, H = 460, 560

    def __init__(self, root):
        self.root = root
        hour = datetime.now().hour
        self.c = NIGHT if hour >= 18 or hour < 6 else DAY
        self.cfg = config.load()
        scheme = "https" if self.cfg["cert_file"] and self.cfg["key_file"] else "http"
        normal = 443 if scheme == "https" else 80
        end = "" if self.cfg["port"] == normal else f":{self.cfg['port']}"
        self.url = f"{scheme}://{local_ip()}{end}"
        self.name = f"{scheme}://{self.cfg['aliases'][0]}.local{end}" if self.cfg["aliases"] else ""
        self.busy, self.up, self.said = 0, None, ""
        root.title("SajiloCloud")
        root.geometry(f"{self.W}x{self.H}")
        root.resizable(False, False)
        try:
            root.iconbitmap(os.path.join(config.WEB_DIR, "icons", "favicon.ico"))
        except tk.TclError:
            pass
        self.cv = tk.Canvas(root, width=self.W, height=self.H, highlightthickness=0)
        self.cv.pack()
        self.draw()
        root.bind("<Return>", lambda e: self.toggle())
        root.bind("<Escape>", lambda e: root.destroy())
        self.tick()

    def rounded(self, x, y, x2, y2, r, **kw):
        pts = [x + r, y, x2 - r, y, x2, y, x2, y + r, x2, y2 - r, x2, y2, x2 - r, y2, x + r, y2, x, y2, x, y2 - r, x, y + r, x, y]
        return self.cv.create_polygon(pts, smooth=True, **kw)

    def button(self, x, y, x2, y2, text, run, fill, ink):
        a = self.rounded(x, y, x2, y2, 14, fill=fill)
        b = self.cv.create_text((x + x2) / 2, (y + y2) / 2, text=text, fill=ink, font=("Segoe UI Semibold", 12))
        for t in (a, b):
            self.cv.tag_bind(t, "<Button-1>", lambda e: run())
            self.cv.tag_bind(t, "<Enter>", lambda e: self.cv.config(cursor="hand2"))
            self.cv.tag_bind(t, "<Leave>", lambda e: self.cv.config(cursor=""))
        return a, b

    def draw(self):
        c, cv, W = self.c, self.cv, self.W
        a, b = [[int(c[k][i:i + 2], 16) for i in (1, 3, 5)] for k in ("top", "low")]
        for y in range(0, self.H, 4):
            t = y / self.H
            cv.create_rectangle(0, y, W, y + 4, width=0, fill="#" + "".join(f"{int(p + (q - p) * t):02x}" for p, q in zip(a, b)))
        # the town, with one window that lights up when the server is running
        for x, x2, top, wall in ((0, 96, 470, "wall"), (96, 190, 430, "wall2"), (190, 320, 478, "wall"), (320, 404, 440, "wall2"), (404, 460, 486, "wall")):
            cv.create_rectangle(x, top, x2, self.H, width=0, fill=c[wall])
            for wy in range(top + 18, self.H - 14, 32):
                for wx in range(x + 16, x2 - 18, 32):
                    w = cv.create_rectangle(wx, wy, wx + 14, wy + 18, width=0, fill=c["off"])
                    if (x, wy) == (96, 448) and wx == 112:
                        self.window = w
        cv.create_line(0, 44, 120, 66, W / 2, 74, 340, 66, W, 44, smooth=True, width=4, fill="#b0864a")
        for dx, dy, r in ((-52, 128, 30), (-20, 108, 38), (24, 112, 36), (54, 130, 28)):
            cv.create_oval(W / 2 + dx - r, dy - r, W / 2 + dx + r, dy + r, width=0, fill=c["neel"])
        cv.create_rectangle(W / 2 - 52, 124, W / 2 + 54, 158, width=0, fill=c["neel"])
        cv.create_line(W / 2 - 52, 138, W / 2 - 26, 146, W / 2, 138, W / 2 + 26, 130, W / 2 + 52, 138, smooth=True, width=5, capstyle="round", fill=c["on"])
        for x in (W / 2 - 34, W / 2 + 28):
            self.rounded(x, 58, x + 9, 92, 3, fill="#ecc083", outline="#996831")
            cv.create_line(x - 1, 72, x + 10, 72, width=2, fill="#7d8797")
        self.status = cv.create_text(W / 2, 192, font=("Segoe UI", 19, "bold"), fill=c["ink"])
        self.note = cv.create_text(W / 2, 220, font=("Segoe UI", 10), fill=c["soft"], width=W - 60, justify="center")
        self.main = self.button(60, 244, W - 60, 292, "", self.toggle, c["neel"], c["on"])
        self.button(60, 302, 226, 342, "Open it", lambda: webbrowser.open(self.url), c["panel"], c["ink"])
        self.copy = self.button(234, 302, W - 60, 342, "Copy address", self.copy_url, c["panel"], c["ink"])
        cv.create_text(W / 2, 366, text=self.url + (f"\n{self.name}" if self.name else ""), font=("Segoe UI", 10), fill=c["ink"], justify="center")
        self.last = cv.create_text(W / 2, 404, font=("Segoe UI", 9), fill=c["soft"], width=W - 50, justify="center")

    def say(self, item, text):
        self.cv.itemconfig(item, text=text)

    def copy_url(self):
        self.root.clipboard_clear()
        self.root.clipboard_append(self.url)
        self.say(self.copy[1], "Copied")
        self.root.after(1500, lambda: self.say(self.copy[1], "Copy address"))

    def toggle(self):
        if time.time() < self.busy:
            return
        self.busy = time.time() + 1.5
        self.stop() if our_server() else self.start()

    def start(self):
        if port_open(self.cfg["port"]):
            self.said = f"Port {self.cfg['port']} is already in use. SajiloCloud may be running in another window."
            return
        os.makedirs(config.DATA_DIR, exist_ok=True)
        flags = {"creationflags": subprocess.CREATE_NO_WINDOW} if os.name == "nt" else {"start_new_session": True}
        python = sys.executable.replace("pythonw.exe", "python.exe")
        try:
            with open(LOG, "w", encoding="utf-8") as log:
                p = subprocess.Popen([python, SCRIPT], cwd=HERE, stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, **flags)
            with open(STATE, "w", encoding="utf-8") as f:
                json.dump({"pid": p.pid}, f)
            self.said = ""
        except OSError as e:
            self.said = f"It couldn't start: {e}"

    def stop(self):
        p = our_server()
        if p:
            try:
                p.terminate()
                p.wait(4)
            except psutil.TimeoutExpired:
                p.kill()
            except psutil.Error as e:
                self.said = f"It couldn't stop: {e}"
                return
        if os.path.exists(STATE):
            os.remove(STATE)
        self.said = ""

    def tick(self):
        mine = our_server()
        up = bool(mine) and port_open(self.cfg["port"])
        if not mine and os.path.exists(STATE):
            os.remove(STATE)
            try:
                with open(LOG, encoding="utf-8", errors="replace") as f:
                    lines = [x.strip() for x in f.read().splitlines() if x.strip()]
                self.said = "It stopped by itself: " + " ".join(lines[-2:])[:180]
            except (OSError, IndexError):
                self.said = "It stopped by itself."
        if up != self.up:
            self.up = up
            self.cv.itemconfig(self.window, fill="#ffcf5c" if up else self.c["off"])
        self.say(self.status, "On the line" if up else "Starting..." if mine else "Taken down")
        self.say(self.note, "Anyone on your Wi-Fi can open it. You can close this window." if up else "Nobody can reach your files right now.")
        self.say(self.main[1], "Take it down" if mine else "Put it on the line")
        self.say(self.last, self.said)
        self.root.after(900, self.tick)


if __name__ == "__main__":
    window = tk.Tk()
    Panel(window)
    window.mainloop()
