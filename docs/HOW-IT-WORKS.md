# How it works

```text
 phone, laptop, tablet
        |
        |  HTTP  :4142   pages, files, API
        |  WS    :4143   who's here, sheet, note, throwing
        v
   server.py  (one process)
     |- api_handlers.py       every /api/ request
     |- websocket_server.py   the live hub, in its own thread
     |- store.py              safe paths, locks, atomic writes
     |- neighbours.py         devices and the block list
     |- audit_logger.py       the last 500 changes
     '- dns_service.py        .local names
        |
   Home/   your files          data/   chores, note, sheet, logs
```

## Files

Every path from a visitor goes through `store.resolve`, which refuses anything that would leave the shared folder, including `..`, drive letters, Windows device names and links that point outside. Shared files are served under `/files/`. The app's own code comes from `web/`, and nothing else in the project folder can be reached.

Uploaded web pages open in a sandbox, so a page someone uploads can't act as the app.

## Uploads

The browser cuts a file into 4 MB pieces and sends each with its position. The server keeps an unfinished file in `data/parts` and answers with how much it has. After a break the browser asks, and continues from there. A finished file is moved into place in one step, under a free name if the name is taken.

## Live tools

One WebSocket per tab. [Live tools](COLLABORATIVE.md) has the details.

## The page

Plain ES modules, loaded as needed. `app.js` is the frame and the router. Each room is a file in `web/js/views`. All text is added as text, never as HTML, and a strict content policy blocks outside code.

`sw.js` keeps a copy of the app, never your files, so it can open and explain itself when the server is off.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
