# Design

A local network is a line between houses. SajiloCloud draws it as one.

Every picture has to carry information. If it doesn't tell you something, it goes.

| On the roof | In the app |
|---|---|
| Rope | The header, the grid, scrollbars, progress |
| Peg | Selection, the current page, the pointer |
| Cloth | A file. Dye and hem show its kind. |
| Jhola | A folder. The number is what's inside. |
| Water tank | Disk, memory and processor |
| Lit window | A device that's here now |
| Wash bucket | Deleted things |
| Bedsheet | The shared drawing |
| Snapped rope | No connection. Pluck it. |

## Colour

| Name | Day | Night | Used for |
|---|---|---|---|
| Neel | `#2743d9` | `#9aabff` | The main action, selection, folders |
| Marigold | `#ffb21a` | `#ffc04a` | Music, drop targets |
| Rani | `#d8336d` | `#ff7fab` | Video, the text caret |
| Leaf | `#0b7f63` | `#57d3ae` | Done, switches, sheets |
| Brick | `#ab4a34` | `#a35341` | Houses, windows, PDFs |
| Rope and peg | `#b0864a`, `#ecc083` | `#c79c61`, `#d9a968` | Lines and pegs |

"Follow the sun" turns night on from 6 in the evening to 6 in the morning.

## Type

[Anek Latin](https://github.com/EkType/Anek) by Ek Type, a family made in India for many scripts. Headings are wide and heavy, text is regular width. The font file is part of the project and never comes from the internet.

## Motion and sound

Things swing from the peg, so they turn around their top edge. New cloths hang up, deleted ones fly to the wash bucket, or fall if it is out of sight. Scrolling makes wind. Sounds are made in the browser, with no audio files. Settings turns off each kind, and a device that asks for reduced motion gets a still line.

Shared motion lives in `web/css/motion.css`, and the moments that need timing in `web/js/motion.js`. To keep it light:

- Move things with `transform` and `opacity` only, and give what moves while scrolling its own layer.
- Don't drive motion through a CSS variable on a large parent. It restyles everything inside on each frame.
- Small living details, such as blinks and pecks, play in short bursts. Don't loop something that mostly stands still.
- Drawings rest while they're off screen (`.asleep`).
- Anything that loops or follows the scroll needs a line in the reduced motion block at the end of `motion.css`.

## Dialogs

Alerts, action sheets and sheets follow iPhone habits: a centred alert with side-by-side buttons, a sheet with a grabber you can pull down, and a separate Cancel. On a computer, actions open beside the pointer.

## Words

Short and plain. Say what happened and what to do next. Errors never blame the reader.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
