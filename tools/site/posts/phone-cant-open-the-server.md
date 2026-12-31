title: The phone can't open the server. Check these, in this order
description: A short checklist for when a home server works on its own computer and nowhere else. Address, port, Windows Firewall, router isolation and .local names.
date: 2027-01-01
cloth: code
answer: If the page opens on the server computer but not on a phone, the usual cause is the computer's firewall, then the phone being on another network, then router client isolation. Test with the numeric address and the port, for example http://192.168.1.67:4142, before you test any .local name.

It works on the computer and not on the phone. That sentence already tells you a lot. The server is running. Something between the two is in the way.

Go down this list and stop at the first thing that fixes it.

## 1. Use the numeric address, with the port

`localhost` means "this device", so on a phone it points at the phone. You need the computer's own address. SajiloCloud prints it when it starts, next to the QR code.

Type all of it, with `http://` in front: `http://192.168.1.67:4142`. Some browsers turn a bare address into a web search, and some try `https` first and give up.

## 2. Same network, really

Turn mobile data off on the phone for a minute. Then compare addresses. If the computer is `192.168.1.67` and the phone is `192.168.0.14`, they're on different networks. That happens in houses with two routers, and with guest Wi-Fi.

## 3. Windows Firewall

Open PowerShell as administrator and allow the two ports SajiloCloud uses, for private networks only:

```
New-NetFirewallRule -DisplayName "SajiloCloud" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 4142,4143 -Profile Private
```

Then check that Windows thinks your home is private. Open Settings, then Network and internet, then your Wi-Fi's properties, and choose Private network. On a Public network Windows hides your computer on purpose. That's right for a café and wrong for your living room.

## 4. The router may be keeping devices apart

Look in the router's settings for "AP isolation", "client isolation" or "wireless isolation". When it's on, every device can reach the internet and none can reach another. Hostels and offices often turn it on deliberately. If it isn't your router, ask before you change it.

## 5. Only the name fails

If `http://192.168.1.67:4142` works and `http://sajilo.local:4142` doesn't, your server is fine. Names ending in `.local` use a system called mDNS. Apple devices support it. Windows 10 and 11 and recent Android versions mostly do. Some VPNs and older phones don't.

Use the numeric address, or scan the QR code on the Roof page.

## 6. It worked yesterday

The address probably changed. Routers hand out addresses on loan. Look for "DHCP reservation" or "static lease" in the router's settings and give the server computer a permanent one. Your bookmarks will thank you.

## Files open, but live tools don't

The note, the sheet and the list of neighbours use a second port, 4143 unless you changed it. If files load and a red "live line is down" message stays, open `4143` in the firewall as well.
