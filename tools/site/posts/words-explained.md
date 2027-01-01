title: Server, port, IP address: the words, in plain language
description: Sixteen words you meet when you share files at home, each explained in a sentence or two with something from a real house.
date: 2027-01-01
cloth: text
start: 3
answer: A server is a computer that answers requests. An IP address is its house number on your Wi-Fi, and a port is the door to knock on. So http://192.168.1.67:4142 means "go to house 192.168.1.67 and knock on door 4142".

You don't need these to use SajiloCloud. You need them when something goes wrong and the instructions assume you already know.

## The place

**Network.** All the devices joined to one router. Think of a street.

**Router.** The box with the lights. It passes messages between the devices on your street, and to the internet if you have it.

**Wi-Fi and internet.** Two different things. Wi-Fi joins your devices to the router. The internet joins the router to the rest of the world. Wi-Fi still works when the internet is down.

**LAN.** Short for local area network. Another name for your street.

## The address

**IP address.** A device's house number, such as `192.168.1.67`. Home addresses usually start with 192.168 or 10. The router hands them out, and it may give a device a different one later.

**Port.** A numbered door on that house. One computer can run several programs, and each waits behind its own door. SajiloCloud normally uses door 4142.

**localhost.** "This very device." On the server computer it means the server. On your phone it means your phone, which is why it doesn't work there.

**http and https.** The language browsers speak. The `s` means the conversation is locked so others on the Wi-Fi can't listen. SajiloCloud uses plain `http` until you [turn on https](/blog/https-on-a-home-network/).

**QR code.** An address drawn as a square. Your camera reads it so you don't have to type.

## The computer

**Server.** A computer, or a program on it, that answers when asked. Here it's whichever computer runs SajiloCloud.

**Browser.** The app you read web pages with. Chrome, Safari, Edge and Firefox are browsers.

**Terminal.** A window where you type instructions to the computer instead of clicking. PowerShell is the one on Windows.

**Firewall.** A guard that decides which messages may reach your computer. If it turns your phone away, the page never loads.

**config.json.** SajiloCloud's settings, in a plain text file. Notepad can open it.

## The people

**Guest.** Anyone who opens the page without the admin key.

**Admin.** Anyone who has typed the key. [Here's what each can do](/blog/admin-and-guests/).

## Put it together

`http://192.168.1.67:4142` says: speak http, go to house 192.168.1.67, knock on door 4142. Leave out the door and you'll knock on number 80, where there may be nobody home.
