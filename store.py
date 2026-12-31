"""Small, safe storage helpers shared by the whole server."""
import json
import os
import re
import tempfile
import threading

_locks = {}
_guard = threading.Lock()

RESERVED = {"con", "prn", "aux", "nul", *(f"com{i}" for i in range(1, 10)), *(f"lpt{i}" for i in range(1, 10))}


class BadPath(ValueError):
    """The request points at something outside the shared folder."""


def lock_for(path):
    with _guard:
        return _locks.setdefault(os.path.abspath(path), threading.RLock())


def read_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def write_atomic(path, data):
    """Write bytes or text so that a crash never leaves a half-written file."""
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=folder, prefix=".tmp-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data.encode("utf-8") if isinstance(data, str) else data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def write_json(path, value):
    write_atomic(path, json.dumps(value, indent=2, ensure_ascii=False))


def clean_name(name):
    """Validate one file or folder name for Windows, macOS and Linux alike."""
    name = str(name or "").strip()
    if not name or name in (".", "..") or len(name) > 200:
        raise BadPath("That name can't be used.")
    if re.search(r'[<>:"/\\|?*\x00-\x1f]', name):
        raise BadPath('Names can\'t contain < > : " / \\ | ? *')
    if name[-1] in ". " or name.split(".")[0].lower() in RESERVED:
        raise BadPath("Windows doesn't allow that name.")
    return name


def rel_parts(rel):
    parts = [p for p in str(rel or "").replace("\\", "/").split("/") if p not in ("", ".")]
    for p in parts:
        if p == ".." or ":" in p or "\x00" in p:
            raise BadPath("That path is outside the shared folder.")
    return parts


def resolve(root, rel=""):
    """Turn a path from a request into a real path that is inside root."""
    root_real = os.path.realpath(root)
    target = os.path.realpath(os.path.join(root_real, *rel_parts(rel)))
    if target != root_real and os.path.commonpath([root_real, target]) != root_real:
        raise BadPath("That path is outside the shared folder.")
    return target


def free_name(folder, name):
    """Return name, or 'name (2)' and so on when it is taken."""
    if not os.path.exists(os.path.join(folder, name)):
        return name
    stem, ext = os.path.splitext(name)
    n = 2
    while os.path.exists(os.path.join(folder, f"{stem} ({n}){ext}")):
        n += 1
    return f"{stem} ({n}){ext}"
