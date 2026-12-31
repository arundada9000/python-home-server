"""Checks the built website and the app's file lists. Run: python tests/check_site.py"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent.parent
SITE, WEB = ROOT / "site", ROOT / "web"
wrong = []


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.links, self.ids, self.h1, self.data, self.meta, self.title, self._in = [], set(), 0, [], {}, "", ""
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self._in = tag if tag == "title" else "ld" if a.get("type") == "application/ld+json" else ""
        if a.get("id"):
            self.ids.add(a["id"])
        self.h1 += tag == "h1"
        self.links += [a[k] for k in ("href", "src") if a.get(k)]
        if tag == "meta" and a.get("name"):
            self.meta[a["name"]] = a.get("content", "")
        if tag == "img" and "alt" not in a:
            wrong.append(f"an image has no alt text: {a.get('src')}")

    def handle_data(self, data):
        if self._in == "title":
            self.title += data
        if self._in == "ld":
            self.data.append(data)
        self._in = "" if self._in == "ld" else self._in

    def handle_endtag(self, tag):
        self._in = ""


pages = {f: Page(f.read_text("utf-8")) for f in SITE.rglob("*.html")}
titles, descriptions = {}, {}
for f, p in pages.items():
    name = f.relative_to(SITE).as_posix()
    if p.h1 != 1:
        wrong.append(f"{name}: has {p.h1} main headings")
    for seen, value, what in ((titles, p.title, "title"), (descriptions, p.meta.get("description", ""), "description")):
        if not value or value in seen:
            wrong.append(f"{name}: {what} is missing or the same as {seen.get(value)}")
        seen[value] = name
    for block in p.data:
        graph = json.loads(block)["@graph"]
        known = {x["@id"] for x in graph if "@id" in x}
        for ref in re.findall(r'\{"@id": "([^"]+)"\}', block):
            if ref not in known and not ref.endswith("#blog"):
                wrong.append(f"{name}: structured data points at {ref}, which isn't there")
    if f.name == "404.html":
        continue
    for link in p.links:
        u = urlparse(link)
        if u.scheme or link.startswith("//"):
            continue
        target = (f.parent / unquote(u.path)).resolve() if u.path else f
        target = target / "index.html" if target.is_dir() else target
        if not target.exists():
            wrong.append(f"{name}: broken link {link}")
        elif u.fragment and target in pages and u.fragment not in pages[target].ids:
            wrong.append(f"{name}: no heading called #{u.fragment}")

count = len(ElementTree.parse(SITE / "sitemap.xml").getroot())
if count != len(pages) - 1:
    wrong.append(f"sitemap.xml lists {count} pages, the site has {len(pages) - 1}")
ElementTree.parse(SITE / "feed.xml")

# A wrong name in the service worker's list stops the whole app from working offline.
worker = (WEB / "sw.js").read_text("utf-8")
shell = re.search(r"const SHELL = \[(.*)\];", worker)[1]
listed = set(re.findall(r"'(/[^']*\.\w+)'", shell))
for group, base in re.findall(r"\.\.\.\[([^\]]+)\]\.map\(f => `(/[^$]*)\$", shell):
    listed |= {f"{base}{n}.js" for n in re.findall(r"'(\w+)'", group)}
for path in listed:
    if not (WEB / path[1:]).exists():
        wrong.append(f"sw.js lists {path}, which doesn't exist")
for f in (WEB / "js").rglob("*.js"):
    if "/" + f.relative_to(WEB).as_posix() not in listed:
        wrong.append(f"sw.js doesn't list {f.relative_to(WEB).as_posix()}")
for icon in json.loads((WEB / "manifest.webmanifest").read_text("utf-8"))["icons"]:
    if not (WEB / icon["src"][1:]).exists():
        wrong.append(f"the manifest lists {icon['src']}, which doesn't exist")

print("\n".join(wrong) or f"{len(pages)} pages, {len(listed)} offline files: all good.")
sys.exit(bool(wrong))
