# Configuration

Settings live in `config.json` beside `server.py`. Copy `config.json.example` to start. Git ignores the real file, because it holds your admin key. Restart the server after a change.

If the file is missing or broken, the server uses the defaults and says so when it starts.

| Setting | Default | What it does |
|---|---|---|
| `admin_key` | none | Your admin password. Left empty or as the example text, a new key is made each run and printed in the server's window. |
| `port` | `4142` | The port people open. Use `80` to leave it out of the address. |
| `ws_port` | `4143` | The port for live tools. It must be different from `port`. |
| `upload_root` | `"Home"` | The shared folder. A full path such as `"E:/Family"` works. |
| `aliases` | `["sajilo"]` | Names announced as `name.local`. |
| `hidden_folders` | see below | Folder names only an admin can see or open. |
| `guests` | see below | What people without the admin key may do. |
| `max_upload_mb` | `0` | The largest file allowed. `0` means no limit. |
| `cert_file`, `key_file` | empty | Turn on HTTPS. See [Deployment](DEPLOYMENT.md). |

## What guests may do

```json
"guests": { "upload": true, "edit": true, "delete": true, "purge": false }
```

- `upload`: add files.
- `edit`: rename, move, copy, make folders, save text, and change links and chores.
- `delete`: put things in the wash bucket and take them out.
- `purge`: erase things for good.

An admin may always do all four. For a line people can only read, set all four to `false`.

## Hidden folders

Folders named here don't appear in lists, search or zip files, and can't be opened by address, unless you're signed in as admin. Names match at any depth.

## Other places

| Environment variable | What it changes |
|---|---|
| `SAJILOCLOUD_CONFIG` | Which settings file to read |
| `SAJILOCLOUD_DATA` | Where the activity list, chores, note and unfinished uploads are kept |

Theme, sounds, vibration and movement belong to each device. People change them in the app's own Settings.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
