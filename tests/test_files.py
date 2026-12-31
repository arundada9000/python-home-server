import io
import os
import zipfile

from tests.helpers import ServerCase


class Files(ServerCase):
    def chunk(self, name, data, size=4, path="", pid="abcdef123456"):
        r = None
        for i in range(0, max(len(data), 1), size):
            r = self.req("POST", f"/api/upload_chunk?id={pid}&path={path}&name={name}&total={len(data)}&offset={i}", data[i:i + size])
            self.assertEqual(r.status, 200, r.body)
        return r

    def test_upload_resumes(self):
        q = "/api/upload_chunk?id=resume12345&name=big.bin&total=10"
        self.assertEqual(self.req("POST", q + "&offset=0", b"01234").data["have"], 5)
        self.assertEqual(self.post(q + "&ask=1").data["have"], 5)
        self.assertEqual(self.req("POST", q + "&offset=0", b"01234").status, 409)
        self.assertTrue(self.req("POST", q + "&offset=5", b"56789").data["done"])
        self.assertEqual(self.get("/files/big.bin").body, b"0123456789")

    def test_upload_never_overwrites_and_keeps_folders(self):
        self.put("same.txt", "old")
        self.assertEqual(self.chunk("same.txt", b"new").data["name"], "same (2).txt")
        self.assertEqual(self.get("/files/same.txt").body, b"old")
        self.chunk("Trip/day1/a.txt", b"deep", pid="folder123456")
        self.assertTrue(self.has("Trip/day1/a.txt"))
        self.chunk("empty.txt", b"", pid="empty1234567")
        self.assertTrue(self.has("empty.txt"))

    def test_bad_names(self):
        for name in ("CON", "a%3Cb.txt", "..", "dot.", "nul.txt"):
            self.assertEqual(self.post(f"/api/upload_chunk?id=badname12345&name={name}&total=1&offset=0").status, 400, name)

    def test_form_upload(self):
        tricky = b"line\r\n--not-the-mark\r\n\x00\xff" * 30000
        body = (b'--XX\r\nContent-Disposition: form-data; name="n"\r\n\r\nskip\r\n--XX\r\nContent-Disposition: form-data; '
                b'name="file"; filename="t;r.bin"\r\n\r\n' + tricky + b"\r\n--XX--\r\n")
        r = self.req("POST", "/api/upload", body, {"Content-Type": "multipart/form-data; boundary=XX"})
        self.assertEqual(r.data["saved"], ["t;r.bin"])
        self.assertEqual(self.get("/files/t%3Br.bin").body, tricky)

    def test_ranges(self):
        self.put("r.bin", b"0123456789")
        for ask, status, body in (("bytes=2-4", 206, b"234"), ("bytes=7-", 206, b"789"), ("bytes=-3", 206, b"789"),
                                  ("bytes=5-999", 206, b"56789"), ("bytes=50-", 416, b"")):
            r = self.get("/files/r.bin", Range=ask)
            self.assertEqual((r.status, r.body), (status, body), ask)
        r = self.get("/files/r.bin")
        self.assertEqual(self.get("/files/r.bin", If_None_Match=r.getheader("ETag")).status, 304)

    def test_old_links_still_open(self):
        self.put("old link.txt", "still here")
        self.assertEqual(self.get("/old%20link.txt").body, b"still here")

    def test_bin_returns_things_where_they_were(self):
        self.put("deep/er/x.txt", "one")
        gone = self.post("/api/delete", {"path": "deep/er", "name": "x.txt"}).data["binned"][0]["name"]
        self.assertFalse(self.has("deep/er/x.txt"))
        self.assertEqual(self.get("/api/recycle_bin").data[0]["from"], "deep/er/x.txt")
        self.put("deep/er/x.txt", "two")
        r = self.post("/api/restore", {"name": gone})
        self.assertEqual(r.data["restored"], ["deep/er/x (2).txt"])
        self.assertEqual(self.get("/files/deep/er/x.txt").body, b"two")

    def test_erase_needs_admin(self):
        self.put("e.txt")
        name = self.post("/api/delete", {"path": "", "name": "e.txt"}).data["binned"][0]["name"]
        self.assertEqual(self.post("/api/purge", {"name": name}).status, 403)
        self.assertEqual(self.post("/api/purge", {"name": name}, X_Sajilo_Key="right-key").status, 200)

    def test_rename_move_copy(self):
        self.put("m/a.txt", "A")
        self.put("m/b.txt", "B")
        self.post("/api/comments", {"path": "m/a.txt", "text": "nice"})
        self.assertEqual(self.post("/api/rename", {"path": "m", "old_name": "a.txt", "new_name": "b.txt"}).status, 409)
        self.assertEqual(self.post("/api/rename", {"path": "m", "old_name": "a.txt", "new_name": "A.txt"}).status, 200)
        self.post("/api/mkdir", {"path": "", "folder": "n"})
        self.assertEqual(self.post("/api/rename", {"path": "m", "old_name": "A.txt", "to": "n"}).data["path"], "n/A.txt")
        self.assertEqual(self.get("/api/comments?path=n/A.txt").data[0]["text"], "nice")
        self.assertEqual(self.post("/api/rename", {"path": "", "old_name": "n", "to": "n"}).status, 400)
        self.assertEqual(self.post("/api/copy", {"items": [{"path": "n", "name": "A.txt"}], "to": "n"}).status, 200)
        self.assertTrue(self.has("n/A (2).txt"))

    def test_save_conflict(self):
        path = self.put("doc.md", "v1")
        r = self.post("/api/save_json", {"filename": "doc.md", "raw": True, "content": "v2", "mtime": int(os.path.getmtime(path))})
        self.assertEqual(r.status, 200)
        os.utime(path, (1, 1))
        self.assertEqual(self.post("/api/save_json", {"filename": "doc.md", "raw": True, "content": "v3", "mtime": r.data["mtime"]}).status, 409)

    def test_zip(self):
        self.put("z/in/a.txt", "A")
        self.put("z/b.txt", "B")
        r = self.post("/api/zip", {"items": [{"path": "", "name": "z"}], "filename": "नमस्ते.zip"})
        with zipfile.ZipFile(io.BytesIO(r.body)) as z:
            self.assertEqual(sorted(n for n in z.namelist()), ["z/b.txt", "z/in/a.txt"])

    def test_search_and_folders(self):
        self.put("s/Holiday Photo.jpg")
        self.assertEqual(self.get("/api/search?q=photo%20hol").data[0]["path"], "s")
        self.assertEqual(self.get("/api/search?q=").data, [])
        self.assertIn("s", self.get("/api/all_folders").data)

    def test_thumb_and_qr(self):
        from PIL import Image
        buf = io.BytesIO()
        Image.new("RGB", (2000, 1000), "red").save(buf, "JPEG")
        self.put("p.jpg", buf.getvalue())
        r = self.get("/api/thumb?path=p.jpg")
        self.assertEqual(Image.open(io.BytesIO(r.body)).size, (480, 240))
        self.put("broken.jpg", b"nope")
        self.assertEqual(self.get("/api/thumb?path=broken.jpg").status, 302)
        self.assertIn(b"<svg", self.get("/api/qr?text=hi").body)

    def test_chores(self):
        self.post("/api/chores", {"op": "add", "id": "c1", "text": "Fix tap"})
        rows = self.post("/api/chores", {"op": "edit", "id": "c1", "done": True}, X_Sajilo_Name="Asha").data
        self.assertEqual((rows[0]["done"], rows[0]["done_by"]), (True, "Asha"))
        self.assertEqual(self.post("/api/chores", {"op": "clear"}).data, [])
        self.assertEqual(self.post("/api/chores", {"op": "remove", "id": "c1"}).status, 404)

    def test_bad_requests_get_answers(self):
        self.assertEqual(self.req("POST", "/api/mkdir", b"{nope").status, 400)
        self.assertEqual(self.req("POST", "/api/mkdir", b"[1]").status, 400)
        self.assertEqual(self.post("/api/nothing").status, 404)
        self.assertEqual(self.get("/api/sysinfo").status, 200)
