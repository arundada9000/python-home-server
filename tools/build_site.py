"""Builds the public website in site/ from the pages and posts in tools/site/.

    python tools/build_site.py
    python tools/build_site.py --url https://example.com/

Every link is relative, so the same pages work on any host and inside the app at /site/.
"""
import argparse
import html
import json
import re
import shutil
from email.utils import format_datetime
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, WEB = ROOT / "tools" / "site", ROOT / "site", ROOT / "web"
REPO = "https://github.com/arundada9000/python-home-server"
DATE = "2027-01-01"
MAIL = "arunneupane0000@gmail.com"
PORTFOLIO = "https://arundada9000.vercel.app"
SOCIAL = {"GitHub": "https://github.com/arundada9000", "LinkedIn": "https://www.linkedin.com/in/arundada9000",
          "X": "https://x.com/arundada9000", "Instagram": "https://www.instagram.com/arundada9000",
          "YouTube": "https://www.youtube.com/@arundada9000", "Facebook": "https://www.facebook.com/arundada9000",
          "TikTok": "https://www.tiktok.com/@arundada9000"}
NAV = [("", "Home"), ("help", "Guide"), ("blog", "Blog"), ("developer", "Developer")]
e = html.escape

FAQ = [
    ("What is SajiloCloud?", "SajiloCloud is a file manager and shared space for one home or office network. One computer runs it, and every phone, tablet and computer on the same Wi-Fi opens it in a browser to share files, notes, drawings, chores and links."),
    ("Does it need the internet?", "No. It needs a router or hotspot that connects your devices to each other. The app has no outside dependencies while it runs, so it works during an internet outage."),
    ("Do phones need to install anything?", "No. They open an address in the browser or scan a QR code. You can add it to the home screen if you like."),
    ("Is there a file size limit?", "Not unless the owner sets one. Files travel in 4 MB pieces and continue where they stopped if the connection drops. Your disk space is the real limit."),
    ("Can I reach it from outside my house?", "Not directly, and you shouldn't open it to the internet, because it has no user accounts. Use a private VPN such as WireGuard or Tailscale if you need your files while away."),
    ("Is it free and open source?", "No. The source code is public to read, but using it needs written permission from the developer, Arun Neupane. You can ask by email."),
    ("What does it run on?", "Any computer with Python 3.9 or newer. It's built and tested mainly on Windows, with automated tests on Linux too."),
    ("Who made it?", "Arun Neupane, a frontend developer and UI/UX designer from Butwal who lives in Kirtipur, Kathmandu, Nepal."),
]


def md(text, up):
    """A small Markdown subset: everything the pages here use, and nothing else."""
    def inline(t):
        codes = []
        t = re.sub(r"`([^`]+)`", lambda m: codes.append(m[1]) or f"\0{len(codes) - 1}\0", t)
        t = e(t, quote=False)
        t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", lambda m: f'<a href="{up + m[2][1:] if m[2].startswith("/") else m[2]}"{"" if m[2].startswith(("/", "mailto:", "#")) else " rel=noopener"}>{m[1]}</a>', t)
        t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
        return re.sub("\0(\\d+)\0", lambda m: f"<code>{e(codes[int(m[1])], quote=False)}</code>", t)

    out, lines, i, toc = [], text.strip().split("\n"), 0, []
    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            block = []
            i += 1
            while not lines[i].startswith("```"):
                block.append(lines[i])
                i += 1
            out.append(f"<pre><code>{e(chr(10).join(block), quote=False)}</code></pre>")
        elif m := re.match(r"(#{2,3}) (.+)", line):
            slug = re.sub(r"[^a-z0-9]+", "-", m[2].lower()).strip("-")
            if len(m[1]) == 2:
                toc.append((slug, m[2]))
            out.append(f'<h{len(m[1])} id="{slug}">{inline(m[2])}</h{len(m[1])}>')
        elif line.startswith("> "):
            out.append(f"<blockquote>{inline(line[2:])}</blockquote>")
        elif re.match(r"(- |\d+\. )", line):
            tag, items = ("ol" if line[0].isdigit() else "ul"), []
            while i < len(lines) and re.match(r"(- |\d+\. )", lines[i]):
                items.append("<li>" + inline(re.sub(r"^(- |\d+\. )", "", lines[i])) + "</li>")
                i += 1
            out.append(f"<{tag}>{''.join(items)}</{tag}>")
            continue
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([c.strip() for c in lines[i].strip("|").split("|")])
                i += 1
            head, body = rows[0], rows[2:]
            out.append('<div class="scroller"><table class="plain"><thead><tr>' + "".join(f'<th scope="col">{inline(c)}</th>' for c in head) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f'<th scope="row">{inline(c)}</th>' if k == 0 else f"<td>{inline(c)}</td>" for k, c in enumerate(r)) + "</tr>" for r in body) + "</tbody></table></div>")
            continue
        elif line.strip():
            out.append(f"<p>{inline(line)}</p>")
        i += 1
    return "\n".join(out), toc


def person(url):
    return {"@type": "Person", "@id": f"{url}developer/#arun", "name": "Arun Neupane", "alternateName": "arundada9000", "url": PORTFOLIO,
            "jobTitle": "Frontend Developer and UI/UX Designer", "email": f"mailto:{MAIL}",
            "address": {"@type": "PostalAddress", "addressLocality": "Kirtipur, Kathmandu", "addressCountry": "NP"}, "sameAs": list(SOCIAL.values())}


def app_schema(url):
    return {"@type": "SoftwareApplication", "@id": f"{url}#app", "name": "SajiloCloud", "url": url, "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Windows, Linux, macOS", "softwareVersion": "2.1.0", "softwareRequirements": "Python 3.9 or newer",
            "description": "A file manager and shared space for one Wi-Fi network, with no cloud and no accounts.",
            "screenshot": f"{url}img/app-day.webp", "license": f"{REPO}/blob/main/LICENSE", "author": {"@id": f"{url}developer/#arun"},
            "featureList": ["Resumable uploads", "Shared note with simultaneous editing", "Shared drawing", "Chores with reminders", "Send files to one device", "Works without internet"]}


def crumbs(up, here, blog=False):
    """The way back, above the title."""
    middle = f'<a href="{up}blog/">Blog</a>' if blog else ""
    return f'<nav class="crumbs" aria-label="Where you are"><a href="{up}">Home</a>{middle}<span aria-current="page">{e(here)}</span></nav>'


def page(url, path, title, desc, body, *, schema=(), kind="website", current="", image="og.png", extra="", dark=False):
    up = "../" * path.count("/")
    here = url + path
    graph = [person(url), {"@type": "WebSite", "@id": f"{url}#site", "name": "SajiloCloud", "url": url, "inLanguage": "en", "publisher": {"@id": f"{url}developer/#arun"}}, *schema]
    if path and path != "404.html":
        crumbs = [("SajiloCloud", url)] + ([("Blog", url + "blog/")] if path.startswith("blog/") and path != "blog/" else []) + [(title.split(" | ")[0], here)]
        graph.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": n + 1, "name": a, "item": b} for n, (a, b) in enumerate(crumbs)]})
    data = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")
    nav = "".join(f'<a href="{up + s + "/" if s else up or "./"}"{" aria-current=page" if s == current else ""}>{n}</a>' for s, n in NAV)
    return f"""<!doctype html>
<html lang="en" data-sky="day">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="author" content="Arun Neupane">
<meta name="robots" content="{'noindex' if path == '404.html' else 'index,follow,max-image-preview:large'}">
<link rel="canonical" href="{here}">
<meta property="og:type" content="{kind}"><meta property="og:site_name" content="SajiloCloud"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{here}"><meta property="og:image" content="{url}img/{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Files hanging from a washing line between two houses">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:creator" content="@arundada9000">
<meta name="geo.region" content="NP"><meta name="geo.placename" content="Kathmandu">
<meta name="theme-color" content="#a9d3f5">
<link rel="icon" href="{up}img/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{up}img/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="SajiloCloud blog" href="{up}feed.xml">
<link rel="preload" href="{up}fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{up}css/line.css"><link rel="stylesheet" href="{up}css/motion.css"><link rel="stylesheet" href="{up}css/site.css">
<script src="{up}js/boot.js"></script><script type="module" src="{up}js/site.js"></script>
<script type="application/ld+json">{data}</script>{extra}
</head>
<body>
<a class="btn main skip" href="#main">Skip to the page</a>
<header class="bar"><a class="brand" href="{up or './'}"><img src="{up}img/logo.svg" width="40" height="40" alt=""><span class="wordmark">SajiloCloud</span></a><nav aria-label="Main">{nav}</nav></header>
<main id="main">
{body.replace('{up}', up)}
</main>
{'' if dark else '<div id="street" style="margin-top:auto"></div>'}
<footer class="site"><div class="wrap"><p>SajiloCloud is made by <a href="{up}developer/">Arun Neupane</a> in Kathmandu. <a href="{PORTFOLIO}" rel="me noopener">arundada9000.vercel.app</a></p><a href="{up}help/">Guide</a><a href="{up}blog/">Blog</a><a href="{up}privacy/">Privacy</a><a href="{up}terms/">Terms</a><a href="{REPO}" rel="noopener">GitHub</a><a href="{up}feed.xml">RSS</a></div></footer>
</body>
</html>
"""


def read_posts():
    posts = []
    for f in sorted((SRC / "posts").glob("*.md")):
        head, _, body = f.read_text("utf-8").partition("\n\n")
        meta = dict(line.split(": ", 1) for line in head.splitlines())
        posts.append({**meta, "slug": f.stem, "body": body, "minutes": max(1, round(len(body.split()) / 220))})
    first = ["nine-things-people-miss", "share-files-over-wifi-without-internet", "phone-cant-open-the-server", "why-a-washing-line", "two-people-one-note"]
    return sorted(posts, key=lambda p: (int(p.get("start", 99)), first.index(p["slug"]) if p["slug"] in first else 99, p["slug"]))


def post_rows(posts, up, level):
    return '<ol class="posts">' + "".join(
        f'<li><a href="{up}blog/{p["slug"]}/"><div data-cloth="{p["cloth"]}"></div><div><h{level}>{e(p["title"])}</h{level}><p>{e(p["description"])}</p><small>{p["minutes"]} min read</small></div></a></li>' for p in posts) + "</ol>"


HOUSE = '<svg viewBox="0 0 200 420" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20h200v400H0z" fill="var(--wall-{w})"/><path d="M-6 8h212v18H-6z" fill="var(--wall-{w})"/><path d="M-6 8h212v18H-6z" fill="#0002"/><path d="M24 300h40v52H24zM136 300h40v52h-40z" fill="var(--win-off)" opacity=".7"/></svg>'


def landing(url, posts):
    def house(side, wall, name, text, dye):
        return f'<div class="house {side}">{HOUSE.replace("{w}", wall).replace("<svg ", "<svg style=position:absolute;inset:0;width:100%;height:100% ", 1)}<div data-face="{name}" data-dye="{dye}"></div><span>{text}</span></div>'
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in FAQ)
    body = f"""<section class="hero"><div class="wrap"><h1>A washing line between your devices</h1>
<p class="lead">Hang a file on it from your laptop, and take it down on any phone in the house. SajiloCloud runs on your own computer, over your own Wi-Fi, with no account and no internet.</p>
<div class="row"><a class="btn main" href="#setup">See how it runs</a><a class="btn" href="help/">Read the guide</a></div></div>
<div class="town" tabindex="0" role="group" aria-label="Files travelling along a washing line between two houses. Drag, or press the arrow keys, to haul the line."><svg class="line" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="var(--rope)" stroke-width="5"/></svg>{house('l', 'c', 'Nabin 7', "Kamala's laptop", '#d8336d')}{house('r', 'a', 'Mina', "Aama's phone", '#0b7f63')}</div>
<p class="hint ground" style="background:none">Pull the line sideways. That is more or less the whole product.</p></section>
<section class="ground"><div class="wrap"><h2>It follows the sun</h2><p class="lead" style="margin-top:.8rem">The roof is bright in the morning and dark after six. Slide the peg to see both. One window in the town lights up for each person who's here.</p>
<div class="daynight"><img src="img/app-day.webp" width="1366" height="820" alt="SajiloCloud by day: folders drawn as woven bags and files as cloths, pegged to ropes above a town"><img class="night" src="img/app-night.webp" width="1366" height="820" alt="The same page at night"><i></i><button type="button" role="slider" aria-label="Compare day and night" aria-valuemin="4" aria-valuemax="96" aria-valuenow="58"></button></div>
<div class="trio"><svg class="wander" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0C96 30 92 62 50 84S4 128 30 156 98 196 78 230 40 262 50 300" fill="none" stroke="var(--rope)" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>
<div class="pair"><div><h3>Throw it to one person</h3><p>Some things aren't for everybody. Pick a file or type a message, choose a window, and it lands on that person's screen. They decide whether to open it.</p></div><div class="pic" data-pegs><img src="img/throw.webp" width="1366" height="820" loading="lazy" alt="Choosing which neighbour to throw a file to"></div></div>
<div class="pair"><div><h3>Draw on the same sheet</h3><p>A bedsheet everyone can draw on at once, with each person's peg moving as they draw. The shared note works the same way, and keeps both people's words when they type together.</p></div><div class="pic" data-pegs><img src="img/board.webp" width="1366" height="820" loading="lazy" alt="Two people drawing on the shared sheet"></div></div>
<div class="pair"><div><h3>Made for a thumb</h3><p>Press and hold for actions. Swipe to delete. Pull down to refresh. Uploads carry on by themselves after the Wi-Fi drops, and anything you delete waits in a bucket until you want it back.</p></div><div class="pic phone" data-pegs><img src="img/phone.webp" width="390" height="844" loading="lazy" alt="SajiloCloud on a phone"></div></div>
</div></div></section>
<section><div class="wrap"><h2>Which way should you send it?</h2><p class="lead" style="margin-top:.8rem">A chat app is fine for one photo. Here's when a line across your own roof is better, and when it isn't.</p>
<div class="scroller"><table class="plain"><thead><tr><th scope="col"></th><th scope="col">SajiloCloud</th><th scope="col">Chat app</th><th scope="col">Cloud drive</th><th scope="col">USB stick</th></tr></thead><tbody>
<tr><th scope="row">Works with no internet</th><td>Yes</td><td>No</td><td>Only for synced files</td><td>Yes</td></tr>
<tr><th scope="row">Large videos</th><td>Limited by your disk</td><td>Often shrunk or capped</td><td>Limited by your plan</td><td>Limited by the stick</td></tr>
<tr><th scope="row">Needs an account</th><td>No</td><td>Yes</td><td>Yes</td><td>No</td></tr>
<tr><th scope="row">Reachable when you travel</th><td>No</td><td>Yes</td><td>Yes</td><td>If you packed it</td></tr>
<tr><th scope="row">Survives a dead computer</th><td>Only with a backup</td><td>Mostly</td><td>Yes</td><td>Until you lose it</td></tr></tbody></table></div></div></section>
<section class="ground" id="setup"><div class="wrap"><h2>Three commands, one computer</h2><p class="lead" style="margin-top:.8rem">You need Python 3.9 or newer. The code is public to read, and running it needs Arun's permission first. <a href="mailto:{MAIL}?subject=Using%20SajiloCloud">Ask by email</a>.</p>
<ol class="setup"><li>Get the code.<pre><code>git clone {REPO}.git</code></pre></li><li>Install the four packages it uses.<pre><code>cd python-home-server
pip install -r requirements.txt</code></pre></li><li>Start it, then scan the QR code it shows with your phone.<pre><code>python server.py</code></pre></li></ol></div></section>
<section><div class="wrap"><h2>Questions people ask</h2><div class="faq">{faq}</div></div></section>
<section class="ground"><div class="wrap maker"><div data-face="Arun Neupane" data-dye="#2743d9"></div><div><h2>The person at the other window</h2><p>Arun Neupane designs and builds things for the web from Kirtipur, Kathmandu. He made SajiloCloud because he was tired of sending files to a server abroad to move them across a room.</p><div class="row"><a class="btn main" href="developer/">Visit his roof</a><a class="btn" href="{PORTFOLIO}" rel="me noopener">See his portfolio</a></div></div></div></section>
<section><div class="wrap"><h2>From the blog</h2>{post_rows(posts[:3], '', 3)}<p style="margin-top:1.4rem"><a href="blog/">All {len(posts)} posts</a></p></div></section>"""
    schema = [app_schema(url), {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}]
    return page(url, "", "SajiloCloud: share files across your own Wi-Fi, no internet needed", "A file manager and shared space for one home network. Share files, notes and drawings between phones and computers with no cloud, no account and no internet.", body, schema=schema)


def developer(url):
    import random
    rnd = random.Random(7)
    stars = lambda: "".join(f'<circle class="star" cx="{rnd.uniform(0, 1440):.0f}" cy="{rnd.uniform(0, 520):.0f}" r="{rnd.choice([1, 1.3, 1.8])}"/>' for _ in range(24))
    nights = [f'<svg class="stars s{k}" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{stars()}</svg>' for k in range(3)]
    works = [
        ("Grooma", "Booking and shop software for barbers in Nepal, in English and Nepali. Co-founded with Bibek Bhusal.", "https://groomabooking.online", "Visit Grooma"),
        ("YourSarathi", "Exam preparation with a separate app for each exam. The driving licence one is live.", "https://yoursarathi.app", "Visit YourSarathi"),
        ("Sajilo Sahayata", "Disaster reporting that queues offline and falls back to SMS where there's no data.", "https://github.com/arundada9000/Sajilo-Sahayata", "Read the code"),
        ("Easy Sorting", "Sorting algorithms you can watch, made for classmates who were tired of pseudocode.", "https://easysorting.netlify.app", "Watch it sort"),
        ("SajiloQR", "QR codes without the sign-up page.", "https://sajiloqr.vercel.app", "Make a code"),
        ("PathPilot", "Explains what each folder in a project is for.", "https://learn-folder-structure.vercel.app", "Explore folders"),
    ]
    cloths = "".join(f'<li><article class="w{n + 1}"><h3>{a}</h3><p>{b}</p><a href="{c}" rel="noopener">{d}</a></article></li>' for n, (a, b, c, d) in enumerate(works))
    links = "".join(f'<a class="btn" href="{u}" rel="me noopener">{n}</a>' for n, u in SOCIAL.items())
    room = """<svg class="room" viewBox="0 0 430 500" role="img" aria-label="Arun at his desk by a lit window on a roof at night"><path d="M20 110h390v390H20z" fill="#4a3566"/><path d="M6 96h418v22H6z" fill="#5b4379"/><path d="M300 96V40q0-10 10-10h58q10 0 10 10v56z" fill="#0a0f22"/><path d="M300 52h78M300 74h78" stroke="#39456f" stroke-width="3"/>
<path d="M90 170h250v210H90z" fill="#171c40"/><g class="lamp"><path d="M90 170h250v210H90z" fill="#ffcf6b"/><path d="M262 170v34" stroke="#7d5b2b" stroke-width="3"/><path d="M240 222q22-34 44 0z" fill="#d8336d"/><path d="M240 222l-46 158h136l-46-158z" fill="#fff" opacity=".25"/></g>
<g class="coder"><path d="M140 380q0-74 62-74t62 74z" fill="#2743d9"/><g class="head"><circle cx="202" cy="268" r="40" fill="#b57a52"/><path d="M160 268q-6-52 42-52t44 48q-14-20-42-22-26 2-44 26z" fill="#1b1420"/><path class="eyes" d="M193 279h.1M219 279h.1" stroke="#1b1420" stroke-width="4" stroke-linecap="round"/><path d="M183 272h20v14h-20zM209 272h20v14h-20zM203 277h6" fill="none" stroke="#1b1420" stroke-width="3"/><path d="M194 298q10 7 20 0" fill="none" stroke="#1b1420" stroke-width="3" stroke-linecap="round"/>
</g></g><g fill="#b57a52"><ellipse class="tap" cx="166" cy="342" rx="11" ry="7"/><ellipse class="tap t2" cx="238" cy="342" rx="11" ry="7"/></g><path d="M150 340h104l10 44H140z" fill="#c9d6e5"/><path d="M190 362h26" stroke="#8ea1bd" stroke-width="4" stroke-linecap="round"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"><path class="steam" d="M296 344q-6-8 0-15t0-15"/><path class="steam s2" d="M307 344q6-8 0-15t0-15"/></g><path d="M288 352h26v30h-26zM314 358q14 0 14 10t-14 8" fill="#fff" stroke="#c9d6e5" stroke-width="3"/><path d="M78 376h274v16H78z" fill="#8a4a3a"/><path d="M90 170h250v210H90zM215 170v34" fill="none" stroke="#ab4a34" stroke-width="12"/><path d="M50 430h60v70H50zM320 430h60v70h-60z" fill="#241b3d"/></svg>"""
    body = f"""<section class="roofside">{"".join(nights)}<svg class="wish" viewBox="0 0 90 34" width="90" height="34" aria-hidden="true"><path d="M90 0L0 34" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg><svg class="bigmoon" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><circle cx="1180" cy="96" r="38" fill="#fff3d1"/><circle cx="1164" cy="88" r="34" fill="#141a42"/></svg>
<div class="wrap"><div class="words">{crumbs("../", "Developer")}<h1>Arun Neupane</h1><p class="lead">Frontend developer and UI/UX designer. From Butwal, now in Kirtipur, Kathmandu. He likes to code till he doesn't like to code. It never happens.</p><p style="margin-bottom:1.6rem">It's <span class="clock">late</span> in Nepal. <span id="awake"></span></p><div class="row"><a class="btn main" href="{PORTFOLIO}" rel="me noopener">See his portfolio</a><a class="btn" href="mailto:{MAIL}">Write to him</a></div></div>{room}</div></section>
<section style="padding-bottom:20px"><div class="wrap"><h2>On his line</h2><p class="lead" style="margin:.8rem 0 1.6rem">Other things he has hung up. Drag the line along.</p></div><div class="works" tabindex="0" role="region" aria-label="Projects"><ul>{cloths}</ul></div></section>
<section><div class="wrap"><div class="body" style="margin:0;max-width:66ch"><h2 style="margin:0">How he got up here</h2><p>In 2023 he opened his first HTML course. By 2025 he was working on a case management system for a police office in Butwal and a platform for a national NGO. Nobody handed him that path. He built it commit by commit, usually well past midnight.</p><p>He works mostly in React, Next.js and TypeScript. SajiloCloud uses none of them. It's Python and plain JavaScript, with no build step, because something you run at home should still open in ten years.</p><p>The projects he's proudest of solve local problems: disaster reports that get through without signal, room hunting on a real map, and a rope between your laptop and your mother's phone.</p></div>
<dl class="years"><dt>2026 to now</dt><dd><strong>Co-founder, Grooma and YourSarathi</strong><p>Frontend and UI/UX design, with Bibek Bhusal.</p></dd><dt>2025 to 2026</dt><dd><strong>CTO and lead architect, Sajilo Digital</strong><p>Until November 2026.</p></dd><dt>2024 to 2026</dt><dd><strong>Code for Change Rupandehi</strong><p>Tech lead, then vice secretary. Taught React and Git.</p></dd><dt>2021 to 2026</dt><dd><strong>BSc CSIT, Bhairahawa Multiple Campus</strong><p>Graduated April 2026.</p></dd><dt>Prizes</dt><dd><strong>InnovateX National Hackathon, CodeOlympiad 2080 and Girls in ICT Coding Competition</strong><p>Winner of each.</p></dd></dl></div></section>
<section class="ground"><div class="wrap"><h2>Call across the roof</h2><p class="lead" style="margin-top:.8rem">He's open to work, freelancing and collaboration. English, Nepali and Hindi all reach him.</p><div class="reach"><a class="btn main" href="mailto:{MAIL}">{MAIL}</a>{links}</div></div></section>"""
    return page(url, "developer/", "Arun Neupane, who made SajiloCloud | SajiloCloud", "Arun Neupane is a frontend developer and UI/UX designer from Butwal, based in Kirtipur, Kathmandu. Co-founder of Grooma and YourSarathi, and the maker of SajiloCloud.", body, current="developer", kind="profile", schema=[{"@type": "ProfilePage", "url": f"{url}developer/", "dateModified": DATE, "mainEntity": {"@id": f"{url}developer/#arun"}}])


def build(url):
    url = url.rstrip("/") + "/"
    images = OUT / "img"
    keep = {f.name: f.read_bytes() for f in images.glob("*") if f.suffix in (".webp", ".png")} if images.exists() else {}
    if OUT.exists():
        shutil.rmtree(OUT)
    images.mkdir(parents=True)
    for name, data in keep.items():
        (images / name).write_bytes(data)

    def put(path, text):
        f = OUT / path
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text, "utf-8", newline="\n")

    (OUT / "css").mkdir()
    (OUT / "js").mkdir()
    shutil.copytree(WEB / "fonts", OUT / "fonts")
    shutil.copy(WEB / "css/line.css", OUT / "css")
    shutil.copy(WEB / "css/motion.css", OUT / "css")
    shutil.copy(SRC / "site.css", OUT / "css")
    shutil.copy(SRC / "site.js", OUT / "js")
    for name in ("boot", "dom", "icons", "art", "feel", "rope", "prefs"):
        shutil.copy(WEB / f"js/{name}.js", OUT / "js")
    shutil.copy(WEB / "icons/icon.svg", images)
    shutil.copy(WEB / "icons/apple-touch-icon.png", images)
    svg = '<svg xmlns="http://www.w3.org/2000/svg" '
    strand = "".join(f"M{x} 8.300l6-2.600" for x in range(0, 180, 9))
    put("img/rope.svg", f'{svg}width="180" height="14"><path d="M0 7h180" stroke="#b0864a" stroke-width="3.200"/><path d="{strand}" stroke="#7d5b2b"/></svg>')
    put("img/sag.svg", f'{svg}viewBox="0 0 100 16" preserveAspectRatio="none"><path d="M0 3Q34 4 50 9 66 4 100 3" fill="none" stroke="#b0864a" stroke-width="4" vector-effect="non-scaling-stroke"/></svg>')
    put("img/peg.svg", f'{svg}viewBox="0 0 14 30"><path d="M2 2.500Q2 1 3.500 1H6v28H4Q2 29 2 26.500ZM12 2.500Q12 1 10.500 1H8v28h2q2 0 2-2.500Z" fill="#ecc083" stroke="#996831" stroke-width=".9"/><path d="M1 11.500h12M1 14h12" stroke="#7d8797" stroke-width="1.700" stroke-linecap="round"/></svg>')
    icon = (WEB / "icons/icon.svg").read_text("utf-8")
    put("img/logo.svg", re.sub(r"<rect width=.*?/>", "", icon, count=1))

    posts = read_posts()
    put("index.html", landing(url, posts))
    put("developer/index.html", developer(url))
    intro = {"help": ("How to use SajiloCloud", "Everything SajiloCloud can do and how to do it: files, throwing, the shared note and sheet, chores, admin, keyboard shortcuts and touch gestures.", "Everything it does, and how. Inside the app, press ? for the short version."),
             "privacy": ("Privacy", "SajiloCloud collects nothing. What your own server keeps, what your browser keeps, and who on your network can see it.", "Last updated 1 January 2027"),
             "terms": ("Terms", "The terms for using SajiloCloud in plain words. The source is public to read, and using it needs written permission.", "Last updated 1 January 2027")}
    for name, (title, desc, sub) in intro.items():
        text, toc = md((SRC / f"pages/{name}.md").read_text("utf-8"), "../")
        jump = ('<ul class="toc">' + "".join(f'<li><a href="#{s}">{e(t)}</a></li>' for s, t in toc) + "</ul>") if name == "help" else ""
        put(f"{name}/index.html", page(url, f"{name}/", f"{title} | SajiloCloud", desc, f'<article class="article">{crumbs("../", dict(help="Guide").get(name, title))}<h1>{title}</h1><p class="by">{sub}</p>{jump}<div class="body">{text}</div></article>', current=name))
    put("blog/index.html", page(url, "blog/", "Blog: home networks, files and the line | SajiloCloud", "Practical articles about sharing files at home, fixing connection problems, home servers, backups and privacy, and how SajiloCloud is made.",
        f'<section><div class="wrap">{crumbs("../", "Blog")}<h1>Blog</h1><p class="lead" style="margin-top:1rem">Useful things about home networks, moving files and not losing them. Some of it is about SajiloCloud. Most of it helps even if you never use it.</p><h2 class="shelf">New to this? Read these in order</h2>{post_rows([p for p in posts if "start" in p], "../", 3)}<h2 class="shelf">Everything else</h2>{post_rows([p for p in posts if "start" not in p], "../", 3)}</div></section>', current="blog",
        schema=[{"@type": "Blog", "@id": f"{url}blog/#blog", "name": "SajiloCloud blog", "url": f"{url}blog/", "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": f"{url}blog/{p['slug']}/"} for p in posts]}]))
    for n, p in enumerate(posts):
        text, _ = md(p["body"], "../../")
        nxt = posts[(n + 1) % len(posts)]
        body = f'<article class="article">{crumbs("../../", p["title"], True)}<h1>{e(p["title"])}</h1><p class="by">By <a href="../../developer/" rel="author">Arun Neupane</a>, <time datetime="{p["date"]}">1 January 2027</time>. {p["minutes"]} min read.</p><div class="answer" data-pegs><p>{e(p["answer"])}</p></div><div class="body">{text}</div><p class="next">Next on the line<br><a href="../{nxt["slug"]}/">{e(nxt["title"])}</a></p><p class="row"><a class="btn" href="../">All articles</a><a class="btn" href="../../">Home</a></p></article>'
        put(f"blog/{p['slug']}/index.html", page(url, f"blog/{p['slug']}/", p["title"], p["description"], body, kind="article", current="blog", extra=f'\n<meta property="article:published_time" content="{p["date"]}"><meta property="article:author" content="Arun Neupane">',
            schema=[{"@type": "BlogPosting", "headline": p["title"], "description": p["description"], "abstract": p["answer"], "datePublished": p["date"], "dateModified": p["date"], "url": f"{url}blog/{p['slug']}/", "mainEntityOfPage": f"{url}blog/{p['slug']}/", "image": f"{url}img/og.png", "wordCount": len(p["body"].split()), "author": {"@id": f"{url}developer/#arun"}, "publisher": {"@id": f"{url}developer/#arun"}, "isPartOf": {"@id": f"{url}blog/#blog"}}]))
    lost = page(url, "404.html", "Nothing is pegged here | SajiloCloud", "That page isn't on the line.", current="404", body='<section><div id="rope"></div><div class="nothing"><h1>Nothing is pegged here</h1><p>The page may have moved, or never hung here at all. The rope above plays if you pluck it.</p><div class="row"><a class="btn main" href="./">Go to the start</a><a class="btn" href="help/">Open the guide</a></div></div></section>')
    # A 404 page is served at any depth, so its links have to start from the site's own root.
    put("404.html", lost.replace("<meta charset", f'<base href="{url}"><meta charset', 1).replace('href="#main"', f'href="{url}404.html#main"'))

    paths = ["", "help/", "developer/", "blog/", *[f"blog/{p['slug']}/" for p in posts], "privacy/", "terms/"]
    put("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{url}{x}</loc><lastmod>{DATE}</lastmod></url>\n" for x in paths) + "</urlset>\n")
    put("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {url}sitemap.xml\n")
    stamp = format_datetime(datetime.fromisoformat(DATE).replace(tzinfo=timezone.utc))
    put("feed.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>SajiloCloud blog</title><link>{url}blog/</link><description>Home networks, files and the line.</description><language>en</language><atom:link href="{url}feed.xml" rel="self" type="application/rss+xml"/>\n'
        + "".join(f"<item><title>{e(p['title'])}</title><link>{url}blog/{p['slug']}/</link><guid>{url}blog/{p['slug']}/</guid><pubDate>{stamp}</pubDate><description>{e(p['description'])}</description></item>\n" for p in posts) + "</channel></rss>\n")
    brief = (f"# SajiloCloud\n\n> {FAQ[0][1]} It works without the internet and has no accounts. Made by Arun Neupane (arundada9000), a frontend developer and UI/UX designer in Kirtipur, Kathmandu, Nepal.\n\n"
             f"Licence: proprietary. The source is public to read, but any use needs written permission from Arun Neupane ({MAIL}).\n\n")
    put("llms.txt", brief + f"## Pages\n\n- [Guide]({url}help/): every feature, shortcut and gesture\n- [Developer]({url}developer/): about Arun Neupane\n- [Privacy]({url}privacy/): nothing is collected\n- [Terms]({url}terms/): permission is required\n- [Source code]({REPO})\n- [Arun's portfolio]({PORTFOLIO})\n\n## Articles\n\n"
        + "".join(f"- [{p['title']}]({url}blog/{p['slug']}/): {p['description']}\n" for p in posts) + "\n## Full text\n\n" + f"- [llms-full.txt]({url}llms-full.txt)\n")
    put("llms-full.txt", brief + "## Questions and answers\n\n" + "".join(f"### {q}\n\n{a}\n\n" for q, a in FAQ) + "# Guide\n\n" + (SRC / "pages/help.md").read_text("utf-8") + "\n" + "".join(f"# {p['title']}\n\n{p['answer']}\n\n{p['body']}\n\n" for p in posts))
    put(".nojekyll", "")
    print(f"Built {len(paths) + 1} pages in {OUT} for {url}")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    a.add_argument("--url", default="https://arundada9000.github.io/python-home-server/", help="the address the site will live at")
    build(a.parse_args().url)
