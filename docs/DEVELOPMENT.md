# Development

Working on SajiloCloud needs permission first. See [CONTRIBUTING](../CONTRIBUTING.md).

## Run a safe copy

Never test on real files. Point a second copy at a scratch folder:

```json
{ "admin_key": "dev-only", "port": 4742, "ws_port": 4743, "upload_root": "C:/scratch/Home" }
```

```powershell
$env:SAJILOCLOUD_CONFIG = "C:/scratch/config.json"; $env:SAJILOCLOUD_DATA = "C:/scratch/data"; python server.py
```

There's no build step. Edit a file in `web/` and reload.

## The folders

| Folder | What's inside |
|---|---|
| `web/css/line.css` | Colours, type, dialogs and drawings, shared with the website |
| `web/css/app.css` | The app's own layout |
| `web/js/art.js` | Every illustration, drawn in code |
| `web/js/ui.js` | Alerts, sheets, menus, toasts. Never use browser dialogs. |
| `web/js/feel.js` | Sounds, vibration and wind |
| `web/js/views/` | One file for each room |
| `tools/site/` | Website pages and posts, in Markdown |
| `site/` | The built website. Don't edit it by hand. |
| `tests/` | Checks |

## Add a room

1. Make `web/js/views/garden.js` that exports `garden(el)`. Return a function that cleans up.
2. Add it to `ROOMS` in `web/js/app.js`.
3. Add its file to the list in `web/sw.js`. The site check fails if you forget.

## Write a post

Add a file to `tools/site/posts/`, starting with `title`, `description`, `date`, `cloth` and `answer` lines and then an empty line. Run `python tools/build_site.py`.

## Check your work

```bash
python -m unittest discover -s tests -t .
node tests/merge_check.mjs
python tests/check_site.py
```

## Before a release

Change `VERSION` in `config.py`, `version` in `pyproject.toml` and `CACHE` in `web/sw.js`, then write the changelog.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
