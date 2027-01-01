# Running

## Start

- `python server.py` in a terminal, or
- double-click `start_server.bat`, or
- double-click `Start App.bat` for the [control panel](CONTROL-PANEL.md).

Version 1 needed two programs. Now `server.py` does everything. `start_servers.bat` still works, and runs the same thing.

It prints something like this:

```text
SajiloCloud 2.0.0 is on the line.
  This computer:  http://localhost:4142
  Same Wi-Fi:     http://192.168.1.67:4142
```

## Stop

Press <kbd>Ctrl</kbd> <kbd>C</kbd> in its window, or use the control panel. Drawings and the note are saved as people work.

## Start with Windows

Press <kbd>Win</kbd> <kbd>R</kbd>, type `shell:startup`, and put a shortcut to `start_server.bat` in the folder that opens. It starts when you sign in.

## Two copies at once

Give the second copy its own folders and ports:

```bash
SAJILOCLOUD_CONFIG=/path/second.json SAJILOCLOUD_DATA=/path/data2 python server.py
```

In `second.json`, set a different `port`, `ws_port` and `upload_root`.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
