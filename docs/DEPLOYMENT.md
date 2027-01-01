# Deployment

SajiloCloud is for a home, a classroom or a small office. It isn't for the open internet.

## HTTPS

Browsers need HTTPS for a full install, the offline page and notifications on other devices.

```bash
mkcert -install
mkcert -cert-file home.pem -key-file home-key.pem 192.168.1.67 sajilo.local localhost
```

Add the files to `config.json` and restart:

```json
"cert_file": "home.pem",
"key_file": "home-key.pem"
```

Then install mkcert's `rootCA.pem` on each device. The [full walkthrough](../tools/site/posts/https-on-a-home-network.md) covers iPhone and Android. Git ignores `.pem` and `.key` files. Keep them out of the shared folder too.

## Linux service

```ini
# /etc/systemd/system/sajilocloud.service
[Unit]
Description=SajiloCloud
After=network-online.target

[Service]
User=home
WorkingDirectory=/srv/sajilocloud
ExecStart=/srv/sajilocloud/.venv/bin/python server.py
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sajilocloud
```

## Backups

Copy the shared folder, the `data` folder and `config.json`. Everything is plain files. Keep one copy on another disk.

## The public website

`site/` holds the landing page, guide, blog and legal pages. Build it with the address it will live at:

```bash
python tools/build_site.py --url https://example.com/
```

Any static host can serve it. To use GitHub Pages, choose **Settings, Pages, GitHub Actions**, then run the **Publish website** workflow by hand. Nothing is published until you do.

---

SajiloCloud is made by [Arun Neupane](https://arundada9000.vercel.app). [All documents](README.md)
