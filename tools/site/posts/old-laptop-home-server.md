title: Turn an old laptop into a home server that survives a power cut
description: An old laptop has a built-in battery, uses little power and can serve files to the whole house. The settings that matter on Windows, and how to start it by itself.
date: 2027-01-01
cloth: video
answer: An old laptop makes a good home file server because its battery carries it through short power cuts. Set it to never sleep while plugged in, make closing the lid do nothing, give it a fixed address on the router, and start the server when the computer starts.

There's a laptop in a drawer in your house. The hinge is loose, the battery lasts forty minutes, and nobody has wanted it since 2019.

Those forty minutes are the interesting part. A desktop computer dies the moment the power goes. This one doesn't notice. If your router is on a small backup battery as well, your files stay reachable while the street is dark.

## Stop it falling asleep

A sleeping server serves nobody. On Windows, run these two lines in a terminal:

```
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
```

They apply while it's plugged in. On battery it can still sleep, which protects your files if the power stays off.

Then open Control Panel, Power Options, and "Choose what closing the lid does". Set it to do nothing when plugged in. Now it can sit shut on a shelf. Leave it some air, because laptops breathe through the bottom or the back.

## Give it an address that stays

Find "DHCP reservation" in your router's settings and pin the laptop to one address. If you skip this, every bookmark in the house breaks a few weeks from now and nobody remembers why.

## Start the server by itself

Press Win and R, type `shell:startup`, and press Enter. Put a shortcut to `start_server.bat` in the folder that opens. The server now starts whenever someone signs in to that laptop.

If Windows restarts overnight for updates, it waits at the sign-in screen and the server stays off until somebody signs in. Choosing your "active hours" in Windows Update makes those restarts less of a surprise.

## Put the files on a disk you trust

Old laptops have old hard drives. Clicking sounds and very slow folders are warnings. You can keep the shared folder somewhere else by setting `upload_root` in `config.json`:

```
"upload_root": "E:/Family"
```

One disk isn't a backup, wherever it is. Keep a second copy of anything you'd cry about.

## Is it worth the electricity?

An idle laptop with its screen off usually draws somewhere around ten watts. Run one all day and that's roughly a quarter of a unit. Your machine may differ a lot, and a cheap plug-in meter will tell you exactly.
