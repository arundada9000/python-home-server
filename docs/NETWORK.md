# Network

## Addresses

The server listens on every network the computer is joined to. Other devices use its local address, for example `http://192.168.1.67:4142`. Routers can change that address, so reserve it in the router's DHCP settings if you want bookmarks to last.

## Names

Each name in `aliases` is announced over mDNS. With `"aliases": ["sajilo"]` you can open `http://sajilo.local:4142`. Names use letters, digits and hyphens. If another computer already has the name, yours isn't announced and the server logs it.

Apple devices understand `.local`. Windows 10 and 11 and recent Android versions mostly do. VPNs and guest networks often block it. The numeric address always works.

## Ports

| Port | For |
|---|---|
| `4142` TCP | Pages and files |
| `4143` TCP | Live tools |
| `5353` UDP | `.local` names |

To open them in Windows Firewall, in PowerShell as administrator:

```powershell
New-NetFirewallRule -DisplayName "SajiloCloud" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 4142,4143 -Profile Private
```

## Without the internet

Nothing in the app loads from outside. A router with no connection, or a phone hotspot, is enough.

## Not on the internet

Don't forward these ports. To reach your files from elsewhere, join your home network through a VPN such as WireGuard or Tailscale first.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
