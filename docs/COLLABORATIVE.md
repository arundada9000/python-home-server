# Live tools

The sheet, the note, throwing and the lit windows use one WebSocket on port 4143. It's part of `server.py`.

## The note

Each change is a list of steps: a positive number keeps letters, a negative number removes them, and text inserts it. `[5, "rice ", -3]` keeps five letters, adds "rice " and removes three.

The server holds a numbered history. When a change arrives based on an older number, the server adjusts it for everything that came after, applies it, and sends the adjusted change to everyone else. Browsers do the same with changes they haven't sent yet. When two people insert at the same place, the change the server got first goes first.

`textops.py` and `web/js/textops.js` are the same algorithm. Tests compare 20,000 random pairs of edits.

## The sheet

The sheet is always 1600 by 1000 units, so it looks the same on a phone and a wide screen. Each stroke is sent when the finger lifts. Undo removes your own last stroke. Pointers are sent about twenty times a second and never stored.

## Throwing

A throw goes to one open tab. If that person just left, the sender is told. Nothing is saved.

## Limits

Messages larger than the server allows are refused, and so are tools, colours and sizes it doesn't know. Work is saved to `data/` a moment after each change, and when the server stops.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
