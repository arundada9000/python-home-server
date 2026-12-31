"""The activity log: who did what, newest first."""
import os
import time

import config
import store

LOG_FILE = os.path.join(config.DATA_DIR, "activity_log.json")
KEEP = 500


def log_activity(action, detail, ip="", who=""):
    entry = {
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "action": action,
        "filename": str(detail)[:300],
        "ip": ip,
        "user": str(who or "Someone")[:40],
    }
    try:
        with store.lock_for(LOG_FILE):
            logs = store.read_json(LOG_FILE, [])
            logs = logs if isinstance(logs, list) else []
            store.write_json(LOG_FILE, [entry, *logs][:KEEP])
    except OSError as e:
        print(f"Could not write the activity log: {e}")


def get_recent_activity(limit=100):
    logs = store.read_json(LOG_FILE, [])
    return logs[:limit] if isinstance(logs, list) else []
