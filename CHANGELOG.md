# Changelog

What changed in SajiloCloud. The newest version is first. Version numbers follow [Semantic Versioning](https://semver.org).

## [2.1.0] - 2027-01-01

### Added

- Movement everywhere. Cloths hang up one by one, deleted ones fly to the wash bucket, thrown ones cross the screen, and night spreads out from the sky.
- The drawings act out what's happening: birds leave when you come close, the bucket sloshes, the kite flies, and the cat answers.
- On the website, ropes draw themselves as you scroll and pages slide along the line.
- Guides for beginners, and one on what guests and the admin can each do.
- A way home from every page of the website.

### Changed

- Scrolling a folder takes far less graphics work, because each cloth now moves on its own layer.

## [2.0.0] - 2027-01-01

The whole app was rebuilt around one idea: a local network is a washing line between houses.

### Security

Update if you ran version 1, and change your admin key.

- Fixed: anyone could download `config.json`, with the admin key, and the program's code.
- Fixed: a specially written address could read any file on the drive.
- Fixed: erasing and listing could reach outside the shared folder.
- Fixed: another website could change your files through your browser.
- Uploaded web pages now open in a sandbox.
- There's no built-in admin key any more. Without one of your own, a new key is made each run.

### Added

- A new interface with day and night skies, drawn illustrations, sounds, vibration, wind, and a peg for a pointer. Each can be turned off.
- Uploads in pieces that continue after the connection drops, and whole-folder uploads.
- Throw a file or message to one person.
- A shared note where several people can type at once, and a shared sheet that's saved.
- Shared chores with reminders. Tasks from the old To-do page can be brought over.
- Search across every folder, and a find box that also runs actions.
- Undo for deleting and moving, and restoring to the original folder.
- A rope you can pull to get back to the top. Short tugs wind the page up, and a long one takes you all the way.
- Press and hold, swipe, pull to refresh, pinch, drag and drop, right-click menus and keyboard shortcuts.
- A photo, video, music and PDF viewer, and a text, code and Markdown editor that works offline.
- The Roof page: who's here, disk, memory, recent changes, and locking a device out.
- Settings for what guests may do, a size limit, and HTTPS.
- Installing as an app, with an offline page, plus drawn pages for errors and missing files.
- A website with a guide, fourteen articles, and developer, privacy and terms pages.
- Automated tests for files, security, live tools and pages.

### Changed

- One program does everything. `websocket_server.py` no longer runs by itself.
- Nothing loads from the internet any more. The Monaco editor was replaced by a small built-in one.
- Erasing for good needs the admin key, unless you allow guests to do it.
- The control panel was redrawn. It only stops a server it started.
- Shared files moved to `/files/`. Old links still work.
- Python 3.9 is the oldest supported version.

### Fixed

- The server crashed at startup when its output wasn't a modern terminal, for example from the control panel.
- Drawings disappeared when everyone left.
- Two people typing in the note overwrote each other.
- Restored files always went to the top folder.
- Seeking in a video loaded the whole file into memory.
- The Dependabot file had broken indentation, so it never ran.

### Removed

- `temp_handler.py` and `repro_mdns.py`, which nothing used.
- `Home/Dashboard.json` from the repository. It held personal links.

## [1.0.0] - 2025-09-30

### Added
- Initial public repository release of SajiloCloud.
- Complete documentation suite under `docs/`:
 - Dummy-proof quickstart, installation, and running guides
 - Networking & `.local` domains guide
 - Full configuration and API references
 - Deployment, troubleshooting, FAQ, and developer guides
- Community health files: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`.
- GitHub templates: bug report, feature request, pull request.
- CI workflow (Python syntax check + dependency sanity).
- `requirements.txt` dependency manifest and `config.json.example`.
- Proprietary license declaration.

### Fixed
- `start_server.bat` previously hardcoded `cd /d E:\Server`; now resolves to the
 script's own directory (`%~dp0`) so it works from any clone location.
- `start_server.bat` and `start_servers.bat` now show a friendly error and exit
 when Python is not installed or not on `PATH`.
- `.gitignore`: corrected `!data/.geetkeep` -> `!data/.gitkeep`.
- `.gitignore`: `Home/server-icons/` (file-type icons) now tracked instead of ignored.
- `.gitignore`: virtual environments and editor backup files are now ignored.
- File uploads no longer depend on the `cgi` module (removed in Python 3.13).
 A streaming multipart parser replaces `cgi.FieldStorage`, so the server now
 runs on Python 3.7 through 3.14+.
