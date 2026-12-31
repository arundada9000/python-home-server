title: Send files between a phone and a computer over Wi-Fi, with no internet
description: Four ways to move files across your own Wi-Fi when there is no cable and no connection, what each one is good at, and the one setting that usually breaks them.
date: 2027-01-01
cloth: image
answer: Yes, you can. Wi-Fi and the internet are separate things. Two devices joined to the same router can send files straight to each other even when the router has no internet connection at all. You need one of them to run something that serves files, such as Windows file sharing, a quick Python web server, or an app like SajiloCloud.

People say "the Wi-Fi is down" when they mean the internet is down. Most of the time the Wi-Fi is fine. Your phone, your laptop and your router are still talking to each other. They just can't reach anything outside the house.

That matters, because a 2 GB video does not need to visit a data centre to move three metres. Inside the house it travels at the speed of your router, and it costs no data.

## Check that both devices share a network

On the computer, open a terminal and run `ipconfig` on Windows, or `ip addr` on Linux. Look for an address such as `192.168.1.67`. On the phone, open the details of the Wi-Fi network you're on. If the first three numbers match, they can see each other.

A phone on mobile data can't. Neither can a phone on the router's guest network, which exists to keep visitors away from your machines.

## Four ways that work

### Windows file sharing

Right-click a folder, open Properties, then Sharing. It's built in, and it's good between two Windows computers. Phones need a file manager that speaks SMB, and the permission screens confuse nearly everybody the first time.

### A one-line Python server

If Python is installed, open a terminal in the folder you want to share:

```
python -m http.server 8000
```

Then open `http://192.168.1.67:8000` on the phone, with your own address. It's quick, but it only goes one way. The phone can download and can't upload. Anyone on the network can read the whole folder until you press Ctrl C.

### Your phone's own sharing

AirDrop and Quick Share move a file between two nearby devices of the right brands. They're excellent when both people have them. They don't give you a shared place that stays there tomorrow.

### A small home server

This is what SajiloCloud does. One computer runs it. Every other device opens an address in its browser, with nothing to install, and gets a shared line of files it can add to, download from and search. Large uploads continue from where they stopped if the Wi-Fi drops.

## When the phone can't open the page

Nine times out of ten it's the firewall on the computer. Windows asks once whether Python may use the network. If someone pressed Cancel that day, the door has been shut since.

The [connection checklist](/blog/phone-cant-open-the-server/) goes through it in order, starting with the quickest checks.
