title: Admin and guests: who can do what in SajiloCloud
description: A plain table of what everybody on your Wi-Fi can do, what needs the admin key, how to sign in and out, and how to change the rules.
date: 2027-01-01
cloth: archive
start: 2
answer: Everyone who opens SajiloCloud is a guest. Guests can see, upload, change and delete shared files, but can't erase them for good. The admin is whoever types the admin key. The admin can also erase files for good, open hidden folders, see device addresses and lock devices out.

There are only two kinds of people here. There are no accounts, no sign-up and no list of members.

**A guest** is anyone who opens the page. They don't need a password. If they're on your Wi-Fi, they're in.

**The admin** is someone who has typed the admin key on that device. Usually that's the person who set the server up.

## Who can do what

This is how it works before you change anything.

| What | Guest | Admin |
|---|---|---|
| See, open and download files | Yes | Yes |
| Upload files and folders | Yes | Yes |
| Rename, move and copy, edit text files | Yes | Yes |
| Put things in the wash bucket, and take them out | Yes | Yes |
| Use the sheet, the note, chores, links and throwing | Yes | Yes |
| See who is here, by name | Yes | Yes |
| Erase things for good, or empty the bucket | No | Yes |
| See and open hidden folders | No | Yes |
| See each device's address and how much it moved | No | Yes |
| Lock a device out, or let it back in | No | Yes |
| See sign-ins and wrong keys in the activity list | No | Yes |

A guest can delete a file, but it only goes to the wash bucket. Anyone can hang it back up. That's why a mistake by a child or a tired uncle isn't a disaster.

## Set your admin key

The key is a password you choose. It lives in a settings file on the server computer.

1. In the SajiloCloud folder, look for `config.json`. If there isn't one, make a copy of `config.json.example` and name it `config.json`.
2. Open it with Notepad.
3. Find the line that starts with `"admin_key"` and put your own words between the quotes:

```
"admin_key": "three long random words",
```

4. Save the file, then stop and start the server.

Keep the quotes and the comma. A missing one is the usual reason a settings file stops working. If that happens, the server tells you when it starts and uses its normal settings.

If you never set a key, the server makes a new one each time it starts and shows it in its own window.

## Sign in

1. Open **Settings**. It's the little window with a face, at the top right.
2. Press **Sign in as admin**.
3. Type the key and press **Unlock**.

Only that browser becomes the admin. Your phone and your laptop each need to sign in. After twelve hours, or when the server restarts, you're a guest again.

Sign out when you've finished on somebody else's device. Six wrong keys in a minute makes that device wait.

## What to do with it

**Empty the bucket.** Deleted files still take up space. Open the wash bucket and press **Empty it**. This can't be undone.

**Lock a device out.** Go to **Roof**, press the window of that device, and choose **Lock out**. To undo it, press it again and choose **Let back in**.

**Keep a folder to yourself.** Add its name to `hidden_folders` in the same settings file, like this:

```
"hidden_folders": ["useful-info", "Papers"],
```

Guests won't see it, find it in search, or open it with a link. It isn't encrypted though, so anyone using the server computer itself can still open it.

## Change what guests can do

There are four switches in `config.json`. Write `true` for yes and `false` for no, then restart the server.

```
"guests": { "upload": true, "edit": true, "delete": true, "purge": false }
```

| Switch | What guests may do |
|---|---|
| `upload` | Add files |
| `edit` | Rename, move, copy, make folders, save text, change links and chores |
| `delete` | Use the wash bucket |
| `purge` | Erase things for good |

These switches don't cover the sheet, the note, throwing or notes left on a file. Guests can always use those. Ready-made settings for a family, a class and an office are in [the next article](/blog/settings-for-home-class-office/).

## Two honest limits

Names aren't proof. Anyone can call their device "Mum". And locking out works by address, so it stops most people but not somebody determined. If a person shouldn't be there at all, change the Wi-Fi password.
