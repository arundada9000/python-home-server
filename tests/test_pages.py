"""The app's own pages, the website inside it, and links from version 1."""
import unittest

from tests.helpers import ServerCase


class Pages(ServerCase):
    def test_app_and_offline_files(self):
        for path, kind in (("/", "text/html"), ("/js/app.js", "javascript"), ("/css/line.css", "text/css"), ("/sw.js", "javascript"),
                           ("/manifest.webmanifest", "manifest"), ("/offline.html", "text/html"), ("/fonts/anek-latin.woff2", "font"), ("/site/", "text/html"), ("/site/help/", "text/html")):
            r = self.get(path)
            self.assertEqual(r.status, 200, path)
            self.assertIn(kind, r.headers["Content-Type"], path)

    def test_website_address_without_a_slash(self):
        r = self.get("/site/help")
        self.assertEqual((r.status, r.headers["Location"]), (302, "/site/help/"))

    def test_old_pages_lead_to_the_new_ones(self):
        for old, new in (("/Portal.html", "/#/links"), ("/Commands.html", "/#/commands"), ("/Todo.html", "/#/chores")):
            r = self.get(old)
            self.assertEqual((r.status, r.headers["Location"]), (302, new))

    def test_missing_page_is_drawn_for_people(self):
        r = self.get("/nothing-here", Accept="text/html")
        self.assertEqual(r.status, 404)
        self.assertIn(b"Nothing is pegged here", r.body)


if __name__ == "__main__":
    unittest.main()
