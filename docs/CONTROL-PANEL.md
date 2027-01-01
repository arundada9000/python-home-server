# Control panel

Double-click `Start App.bat`, or run `python server_control_panel.py`.

- **Put it on the line** starts the server with no extra window.
- **Take it down** stops it.
- **Open it** opens the app in your browser.
- **Copy address** copies the address other devices should use.

A window in the little town lights up while the server is running. Closing the panel leaves the server on. Open it again to stop it. <kbd>Enter</kbd> presses the main button and <kbd>Esc</kbd> closes the panel.

The panel only stops a server it started. If you started one in a terminal, it says the port is in use, and you stop it there.

What the server prints goes to `data/server.log`. If it stops by itself, the panel shows the last lines.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
