title: Your first home server, for people who have never made one
description: From nothing to a photo moving between your phone and your computer. Every click is explained, and no experience is needed.
date: 2027-01-01
cloth: folder
start: 1
answer: You need one Windows, Mac or Linux computer and a phone on the same Wi-Fi. Install Python, download SajiloCloud, install its four helper packages, then start it. Your phone opens it by scanning a QR code. It takes about fifteen minutes, and only once.

A server sounds like a cold room full of blinking lights. It's only a computer that answers when another device asks it for something. Yours can be the laptop you're reading this on.

Only one computer needs setting up. Phones, tablets and other laptops just open a web page.

## Before you begin

- A computer that can stay on while people use it.
- A phone on the same Wi-Fi as that computer.
- Permission to use SajiloCloud. It isn't free software, so [write to Arun](mailto:arunneupane0000@gmail.com) first and say what you'd like to use it for.

## 1. Install Python

Python is the language SajiloCloud is written in. Your computer needs it to run the program.

1. Go to [python.org](https://www.python.org/downloads/) and press the big download button.
2. Open the file you downloaded.
3. On Windows, tick **Add Python to PATH** at the bottom of the first window. This is the step most people miss.
4. Press **Install Now** and wait for it to finish.

## 2. Download SajiloCloud

1. Open the [project page](https://github.com/arundada9000/python-home-server).
2. Press the green **Code** button, then **Download ZIP**.
3. Right-click the downloaded file and choose **Extract All**. Put it somewhere you'll find again, such as Documents.

## 3. Install the helper packages

Open the extracted folder until you can see a file called `server.py`. Right-click an empty part of the folder and choose **Open in Terminal**. A window with text appears. Type this and press Enter:

```
pip install -r requirements.txt
```

Lines scroll past for a minute. That's normal. This is the only step that needs the internet.

## 4. Start it

On Windows, double-click **Start App** in the same folder. A small window opens with a button that says "Put it on the line". Press it. When a window in the little town lights up, your server is running.

On a Mac or Linux, type `python3 server.py` in the terminal instead.

If Windows asks about network access, tick **Private networks** and allow it. If you say no, your phone won't be able to connect.

## 5. Open it on your phone

The small window shows an address like `http://192.168.1.67:4142`. Type it into your phone's browser exactly, including `http://`.

Typing it once is enough. Press "Open it" on the computer, go to **Roof**, and there's a QR code other phones can scan with the camera.

## 6. Move your first photo

1. On the phone, press the blue basket at the bottom.
2. Choose **Choose files**, then pick a photo.
3. Look at the computer. The photo is already hanging there.

That's the whole idea. It works the other way too, and with any kind of file.

## Where are my files, really?

In a folder called `Home`, next to `server.py`. They're ordinary files. Anything you copy into that folder shows up in the app, and anything you upload lands there.

## Turning it off

Press "Take it down" in the small window. Nobody can reach your files while it's off, and nothing is lost. Closing the small window doesn't stop the server.

## What to read next

If you're going to share this with other people, read [what guests can do and what the admin can do](/blog/admin-and-guests/). If a word confused you, [here it is in plain language](/blog/words-explained/). If the phone won't connect, [this checklist](/blog/phone-cant-open-the-server/) finds the reason.
