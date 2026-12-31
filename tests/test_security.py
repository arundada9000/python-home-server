import os

from tests.helpers import ServerCase


class Walls(ServerCase):
    def test_server_files_are_never_served(self):
        for path in ("/config.json", "/server.py", "/data/activity_log.json", "/api_handlers.py", "/.git/config"):
            self.assertEqual(self.get(path).status, 404, path)

    def test_no_way_out_of_the_folder(self):
        os.makedirs(self.top + "/Home-private", exist_ok=True)
        with open(self.top + "/Home-private/s.txt", "w") as f:
            f.write("secret")
        for path in ("/..%2f..%2f..%2f..%2fWindows/win.ini", "/files/../Home-private/s.txt", "/files/..%5cHome-private%5cs.txt",
                     "/files/C:/Windows/win.ini", "/files/C%3A%5CWindows%5Cwin.ini", "/site/..%2fserver.py", "/files/a.txt::$DATA"):
            r = self.get(path)
            self.assertIn(r.status, (400, 404), path)
            self.assertNotIn(b"secret", r.body)
        self.assertEqual(self.get("/api/list?path=../Home-private").status, 400)
        self.assertEqual(self.post("/api/rename", {"path": "", "old_name": "x", "to": "../.."}).status, 400 if self.has("x") else 404)

    def test_bin_cannot_reach_outside(self):
        self.put("keep.txt")
        for name in ("../keep.txt", "..\\keep.txt", "", ".", "..", None, ".index.json", "a/b"):
            self.assertIn(self.post("/api/purge", {"name": name}, X_Sajilo_Key="right-key").status, (400, 404), name)
            self.assertIn(self.post("/api/restore", {"name": name}).status, (400, 404), name)
        self.assertTrue(self.has("keep.txt"))

    def test_root_cannot_be_deleted(self):
        self.assertEqual(self.post("/api/delete", {"path": "", "name": ""}).status, 400)

    def test_other_websites_cannot_send_commands(self):
        r = self.post("/api/mkdir", {"path": "", "folder": "evil"}, Origin="http://evil.example")
        self.assertEqual(r.status, 403)
        self.assertEqual(self.post("/api/mkdir", {"path": "", "folder": "evil"}, Sec_Fetch_Site="cross-site").status, 403)
        self.assertFalse(self.has("evil"))
        mine = f"http://127.0.0.1:{self.cfg['port']}"
        self.assertEqual(self.post("/api/mkdir", {"path": "", "folder": "fine"}, Origin=mine).status, 200)

    def test_hidden_folders_need_the_key(self):
        self.put("useful-info/a.txt")
        names = lambda r: [i["name"] for i in r.data["items"]]
        self.assertNotIn("useful-info", names(self.get("/api/list")))
        self.assertEqual(self.get("/files/useful-info/a.txt").status, 404)
        self.assertEqual(self.get("/files/USEFUL-INFO/a.txt").status, 404)
        self.assertEqual(self.get("/api/zip?path=useful-info").status, 404)
        self.assertEqual(self.get("/api/list?path=useful-info").status, 404)
        self.assertIn("useful-info", names(self.get("/api/list", X_Sajilo_Key="right-key")))

    def test_uploaded_pages_are_sealed(self):
        self.put("page.html", "<script>1</script>")
        self.put("pic.svg", "<svg/>")
        for f in ("page.html", "pic.svg"):
            self.assertIn("sandbox", self.get("/files/" + f).getheader("Content-Security-Policy"))


class Admin(ServerCase):
    def test_sign_in_and_out(self):
        self.assertEqual(self.post("/api/login", {"key": "nope"}).status, 403)
        r = self.post("/api/login", {"key": "right-key"})
        cookie = r.getheader("Set-Cookie").split(";")[0]
        self.assertIn("HttpOnly", r.getheader("Set-Cookie"))
        self.assertTrue(self.get("/api/info", Cookie=cookie).data["admin"])
        self.assertEqual(self.post("/api/logout", {}, Cookie=cookie).status, 200)
        self.assertFalse(self.get("/api/info", Cookie=cookie).data["admin"])

    def test_cannot_lock_out_the_server(self):
        self.assertEqual(self.post("/api/neighbours", {"ip": "127.0.0.1", "blocked": True}, X_Sajilo_Key="right-key").status, 400)
        self.assertEqual(self.post("/api/neighbours", {"ip": "10.0.0.9", "blocked": True}).status, 403)
        self.assertEqual(self.post("/api/neighbours", {"ip": "10.0.0.9", "blocked": True}, X_Sajilo_Key="right-key").status, 200)
        self.post("/api/neighbours", {"ip": "10.0.0.9", "blocked": False}, X_Sajilo_Key="right-key")

    def test_guests_never_see_addresses(self):
        self.assertNotIn("ip", self.get("/api/neighbours").data[0])


class Guessing(ServerCase):
    def test_key_guessing_is_slowed(self):
        codes = [self.post("/api/login", {"key": str(i)}).status for i in range(8)]
        self.assertEqual(codes[-1], 429)


class ReadOnly(ServerCase):
    guests = {"upload": False, "edit": False, "delete": False}

    def test_guests_can_only_look(self):
        self.put("a.txt")
        self.assertEqual(self.get("/files/a.txt").body, b"hello")
        for path, body in (("/api/delete", {"path": "", "name": "a.txt"}), ("/api/mkdir", {"folder": "x"}),
                           ("/api/rename", {"old_name": "a.txt", "new_name": "b.txt"}), ("/api/save_json", {"filename": "a.txt"}),
                           ("/api/upload_chunk?id=aaaaaaaa&name=x&total=0", {}), ("/api/chores", {"op": "add"}), ("/api/purge", {"all": True})):
            self.assertEqual(self.post(path, body).status, 403, path)
        self.assertEqual(self.post("/api/mkdir", {"folder": "x"}, X_Sajilo_Key="right-key").status, 200)
