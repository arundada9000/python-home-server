title: Good settings for a family, a classroom and a small office
description: Three ready-made settings files you can copy, with the reason for each choice, plus how to check that they work.
date: 2027-01-01
cloth: sheet
start: 4
answer: For a family, keep the normal settings. For a classroom, turn off editing and deleting for guests so students can only add and download. For an office where people only collect documents, turn off uploading as well. In every case, set your own admin key.

Everything here goes in `config.json`, next to `server.py`. If you've never opened that file, [this explains how](/blog/admin-and-guests/#set-your-admin-key). Restart the server after each change.

## A family

You trust each other, and mistakes are more likely than mischief.

```
{
  "admin_key": "choose your own",
  "guests": { "upload": true, "edit": true, "delete": true, "purge": false }
}
```

Everybody can do everything except erase for good. Once a month, sign in and empty the bucket.

It helps to make a folder for each person and one called Everyone. They aren't private. They just keep the line tidy.

## A classroom

Thirty people need the worksheet, and nobody should be able to rename it.

```
{
  "admin_key": "choose your own",
  "guests": { "upload": true, "edit": false, "delete": false, "purge": false },
  "hidden_folders": ["Answers", "Marks"],
  "max_upload_mb": 200
}
```

- Students can download, and hand work in by uploading.
- They can't change or delete what's there.
- "Answers" and "Marks" can't be seen until you sign in.
- No single file can be larger than 200 MB.

Students can see each other's uploads. If that matters, collect private work some other way. And try it with one student's phone before the lesson, because school Wi-Fi often stops devices from seeing each other.

## A small office or a shop

One person puts documents up. Everybody else takes them down.

```
{
  "admin_key": "choose your own",
  "guests": { "upload": false, "edit": false, "delete": false, "purge": false }
}
```

Sign in on the computer that adds the files. Chores and links become read-only for everyone else. Visitors should be on a guest Wi-Fi network, not the one the server is on.

Don't use this for medical, legal or payment records. It has no accounts, so it can't tell you who opened what.

## Check that it worked

Don't trust a settings file until you've seen it work.

1. Restart the server.
2. Open the app on a phone that isn't signed in.
3. Try the thing you turned off. You should see a message that says the owner hasn't allowed it.
4. Sign in as admin on your computer and do the same thing. It should work.

If nothing changed, look at the server's window or at `data/server.log`. A missing comma or quote makes it ignore the whole file, and it says so when it starts.
