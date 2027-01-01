# Installation

## What you need

- Python 3.9 or newer.
- A router or hotspot that connects your devices. The internet is only needed to install.
- Written permission to use SajiloCloud. See [LICENSE](../LICENSE).

It's built on Windows 11. The automated tests also run on Ubuntu. macOS should work and isn't tested.

## Windows

1. Install Python from [python.org](https://www.python.org) and tick **Add Python to PATH**.
2. Open PowerShell in the folder you want it in:

   ```powershell
   git clone https://github.com/arundada9000/python-home-server.git
   cd python-home-server
   pip install -r requirements.txt
   ```

3. Double-click `Start App.bat`, or run `python server.py`.
4. When the firewall asks, allow **Private networks**.

## Linux and macOS

```bash
git clone https://github.com/arundada9000/python-home-server.git
cd python-home-server
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python server.py
```

The control panel also needs Tk. On Debian and Ubuntu, that's `sudo apt install python3-tk`.

## The packages

| Package | Used for | Without it |
|---|---|---|
| `websockets` | The note, the sheet, throwing, who's here | Files still work, and live tools are off |
| `qrcode[pil]` | QR codes and photo previews | The rest works |
| `psutil` | Memory and processor tanks, the control panel | Needed by the control panel |
| `zeroconf` | Names such as `sajilo.local` | Numeric addresses still work |

## Updating

```bash
git pull
pip install -r requirements.txt
```

Your files, `config.json` and the `data` folder aren't touched. Coming from version 1, change your `admin_key`, because that version could leak it.

## Removing it

Delete the folder. Move your files out of `Home` first. Nothing is installed anywhere else.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
