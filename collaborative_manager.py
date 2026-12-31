"""Keeps the shared sheet (drawing) and the shared note on disk."""
import os
import re
import time

import store


class CollaborativeManager:
    def __init__(self, base_dir):
        self.collab_dir = os.path.join(base_dir, ".collaborative")
        self.canvas_dir = os.path.join(self.collab_dir, "canvases")
        self.scratchpad_dir = os.path.join(self.collab_dir, "scratchpads")
        os.makedirs(self.canvas_dir, exist_ok=True)
        os.makedirs(self.scratchpad_dir, exist_ok=True)

    @staticmethod
    def _id(value):
        value = str(value or "default")
        if not re.fullmatch(r"[\w\- ]{1,80}", value):
            raise store.BadPath("That session name can't be used.")
        return value

    def save_canvas(self, canvas_id, strokes):
        path = os.path.join(self.canvas_dir, self._id(canvas_id) + ".json")
        store.write_json(path, {"strokes": strokes, "last_modified": time.strftime("%Y-%m-%dT%H:%M:%S")})

    def load_canvas(self, canvas_id):
        data = store.read_json(os.path.join(self.canvas_dir, self._id(canvas_id) + ".json"), {})
        strokes = data.get("strokes") if isinstance(data, dict) else None
        return strokes if isinstance(strokes, list) else []

    def save_scratchpad(self, doc_id, text):
        store.write_atomic(os.path.join(self.scratchpad_dir, self._id(doc_id) + ".md"), text)

    def load_scratchpad(self, doc_id):
        try:
            with open(os.path.join(self.scratchpad_dir, self._id(doc_id) + ".md"), encoding="utf-8", newline="") as f:
                return f.read().replace("\r\n", "\n")
        except OSError:
            return ""
