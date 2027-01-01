# Quickstart

1. Install [Python 3.9 or newer](https://www.python.org). On Windows, tick **Add Python to PATH**.
2. Get the code and its four packages:

   ```bash
   git clone https://github.com/arundada9000/python-home-server.git
   cd python-home-server
   pip install -r requirements.txt
   ```

3. Start it:

   ```bash
   python server.py
   ```

4. Scan the QR code with a phone on the same Wi-Fi. If Windows asks about network access, allow **Private networks**.

The first visit shows a short tour. After that, press <kbd>?</kbd> on a computer, or open **More** on a phone, for help.

Your shared files live in the `Home` folder beside `server.py`. Put things there yourself and they appear on the line.

**Next:** copy `config.json.example` to `config.json` and choose your own `admin_key`. Until you do, a new key is made each time the server starts and shown in its window.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
