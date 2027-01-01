<div align="center">

<img src="web/icons/icon.svg" width="96" alt="SajiloCloud logo: a cloud pegged to a washing line">

# SajiloCloud

**A washing line between your devices.**

Hang a file on it from your laptop and take it down on any phone in the house.<br>
It runs on your own computer, over your own Wi-Fi, with no account and no internet.

[![CI](https://github.com/arundada9000/python-home-server/actions/workflows/ci.yml/badge.svg)](https://github.com/arundada9000/python-home-server/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-2.0.0-2743d9)
![Python](https://img.shields.io/badge/python-3.9%2B-0b8a6b)
![License](https://img.shields.io/badge/license-proprietary-b5523a)

[Quickstart](docs/QUICKSTART.md) · [Guide](docs/README.md) · [Changelog](CHANGELOG.md) · [Made by Arun Neupane](https://arundada9000.vercel.app)

<img src="screenshots/app-day.png" alt="SajiloCloud: folders drawn as woven bags and files as cloths, pegged to ropes above a town">

</div>

> [!IMPORTANT]
> SajiloCloud is **not open source**. The code is public to read. Running, copying, changing or sharing it needs written permission from [Arun Neupane](mailto:arunneupane0000@gmail.com). See [LICENSE](LICENSE).

## What it does

One computer runs it. Everyone else on the Wi-Fi opens an address in a browser, with nothing to install.

- **Files.** Upload by dropping, pasting or choosing. Uploads continue where they stopped when the Wi-Fi drops. View photos, video, music and PDFs, and edit text, code and Markdown in the page.
- **Throwing.** Send a file or a message straight to one person's screen.
- **The sheet and the note.** Draw together, and type together. Two people writing at once both keep their words.
- **Chores** with reminders that ring on every open device.
- **Links** the house keeps needing, and a **command reference** for nine tools that works offline.
- **The wash bucket.** Deleted things wait there and go back to the folder they came from.
- **The roof.** See who's here, how full the disk is and what changed lately. An admin can lock a device out.

| Night | Throwing to one person |
|---|---|
| ![The same page at night](screenshots/app-night.png) | ![Choosing which neighbour to throw a file to](screenshots/throw.png) |
| **Drawing together** | **Looking at photos** |
| ![Several people drawing on one sheet](screenshots/board.png) | ![A photo open in the viewer](screenshots/viewer.png) |

<div align="center"><img src="screenshots/phone.png" width="760" alt="Files, the sheet and chores on a phone"></div>

## Start it

You need [Python 3.9 or newer](https://www.python.org) and [permission](LICENSE).

```bash
git clone https://github.com/arundada9000/python-home-server.git
cd python-home-server
pip install -r requirements.txt
python server.py
```

Scan the QR code it prints, or type the address it shows into a phone. On Windows you can double-click `Start App.bat` instead for a small window with a start button.

Then make the settings your own:

```bash
cp config.json.example config.json
```

Change `admin_key` to something long. Every setting is explained in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

## Keep it in the house

SajiloCloud has no user accounts. Everyone on your network can open what it shares, so use it on networks you trust and never forward its port to the internet. [SECURITY.md](SECURITY.md) says what it protects and what it doesn't.

If you ran version 1, update it and change your admin key. Version 1 could be made to hand out its own settings file.

## How it's built

Python's standard library serves the files, and [websockets](https://websockets.readthedocs.io) carries the live parts. The pages are plain JavaScript and CSS, with no framework, no build step and no requests to the internet. [How it works](docs/HOW-IT-WORKS.md) explains the parts, and [the design notes](docs/DESIGN.md) explain the pegs.

```bash
python -m unittest discover -s tests -t .   # the server
node tests/merge_check.mjs                   # two people typing at once
python tests/check_site.py                   # website links and the offline list
```

## The developer

**Arun Neupane** is a frontend developer and UI/UX designer from Butwal, living in Kirtipur, Kathmandu. He co-founded [Grooma](https://groomabooking.online) and [YourSarathi](https://yoursarathi.app), and likes to code till he doesn't like to code. (It never happens.)

[Portfolio](https://arundada9000.vercel.app) · [GitHub](https://github.com/arundada9000) · [LinkedIn](https://www.linkedin.com/in/arundada9000) · [X](https://x.com/arundada9000) · [Email](mailto:arunneupane0000@gmail.com)

© 2026 Arun Neupane. All rights reserved.
