"""Settings for SajiloCloud.

Everything is read once at startup from config.json. Two environment variables
let you run a second copy (or the tests) without touching your real files:

    SAJILOCLOUD_CONFIG  path to another config.json
    SAJILOCLOUD_DATA    folder for logs, comments, thumbnails and partial uploads
"""
import json
import os
import secrets

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(BASE_DIR, "web")
SITE_DIR = os.path.join(BASE_DIR, "site")
CONFIG_FILE = os.environ.get("SAJILOCLOUD_CONFIG") or os.path.join(BASE_DIR, "config.json")
DATA_DIR = os.environ.get("SAJILOCLOUD_DATA") or os.path.join(BASE_DIR, "data")
VERSION = "2.0.0"

PLACEHOLDER_KEYS = {"", "CHANGE_THIS_TO_A_SECRET_KEY"}

DEFAULTS = {
    "admin_key": "",
    "port": 4142,
    "ws_port": 4143,
    "upload_root": "Home",
    "hidden_folders": [".recycle_bin", ".collaborative", "useful-info"],
    "aliases": ["sajilo"],
    "guests": {"upload": True, "edit": True, "delete": True, "purge": False},
    "max_upload_mb": 0,
    "cert_file": "",
    "key_file": "",
}


def _int(value, fallback, low, high):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return fallback
    return value if low <= value <= high else fallback


def load(path=CONFIG_FILE):
    """Return a complete, validated settings dict. Never raises on bad input."""
    data = {}
    problem = None
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8-sig") as f:
                data = json.load(f)
            if not isinstance(data, dict):
                raise ValueError("the file must hold one JSON object")
        except (OSError, ValueError) as e:
            problem = f"Could not read {os.path.basename(path)}: {e}. Using the default settings."
            data = {}

    cfg = {**DEFAULTS, **data}
    cfg["guests"] = {**DEFAULTS["guests"], **(data.get("guests") if isinstance(data.get("guests"), dict) else {})}
    cfg["port"] = _int(cfg["port"], DEFAULTS["port"], 1, 65535)
    cfg["ws_port"] = _int(cfg["ws_port"], DEFAULTS["ws_port"], 1, 65535)
    cfg["max_upload_mb"] = _int(cfg["max_upload_mb"], 0, 0, 10 ** 9)
    for key in ("hidden_folders", "aliases"):
        cfg[key] = [str(x) for x in cfg[key]] if isinstance(cfg[key], list) else list(DEFAULTS[key])
    cfg["admin_key"] = str(cfg["admin_key"] or "")
    cfg["key_is_temporary"] = cfg["admin_key"] in PLACEHOLDER_KEYS
    if cfg["key_is_temporary"]:
        # No known default key: an unset key becomes a random one for this run.
        cfg["admin_key"] = secrets.token_hex(4)
    root = str(cfg["upload_root"])
    cfg["upload_root"] = os.path.abspath(root if os.path.isabs(root) else os.path.join(BASE_DIR, root))
    cfg["problem"] = problem
    return cfg
