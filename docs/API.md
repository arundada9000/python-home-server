# API

The app uses this itself. Answers are JSON. Errors look like `{"error": "what went wrong"}` with a fitting status: `400` bad request, `403` not allowed, `404` not there, `409` conflict, `413` too large.

Paths are relative to the shared folder and use `/`. An empty path is the top.

**Names.** Send `X-Sajilo-Name`, URL-encoded, to say who you are in the activity list.
**Admin.** Send `X-Sajilo-Key`, or sign in with `/api/login`, which sets a cookie for twelve hours.
**Browsers.** Requests from other websites that change something are refused.

## Files

| Request | What it does |
|---|---|
| `GET /files/<path>` | The file. Supports ranges. `?download=1` downloads it. |
| `GET /api/list?path=` | `{path, items: [{name, is_dir, size, mtime, count}]}` |
| `GET /api/search?q=` | Matching names in every folder |
| `GET /api/all_folders` | Every folder path |
| `GET /api/thumb?path=` | A small preview of a picture |
| `GET /api/zip?path=` | A folder as a zip |
| `POST /api/zip` | `{items: [{path, name}], filename}` as a zip |
| `POST /api/mkdir` | `{path, folder}` |
| `POST /api/rename` | `{path, old_name, new_name}` to rename, or `{path, old_name, to}` to move |
| `POST /api/copy` | `{items: [{path, name}], to}` |
| `POST /api/save_json` | `{filename, content, raw, mtime, new}`. `raw` saves text as it is. `409` if the file changed after `mtime`. |
| `POST /api/upload` | Ordinary form upload, good for scripts |
| `POST /api/upload_chunk` | One piece. See below. |
| `GET`, `POST /api/comments` | Notes on a file: `?path=`, or `{path, text, author}` |

### Uploading in pieces

`POST /api/upload_chunk?id=&path=&name=&total=&offset=` with the bytes as the body. `id` is 8 to 64 lowercase letters and digits that you choose, the same for every piece of a file.

- Add `&ask=1` with no body to learn how much the server has: `{"have": 8388608}`.
- A wrong `offset` gets `409` with the right `have`.
- The last piece answers `{"done": true, "name": ..., "path": ...}`.

From a terminal, the form is simpler:

```bash
curl -F "path=Photos" -F "file=@cat.jpg" http://192.168.1.67:4142/api/upload
```

## The wash bucket

| Request | What it does |
|---|---|
| `POST /api/delete` | `{path, name}` or `{items: [...]}`. Answers with `binned` names for undo. |
| `GET /api/recycle_bin` | What's inside |
| `POST /api/restore` | `{names: [...]}`. Each goes back to its folder. |
| `POST /api/purge` | `{name}` or `{all: true}`. Erases for good. |

## The house

| Request | What it does |
|---|---|
| `GET /api/info` | Version, address, what you may do |
| `GET /api/sysinfo` | Disk, memory, processor |
| `GET /api/activity` | Recent changes |
| `GET /api/neighbours` | Devices. Addresses and amounts only for an admin. |
| `POST /api/neighbours` | `{ip, blocked}`, admin only |
| `GET /api/chores` | The list |
| `POST /api/chores` | `{op: "add"\|"edit"\|"remove"\|"clear", id, text, done, who, due}`. `due` is in seconds since 1970. |
| `GET`, `POST /api/portal_data` | `{links: [...]}` |
| `GET /api/qr?text=` | A QR code as SVG. With no text, the server's address. |
| `POST /api/login` | `{key}` |
| `POST /api/logout` | Signs out |

## Live messages

Connect to port 4143 and exchange JSON objects with a `type`.

| You send | Meaning |
|---|---|
| `iam {name, kind}` | Who you are |
| `room {room}` | `board`, `note` or empty |
| `stroke {stroke}`, `unstroke {id}`, `clear` | The sheet |
| `cursor {x, y}` | Your pointer, from 0 to 1 |
| `op {rev, ops}` | A change to the note |
| `throw {to, item}` | `item` is `{text}` or `{path, name, is_dir}` |
| `ping` | Keep the line open |

| You get | Meaning |
|---|---|
| `hello {id, color}`, `people {people}` | You, and everyone |
| `board {strokes}`, `stroke`, `unstroke`, `clear`, `cursor` | The sheet |
| `note {text, rev}`, `ack {rev}`, `op {ops, rev, name}` | The note |
| `catch {from, item}`, `throw_landed`, `throw_missed` | Throws |
| `files {folders}`, `links`, `chores` | Something changed, so fetch it again |

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
