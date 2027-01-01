# Troubleshooting

## It doesn't start

| You see | Do this |
|---|---|
| `Can't open port 4142` | Something else uses it, maybe another SajiloCloud. Close that, or change `port`. |
| `No module named ...` | Run `pip install -r requirements.txt` with the same Python. |
| `python` isn't recognised | Reinstall Python and tick **Add Python to PATH**. |
| Permission denied on port 80 | Linux keeps ports below 1024 for root. Use 4142. |

## A phone can't open it

1. Use the numeric address with `http://` and the port.
2. Put both devices on the same Wi-Fi, not the guest network, with mobile data off.
3. Allow ports 4142 and 4143 through the firewall. [The command is here](NETWORK.md#ports).
4. In Windows, set the Wi-Fi to **Private network**.
5. Turn off AP or client isolation on the router.

## Files work, but the note and sheet don't

- Port 4143 is blocked. Open it in the firewall as well.
- The `websockets` package is missing. The server says so when it starts.

## It says my device is locked out

An admin locked your address. They can let you back in from the Roof page. If you locked yourself out, open the app at `localhost` on the server computer, or delete `data/blocked.json` and restart.

## Uploads stop

They try again by themselves for a few minutes. If you closed the page, choose the same file again and it continues. Unfinished pieces are thrown away after a week.

## I lost the admin key

It's `admin_key` in `config.json`. If you never set one, look in the server's window for the key made for this run.

## The app looks old after an update

Reload the page twice. If you installed it over HTTPS, close every tab of it once.

## No vibration or notifications

iPhones don't let web pages vibrate. Notifications need [HTTPS](DEPLOYMENT.md#https) or `localhost`.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
