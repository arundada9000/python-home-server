title: Turn on HTTPS at home, with no domain name
description: Use mkcert to give a home server a certificate your own devices trust, so browsers allow installing the app, working offline and notifications.
date: 2027-01-01
cloth: archive
answer: Install mkcert, create a certificate for your computer's local address, point the server at the two files it makes, then install mkcert's root certificate on each phone. After that the browser treats the address as secure. You don't need a domain name or an internet connection.

Browsers hold some features back until a page is secure. Installing it fully as an app is one. Working while the server is away is another, and so are notifications. On the server computer itself, `http://localhost` counts as secure, so everything works there. On your phone, `http://192.168.1.67` doesn't.

Files, the note, the sheet and throwing things all work without HTTPS. Do this if you want the rest, or if you'd rather other people on the Wi-Fi couldn't read what passes by.

## Make the certificate

[mkcert](https://github.com/FiloSottile/mkcert) is a small free tool that creates your own certificate authority. Install it with `winget install FiloSottile.mkcert` on Windows or `brew install mkcert` on a Mac. Then run:

```
mkcert -install
mkcert -cert-file home.pem -key-file home-key.pem 192.168.1.67 sajilo.local localhost
```

Use your own address in place of `192.168.1.67`. It should be one that doesn't change, so reserve it in your router first.

## Tell the server

Add both files to `config.json` and restart:

```
"cert_file": "home.pem",
"key_file": "home-key.pem"
```

The address now starts with `https://`. Keep the port on the end.

## Trust it on each phone

Your phone has never heard of your certificate authority, so introduce them. Run `mkcert -CAROOT` to see where the file `rootCA.pem` lives, and move that one file to the phone.

- **iPhone and iPad:** open the file and install the profile in Settings. Then go to General, About, Certificate Trust Settings, and switch it on. People miss that second step.
- **Android:** search the settings for "CA certificate" and choose "Install anyway". The wording changes between brands.
- **Firefox on a computer** keeps its own list. Import the file under Certificates in its privacy settings if it still complains.

> Never share rootCA-key.pem, the file beside it. Anyone who has it can pretend to be any website to the devices that trust you. Don't hang it on the line, and don't put it in Git.

## If it still warns you

Check that the address in the bar is exactly one of the addresses you gave mkcert. A certificate for `192.168.1.67` says nothing about `192.168.1.70`.
