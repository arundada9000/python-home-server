title: Is a home file server safe? What it protects, and what it doesn't
description: An honest look at who can see files on a local server, what the admin key does, why you shouldn't forward the port, and how to protect a laptop that could be stolen.
date: 2027-01-01
cloth: pdf
answer: A home file server is as private as your Wi-Fi. People outside can't reach it unless you forward a port on your router, and you shouldn't. People on your Wi-Fi can open everything it shares. Use a strong Wi-Fi password, put visitors on the guest network, set an admin key, and keep truly private files somewhere else.

"Nothing leaves your house" is true, and it isn't the same as "nobody can see it". Here is who can see what.

## Strangers on the internet

They can't reach it. Your router turns away connections nobody inside asked for. That protection lasts until someone adds a port forwarding rule.

Don't add one for SajiloCloud. It has no user accounts, because it was built for people who trust each other. If you need your files while you're travelling, a private VPN such as WireGuard or Tailscale brings you inside the network first.

## People on your Wi-Fi

They can open everything on the line. That's the point of a shared line, and it's why the Wi-Fi password matters more than any setting in the app. Put visitors on the router's guest network if it has one.

You decide what people without the admin key may do. These lines in `config.json` let them look and upload, and nothing more:

```
"guests": { "upload": true, "edit": false, "delete": false, "purge": false }
```

An admin can also lock a single device out from the Roof page. It works by address, so it stops a careless cousin. It won't stop a determined one, who can change address.

## What the admin key does

It unlocks emptying the wash bucket, hidden folders, device addresses and the lock-out button. Choose a long one. It lives in `config.json` in plain text, so anyone who can read files on the server computer can read it.

## Eavesdropping

On plain `http`, someone already on your Wi-Fi with the right tools could read files as they pass. On a home network that's unlikely. In a hostel it's worth caring about. [Turning on HTTPS](/blog/https-on-a-home-network/) closes that gap.

## Somebody steals the laptop

No file server helps with that. The disk can be read by plugging it into another computer. Encrypting it does help. Windows Pro includes BitLocker, and many Home laptops have a simpler "Device encryption" switch in Settings. Save the recovery key somewhere that isn't the same laptop.

## What we changed in version 2

Version 1 had real holes. A carefully written address could read files outside the shared folder, including the settings file with the admin key in it. Version 2 closes those, and automated tests check that they stay closed. If you ran version 1, update it and change your admin key.
