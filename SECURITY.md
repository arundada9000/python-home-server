# Security

SajiloCloud is made for networks you trust: a home, a classroom, a small office.

## Report a problem

Please don't open a public issue. Write to [arunneupane0000@gmail.com](mailto:arunneupane0000@gmail.com) with what you found, how to repeat it, and what someone could do with it. You'll get an answer within seven days. Please keep it private until it's fixed.

Only the newest version on `main` gets fixes.

## If you ran version 1

**Update, then change your admin key.** Version 1 let anyone on the network:

- download `config.json`, with the admin key inside, and the program's own code,
- read files outside the shared folder with a specially written address,
- erase files outside the wash bucket,
- and let another website you visited change your files.

Version 2 was rewritten to close these. `tests/test_security.py` tries each one on every change.

## What it protects

- Visitors only reach the shared folder and the app's own pages. Paths that try to leave are refused.
- Requests from other websites can't change anything.
- Uploaded web pages open in a sandbox, away from the app.
- Text from people is never treated as code on the page.
- The admin sign-in is a cookie scripts can't read. Wrong keys are slowed down and listed.

## What it doesn't

- There are no user accounts. Guests can do whatever `guests` in `config.json` allows.
- Without HTTPS, someone on the same Wi-Fi with the right tools could read what passes by. [Turn on HTTPS](docs/DEPLOYMENT.md#https).
- Locking out a device works by address. A determined person can change theirs.
- Files aren't encrypted on the disk.
- It isn't built for the open internet. Don't forward its ports.

## Keep these private

Git ignores them. Check with `git status` before you commit: `config.json`, everything in `data/`, everything in `Home/` except `useful-info`, and any `.pem` or `.key` file.
