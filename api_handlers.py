"""Every /api endpoint. Each handler takes the request `h` and the App `app`."""
import io
import json
import os
import platform
import re
import shutil
import tempfile
import time
import zipfile
from urllib.parse import quote

import audit_logger
import config
import neighbours
import store

try:
    import psutil
except ImportError:
    psutil = None

INDEX = ".index.json"
THUMB_TYPES = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}
PART_ID = re.compile(r"[a-z0-9]{8,64}")


class Refuse(Exception):
    """Stop the request and answer with this status and a readable message."""

    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


# ---------- helpers ----------

def need(h, app, what):
    """Check what guests may do. The admin may do everything."""
    if not app.config["guests"].get(what, False) and not h.is_admin():
        raise Refuse(403, "The owner of this server hasn't allowed that. Sign in as admin to do it.")


def locate(h, app, rel, exists=True):
    path = store.resolve(app.root, rel)
    if app.is_hidden(rel) and not h.is_admin():
        raise Refuse(404, "That isn't here any more.")
    if exists and not os.path.exists(path):
        raise Refuse(404, "That isn't here any more.")
    return path


def locate_item(h, app, item):
    rel = "/".join([*store.rel_parts(item.get("path")), *store.rel_parts(item.get("name"))])
    if not rel:
        raise Refuse(400, "Pick a file or folder first.")
    return rel, locate(h, app, rel)


def changed(app, *folders):
    app.hub.notify({"type": "files", "folders": sorted(set(folders))})


def parent(rel):
    return rel.rpartition("/")[0]


def describe(entry):
    try:
        st = entry.stat()
        is_dir = entry.is_dir()
        out = {"name": entry.name, "is_dir": is_dir, "size": 0 if is_dir else st.st_size, "mtime": int(st.st_mtime)}
        if is_dir:
            with os.scandir(entry.path) as it:
                out["count"] = sum(1 for _ in it)
        return out
    except OSError:
        return None


# ---------- looking around ----------

def info(h, app):
    h.send_json({"version": config.VERSION, "admin": h.is_admin(), "guests": app.config["guests"],
                 "ws_port": app.config["ws_port"], "live": app.live, "url": app.url,
                 "names": [f"{a}.local" for a in app.config["aliases"][:3]] if app.named else [],
                 "max_upload_mb": app.config["max_upload_mb"]})


def list_folder(h, app):
    rel = "/".join(store.rel_parts(h.q("path")))
    path = locate(h, app, rel)
    if not os.path.isdir(path):
        raise Refuse(404, "That folder isn't here any more.")
    admin, items = h.is_admin(), []
    with os.scandir(path) as it:
        for entry in it:
            if not admin and app.is_hidden(f"{rel}/{entry.name}"):
                continue
            row = describe(entry)
            if row:
                items.append(row)
    items.sort(key=lambda x: (not x["is_dir"], x["name"].lower()))
    h.send_json({"path": rel, "items": items})


def _walk(h, app, top, rel=""):
    """Walk visible folders only, yielding (relative folder, dirs, files)."""
    admin = h.is_admin()
    for root, dirs, files in os.walk(top):
        sub = os.path.relpath(root, top).replace("\\", "/")
        here = "/".join(x for x in (rel, "" if sub == "." else sub) if x)
        if not admin:
            dirs[:] = [d for d in dirs if not app.is_hidden(f"{here}/{d}")]
            files = [f for f in files if not app.is_hidden(f"{here}/{f}")]
        yield here, root, dirs, files


def all_folders(h, app):
    h.send_json(sorted((here for here, *_ in _walk(h, app, app.root)), key=str.lower))


def search(h, app):
    words = h.q("q").lower().split()
    out = []
    if words:
        for here, root, dirs, files in _walk(h, app, app.root):
            for name, is_dir in [(d, True) for d in dirs] + [(f, False) for f in files]:
                if all(w in name.lower() for w in words):
                    try:
                        st = os.stat(os.path.join(root, name))
                    except OSError:
                        continue
                    out.append({"name": name, "path": here, "is_dir": is_dir,
                                "size": 0 if is_dir else st.st_size, "mtime": int(st.st_mtime)})
            if len(out) >= 500:
                break
    h.send_json(out[:500])


def sysinfo(h, app):
    disk = shutil.disk_usage(app.root)
    h.send_json({"disk": {"total": disk.total, "used": disk.used, "free": disk.free,
                          "percent": round(disk.used / disk.total * 100, 1)},
                 "cpu": psutil.cpu_percent(interval=None) if psutil else None,
                 "ram": psutil.virtual_memory().percent if psutil else None,
                 "os": platform.system(), "since": app.started, "time": time.time()})


def thumb(h, app):
    """A small cached preview so a folder of camera photos opens quickly."""
    rel = "/".join(store.rel_parts(h.q("path")))
    path = locate(h, app, rel)
    if os.path.splitext(path)[1].lower() not in THUMB_TYPES:
        raise Refuse(415, "No preview for this kind of file.")
    st = os.stat(path)
    import hashlib
    key = hashlib.sha256(f"{rel}|{st.st_mtime_ns}|{st.st_size}".encode()).hexdigest()[:32]
    cached = os.path.join(config.DATA_DIR, "thumbs", key + ".webp")
    if not os.path.exists(cached):
        try:
            from PIL import Image, ImageOps
            with app.thumb_slots, Image.open(path) as im:
                im.draft("RGB", (640, 640))
                im = ImageOps.exif_transpose(im)
                im.thumbnail((480, 480))
                buf = io.BytesIO()
                im.convert("RGBA" if "A" in im.getbands() or im.mode == "P" else "RGB").save(buf, "WEBP", quality=78)
            store.write_atomic(cached, buf.getvalue())
        except Exception:  # broken or huge picture: let the browser try the original
            h.redirect("/files/" + quote(rel))
            return
    h.send_file(cached, "image/webp", cache="private, max-age=604800")


def qr(h, app):
    """A QR code drawn here, so it works with no internet."""
    text = h.q("text") or app.url
    if len(text) > 900:
        raise Refuse(400, "That's too long for a QR code.")
    import qrcode
    code = qrcode.QRCode(border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    code.add_data(text)
    code.make(fit=True)
    rows = code.get_matrix()
    n = len(rows)
    d = "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(rows) for x, on in enumerate(row) if on)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
           f'<path fill="#fff" d="M0 0h{n}v{n}H0z"/><path fill="#101a3a" d="{d}"/></svg>')
    h.send_bytes(svg.encode(), "image/svg+xml", cache="private, max-age=3600")


# ---------- changing files ----------

def mkdir(h, app):
    need(h, app, "edit")
    d = h.body_json()
    folder = "/".join(store.rel_parts(d.get("path")))
    name = store.clean_name(d.get("folder"))
    path = locate(h, app, f"{folder}/{name}", exists=False)
    if os.path.exists(path):
        raise Refuse(409, f"There's already something called {name} here.")
    os.makedirs(path)
    h.log("New folder", f"{folder}/{name}".strip("/"))
    changed(app, folder)
    h.send_json({"status": "ok", "name": name})


def rename(h, app):
    """Rename in place, or move when new_name holds a path."""
    need(h, app, "edit")
    d = h.body_json()
    old_rel, old = locate_item(h, app, {"path": d.get("path"), "name": d.get("old_name")})
    target = str(d.get("new_name") or "")
    moving = "/" in target or "to" in d
    if "to" in d:
        new_rel = "/".join([*store.rel_parts(d["to"]), old_rel.rpartition("/")[2]])
    elif moving:
        new_rel = "/".join(store.rel_parts(target))
    else:
        new_rel = "/".join(x for x in (parent(old_rel), store.clean_name(target)) if x)
    store.clean_name(new_rel.rpartition("/")[2])
    new = locate(h, app, new_rel, exists=False)
    if os.path.isdir(old) and (new + os.sep).lower().startswith((old + os.sep).lower()) and new.lower() != old.lower():
        raise Refuse(400, "A folder can't go inside itself.")
    if os.path.exists(new) and new.lower() != old.lower():
        raise Refuse(409, f"There's already something called {os.path.basename(new)} there.")
    os.makedirs(os.path.dirname(new), exist_ok=True)
    os.rename(old, new)
    _move_comments(old_rel, new_rel)
    h.log("Move" if moving else "Rename", f"{old_rel} -> {new_rel}")
    changed(app, parent(old_rel), parent(new_rel))
    h.send_json({"status": "ok", "path": new_rel})


def copy(h, app):
    need(h, app, "edit")
    d = h.body_json()
    to = "/".join(store.rel_parts(d.get("to")))
    folder = locate(h, app, to)
    for item in d.get("items", []):
        rel, src = locate_item(h, app, item)
        if os.path.isdir(src) and (folder + os.sep).lower().startswith((src + os.sep).lower()):
            raise Refuse(400, "A folder can't be copied inside itself.")
        dest = os.path.join(folder, store.free_name(folder, os.path.basename(src)))
        (shutil.copytree if os.path.isdir(src) else shutil.copy2)(src, dest)
        h.log("Copy", f"{rel} -> {to or 'Home'}")
    changed(app, to)
    h.send_json({"status": "ok"})


def save_text(h, app):
    """Save a text or JSON file. Refuses to overwrite a newer version."""
    need(h, app, "edit")
    d = h.body_json()
    rel = "/".join(store.rel_parts(d.get("filename")))
    if not rel:
        raise Refuse(400, "The file needs a name.")
    store.clean_name(rel.rpartition("/")[2])
    path = locate(h, app, rel, exists=False)
    content = d.get("content")
    if d.get("raw"):
        if not isinstance(content, str):
            raise Refuse(400, "The text is missing.")
    else:
        content = json.dumps(content, indent=4, ensure_ascii=False)
    known = d.get("mtime")
    if os.path.exists(path):
        if d.get("new"):
            raise Refuse(409, "There's already a file with that name.")
        if known is not None and int(os.path.getmtime(path)) != int(known):
            raise Refuse(409, "Someone else saved this file while you were editing.")
    store.write_atomic(path, content)
    h.log("Save", rel)
    changed(app, parent(rel))
    h.send_json({"status": "ok", "mtime": int(os.path.getmtime(path))})


# ---------- the wash bucket (recycle bin) ----------

def _index(app):
    return os.path.join(app.bin, INDEX)


def _to_bin(h, app, rel, path):
    with store.lock_for(_index(app)):
        index = store.read_json(_index(app), {})
        binned = store.free_name(app.bin, time.strftime("%Y%m%d_%H%M%S_") + os.path.basename(path))
        shutil.move(path, os.path.join(app.bin, binned))
        index[binned] = rel
        store.write_json(_index(app), index)
    return binned


def delete(h, app):
    """Move one item, or a list of items, into the bin."""
    need(h, app, "delete")
    d = h.body_json()
    done = []
    for item in d.get("items") or [d]:
        rel, path = locate_item(h, app, item)
        done.append({"name": _to_bin(h, app, rel, path), "path": rel})
        h.log("Delete", rel)
    changed(app, *(parent(x["path"]) for x in done))
    h.send_json({"status": "ok", "binned": done})


def bin_list(h, app):
    index, rows = store.read_json(_index(app), {}), []
    with os.scandir(app.bin) as it:
        for entry in it:
            row = None if entry.name == INDEX or entry.name.startswith(".tmp-") else describe(entry)
            if row:
                row["label"] = entry.name[16:] if re.match(r"\d{8}_\d{6}_", entry.name) else entry.name
                row["from"] = index.get(entry.name, row["label"])
                try:
                    row["mtime"] = int(time.mktime(time.strptime(entry.name[:15], "%Y%m%d_%H%M%S")))
                except (ValueError, OverflowError):
                    pass
                rows.append(row)
    rows.sort(key=lambda r: r["mtime"], reverse=True)
    h.send_json(rows)


def _binned(app, name):
    if not isinstance(name, str) or name == INDEX or store.rel_parts(name) != [name]:
        raise Refuse(400, "That isn't in the bin.")
    path = os.path.join(app.bin, name)
    if not os.path.lexists(path):
        raise Refuse(404, "That isn't in the bin any more.")
    return path


def restore(h, app):
    need(h, app, "delete")
    d = h.body_json()
    out = []
    with store.lock_for(_index(app)):
        index = store.read_json(_index(app), {})
        for name in d.get("names") or [d.get("name")]:
            src = _binned(app, name)
            label = name[16:] if re.match(r"\d{8}_\d{6}_", name) else name
            rel = index.get(name, label)
            folder = store.resolve(app.root, parent(rel))
            os.makedirs(folder, exist_ok=True)
            final = store.free_name(folder, os.path.basename(rel))
            shutil.move(src, os.path.join(folder, final))
            index.pop(name, None)
            out.append("/".join(x for x in (parent(rel), final) if x))
            h.log("Restore", out[-1])
        store.write_json(_index(app), index)
    changed(app, *(parent(x) for x in out))
    h.send_json({"status": "ok", "restored": out})


def purge(h, app):
    """Erase for good: one item, or everything with all=true."""
    need(h, app, "purge")
    d = h.body_json()
    with store.lock_for(_index(app)):
        index = store.read_json(_index(app), {})
        names = [e for e in os.listdir(app.bin) if e != INDEX] if d.get("all") is True else [d.get("name")]
        for name in names:
            path = _binned(app, name)
            if os.path.isdir(path) and not os.path.islink(path):
                shutil.rmtree(path)
            else:
                os.remove(path)
            index.pop(name, None)
        store.write_json(_index(app), index)
    h.log("Erase", "Emptied the bin" if d.get("all") is True else names[0])
    h.send_json({"status": "ok"})


# ---------- moving bytes ----------

def _finish_upload(h, app, tmp, folder_rel, name):
    folder = locate(h, app, folder_rel, exists=False)
    os.makedirs(folder, exist_ok=True)
    with store.lock_for(folder):
        final = store.free_name(folder, name)
        shutil.move(tmp, os.path.join(folder, final))
    h.log("Upload", f"{folder_rel}/{final}".strip("/"))
    changed(app, folder_rel)
    return final


def _size_ok(app, size):
    cap = app.config["max_upload_mb"] * 1024 * 1024
    if cap and size > cap:
        raise Refuse(413, f"The limit here is {app.config['max_upload_mb']} MB per file.")
    if size > shutil.disk_usage(app.root).free - 50 * 1024 * 1024:
        raise Refuse(507, "The tank is full: there isn't enough disk space for this file.")


def upload_chunk(h, app):
    """Resumable upload. Send pieces with offset; ask with no body to learn where to resume."""
    need(h, app, "upload")
    part_id, folder = h.q("id"), "/".join(store.rel_parts(h.q("path")))
    if not PART_ID.fullmatch(part_id):
        raise Refuse(400, "The upload has no valid id.")
    # Keep the folders of a dropped folder: name may be "Trip/day1/a.jpg"
    parts = [store.clean_name(p) for p in store.rel_parts(h.q("name"))]
    if not parts:
        raise Refuse(400, "The file needs a name.")
    folder = "/".join(x for x in (folder, *parts[:-1]) if x)
    locate(h, app, folder, exists=False)
    try:
        total, offset = int(h.q("total")), int(h.q("offset") or 0)
    except ValueError:
        raise Refuse(400, "The upload has no size.") from None
    tmp = os.path.join(config.DATA_DIR, "parts", part_id + ".part")
    os.makedirs(os.path.dirname(tmp), exist_ok=True)
    with store.lock_for(tmp):
        have = os.path.getsize(tmp) if os.path.exists(tmp) else 0
        if h.q("ask"):
            h.send_json({"have": min(have, total)})
            return
        if have != offset:
            h.send_json({"have": have, "done": False}, 409)
            return
        size = h.body_length()
        if offset + size > total:
            raise Refuse(400, "The upload is bigger than it said.")
        if offset == 0:
            _size_ok(app, total)
        with open(tmp, "ab") as f:
            left = size
            while left:
                block = h.rfile.read(min(262144, left))
                if not block:
                    break
                f.write(block)
                left -= len(block)
        h.body_read = True
        have = os.path.getsize(tmp)
        neighbours.touch(h.ip, received=size - left)
        if have < total:
            h.send_json({"have": have, "done": False})
            return
        final = _finish_upload(h, app, tmp, folder, parts[-1])
    h.send_json({"have": total, "done": True, "name": final, "path": folder})


def upload_form(h, app):
    """Plain multipart upload, for curl and scripts."""
    need(h, app, "upload")
    folder = "/".join(store.rel_parts(h.q("path")))
    locate(h, app, folder, exists=False)
    _size_ok(app, h.body_length())
    saved = []
    try:
        for name, tmp in parse_multipart(h.rfile, h.headers.get("Content-Type", ""), h.body_length()):
            try:
                saved.append(_finish_upload(h, app, tmp, folder, store.clean_name(re.split(r"[\\/]", name)[-1])))
            finally:
                if os.path.exists(tmp):
                    os.remove(tmp)
    except ValueError as e:
        raise Refuse(400, str(e)) from None
    h.body_read = True
    h.send_json({"status": "ok", "saved": saved})


def parse_multipart(stream, content_type, length):
    """Yield (filename, temp file path) for each file, without holding it in memory."""
    m = re.search(r'boundary="?([^";]+)"?', content_type)
    if not m:
        raise ValueError("This isn't a file upload form.")
    mark = b"\r\n--" + m.group(1).strip().encode()
    left, buf = length, b"\r\n"

    def more():
        nonlocal left, buf
        block = stream.read(min(262144, left)) if left else b""
        left -= len(block)
        buf += block
        return bool(block)

    while mark not in buf:
        if not more():
            return
    buf = buf.split(mark, 1)[1]
    while True:
        while len(buf) < 2 and more():
            pass
        if buf[:2] != b"\r\n":
            while left and more():
                buf = b""
            return
        while b"\r\n\r\n" not in buf:
            if len(buf) > 65536 or not more():
                raise ValueError("The upload was cut short.")
        head, buf = buf.split(b"\r\n\r\n", 1)
        found = re.search(r'filename="((?:[^"\\]|\\.)*)"', head.decode("utf-8", "replace"))
        fd, tmp = tempfile.mkstemp(prefix="sajilo-")
        ok = False
        try:
            with os.fdopen(fd, "wb") as out:
                while mark not in buf:
                    keep = len(mark)
                    out.write(buf[:-keep])
                    buf = buf[-keep:]
                    if not more():
                        raise ValueError("The upload was cut short.")
                body, buf = buf.split(mark, 1)
                out.write(body)
            ok = bool(found and found.group(1))
            if ok:
                yield found.group(1).replace('\\"', '"'), tmp
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)


def zip_items(h, app):
    if h.command == "POST":
        d = h.body_json()
        items, filename = d.get("items") or [], d.get("filename") or "sajilocloud.zip"
    else:
        rel = "/".join(store.rel_parts(h.q("path")))
        items = [{"path": parent(rel), "name": rel.rpartition("/")[2]}] if rel else [{"path": "", "name": ""}]
        filename = f"{rel.rpartition('/')[2] or 'Home'}.zip"
    chosen = []
    for item in items:
        rel = "/".join([*store.rel_parts(item.get("path")), *store.rel_parts(item.get("name"))])
        chosen.append((rel, locate(h, app, rel)))
    if not chosen:
        raise Refuse(400, "Pick something to download first.")
    h.close_connection = True
    h.send_response(200)
    h.send_header("Content-Type", "application/zip")
    h.send_header("Content-Disposition", h.attachment(filename))
    h.send_header("Connection", "close")
    h.end_headers()
    with zipfile.ZipFile(h.wfile, "w", zipfile.ZIP_DEFLATED, compresslevel=1, strict_timestamps=False) as zf:
        used = set()
        for rel, path in chosen:
            base = rel.rpartition("/")[2]
            while base in used:
                base = "_" + base
            used.add(base)
            if os.path.isfile(path):
                zf.write(path, base)
                continue
            for here, root, dirs, files in _walk(h, app, path, rel):
                inside = here[len(rel):].strip("/")
                arc = "/".join(x for x in (base, inside) if x)
                if arc and not files and not dirs:
                    zf.writestr(arc + "/", b"")
                for f in files:
                    try:
                        zf.write(os.path.join(root, f), f"{arc}/{f}".strip("/"))
                    except OSError:
                        continue


# ---------- talk, links, chores ----------

def _comments_file():
    return os.path.join(config.DATA_DIR, "comments.json")


def _move_comments(old, new):
    with store.lock_for(_comments_file()):
        data = store.read_json(_comments_file(), {})
        hits = [k for k in data if k == old or k.startswith(old + "/")]
        for k in hits:
            data[new + k[len(old):]] = data.pop(k)
        if hits:
            store.write_json(_comments_file(), data)


def comments_get(h, app):
    rel = "/".join(store.rel_parts(h.q("path")))
    locate(h, app, rel)
    h.send_json(store.read_json(_comments_file(), {}).get(rel, []))


def comments_add(h, app):
    d = h.body_json()
    rel = "/".join(store.rel_parts(d.get("path")))
    text = str(d.get("text") or "").strip()[:2000]
    if not rel or not text:
        raise Refuse(400, "Write something first.")
    locate(h, app, rel)
    with store.lock_for(_comments_file()):
        data = store.read_json(_comments_file(), {})
        data.setdefault(rel, []).append({"text": text, "author": str(d.get("author") or h.who() or "Neighbour")[:40],
                                         "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")})
        store.write_json(_comments_file(), data)
        rows = data[rel]
    h.send_json(rows)


def _links_file(app):
    return os.path.join(app.root, "useful-info", "PortalData.json")


def links_get(h, app):
    data = store.read_json(_links_file(app), {})
    h.send_json(data if isinstance(data, dict) and isinstance(data.get("links"), list) else {"links": []})


def links_save(h, app):
    need(h, app, "edit")
    d = h.body_json()
    links = (d.get("content") or d).get("links") if isinstance(d.get("content") or d, dict) else None
    if not isinstance(links, list) or not all(isinstance(x, dict) for x in links):
        raise Refuse(400, "That isn't a list of links.")
    with store.lock_for(_links_file(app)):
        store.write_json(_links_file(app), {"links": links})
    app.hub.notify({"type": "links"})
    h.send_json({"status": "ok"})


def _chores_file():
    return os.path.join(config.DATA_DIR, "chores.json")


def chores_get(h, app):
    h.send_json(store.read_json(_chores_file(), []))


def chores_change(h, app):
    """One change at a time, so two people ticking chores never undo each other."""
    need(h, app, "edit")
    d = h.body_json()
    op, cid = d.get("op"), str(d.get("id") or "")[:40]
    with store.lock_for(_chores_file()):
        rows = store.read_json(_chores_file(), [])
        row = next((r for r in rows if r["id"] == cid), None)
        if op == "add":
            text = str(d.get("text") or "").strip()[:300]
            if not text or not cid or row:
                raise Refuse(400, "Write the chore first.")
            rows.insert(0, {"id": cid, "text": text, "done": bool(d.get("done")), "by": h.who() or "Neighbour",
                            "who": str(d.get("who") or "")[:40], "due": d.get("due") if isinstance(d.get("due"), (int, float)) else None,
                            "made": int(time.time())})
        elif op == "clear":
            rows = [r for r in rows if not r["done"]]
        elif not row:
            raise Refuse(404, "Someone already removed that chore.")
        elif op == "remove":
            rows.remove(row)
        elif op == "edit":
            if "text" in d and str(d["text"]).strip():
                row["text"] = str(d["text"]).strip()[:300]
            if "done" in d:
                row["done"] = bool(d["done"])
                row["done_by"] = (h.who() or "Neighbour") if row["done"] else ""
            if "who" in d:
                row["who"] = str(d["who"] or "")[:40]
            if "due" in d:
                row["due"] = d["due"] if isinstance(d["due"], (int, float)) else None
        else:
            raise Refuse(400, "Unknown change.")
        store.write_json(_chores_file(), rows[:1000])
    app.hub.notify({"type": "chores"})
    h.send_json(rows)


# ---------- the owner ----------

def login(h, app):
    token = app.login(h.ip, str(h.body_json().get("key") or ""))
    if token is None:
        raise Refuse(429, "Too many tries. Wait a minute, then try again.")
    if not token:
        h.log("Wrong admin key", "")
        raise Refuse(403, "That key doesn't fit.")
    h.log("Admin sign in", "")
    secure = "; Secure" if app.secure else ""
    h.send_json({"status": "ok"}, headers={"Set-Cookie": f"sajilo_admin={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200{secure}"})


def logout(h, app):
    app.sessions.pop(h.admin_token(), None)
    h.send_json({"status": "ok"}, headers={"Set-Cookie": "sajilo_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"})


def neighbours_get(h, app):
    h.send_json(neighbours.listing(h.is_admin()))


def neighbours_block(h, app):
    if not h.is_admin():
        raise Refuse(403, "Only the admin can lock a device out.")
    d = h.body_json()
    ip = str(d.get("ip") or "")
    if ip in app.own_ips or ip == h.ip:
        raise Refuse(400, "You can't lock out the server or yourself.")
    if not re.fullmatch(r"[0-9a-fA-F.:]{3,45}", ip):
        raise Refuse(400, "That isn't a device address.")
    neighbours.set_blocked(ip, bool(d.get("blocked")))
    h.log("Lock out" if d.get("blocked") else "Let back in", ip)
    h.send_json({"status": "ok"})


def activity(h, app):
    rows = audit_logger.get_recent_activity(200)
    if not h.is_admin():
        rows = [{k: r.get(k, "") for k in ("timestamp", "action", "filename", "user")} for r in rows
                if not r.get("action", "").startswith(("Admin", "Wrong", "Lock", "Let"))
                and not app.is_hidden(r.get("filename", ""))][:100]
    h.send_json(rows)


GET = {"/api/info": info, "/api/list": list_folder, "/api/search": search, "/api/sysinfo": sysinfo,
       "/api/all_folders": all_folders, "/api/recycle_bin": bin_list, "/api/activity": activity,
       "/api/comments": comments_get, "/api/portal_data": links_get, "/api/zip": zip_items, "/api/thumb": thumb,
       "/api/qr": qr, "/api/chores": chores_get, "/api/neighbours": neighbours_get}
POST = {"/api/upload": upload_form, "/api/upload_chunk": upload_chunk, "/api/mkdir": mkdir, "/api/delete": delete,
        "/api/batch_delete": delete, "/api/rename": rename, "/api/copy": copy, "/api/save_json": save_text,
        "/api/zip": zip_items, "/api/restore": restore, "/api/purge": purge, "/api/comments": comments_add,
        "/api/portal_data": links_save, "/api/chores": chores_change, "/api/neighbours": neighbours_block,
        "/api/login": login, "/api/logout": logout}
