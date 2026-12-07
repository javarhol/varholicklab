#!/usr/bin/env python3
"""
Local preview server with in-page WYSIWYG editing.

Usage:
    python3 scripts/edit_server.py [port]      # default port 8765
    (or double-click "Edit Website.command" in the repo root)

Then open http://127.0.0.1:8765/ and every HTML page gets an editor toolbar
(bottom right):

  - Edit page     click any text on the page and type; Bold / Italic / Link
                  buttons pop up over selected text; click a photo to replace it.
  - + News        add a news item (writes news.json, then rebuilds the news
                  sections of index.html and news.html via update_news.py).
  - + Publication / + Team member   (on those pages) add a formatted card.
  - Publish       commit the changed site files and push them to GitHub,
                  which updates varholicklab.org.

Files are only ever overwritten, never created, except for uploads (images,
thumbnails, PDFs), which never overwrite an existing file. Everything is
under git, so any save can be reverted.

Notes:
  - Responses are served with no-store caching, so edits always show up
    on refresh.
  - The editor script (scripts/editor.js) is injected before </body> at
    serve time only; it strips itself out again before saving.
  - The server only listens on 127.0.0.1, so nobody else can reach it.
"""
import base64
import http.server
import importlib.util
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDITOR_JS = os.path.join(ROOT, "scripts", "editor.js")
NEWS_JSON = os.path.join(ROOT, "news.json")
INJECT = b'<script src="/_editor.js" data-vl-editor></script>\n</body>'

UPLOAD_DIRS = {"images", "pub_thumbnails", "pdfs"}
# What "Publish" commits: site content only, never .DS_Store or local settings.
PUBLISH_PATHS = ["*.html", "news.json", "images", "pub_thumbnails", "pdfs", ":(exclude)*.DS_Store"]


def _load_update_news():
    spec = importlib.util.spec_from_file_location(
        "update_news", os.path.join(ROOT, "scripts", "update_news.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _git(*args):
    p = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr).rstrip()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    # ------------------------------------------------------------------ GET
    def do_GET(self):
        clean = self.path.split("?", 1)[0].split("#", 1)[0]
        if clean == "/_editor.js":
            return self._serve_bytes(open(EDITOR_JS, "rb").read(), "text/javascript")
        if clean == "/_news":
            with open(NEWS_JSON, encoding="utf-8") as f:
                return self._respond(200, {"ok": True, "items": json.load(f)})
        if clean == "/_status":
            return self._respond(200, self._status())
        target = self._resolve(clean)
        if target and target.endswith(".html") and os.path.isfile(target):
            page = open(target, "rb").read()
            if b"</body>" in page:
                page = page.replace(b"</body>", INJECT, 1)
            return self._serve_bytes(page, "text/html; charset=utf-8")
        return super().do_GET()

    # ----------------------------------------------------------------- POST
    def do_POST(self):
        route = self.path.split("?", 1)[0]
        handlers = {
            "/_save": self._save,
            "/_upload": self._upload,
            "/_news": self._news,
            "/_publish": self._publish,
        }
        if route not in handlers:
            self.send_error(404)
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception as exc:  # malformed request
            return self._respond(400, {"ok": False, "error": str(exc)})
        try:
            return handlers[route](data)
        except Exception as exc:
            return self._respond(500, {"ok": False, "error": f"{type(exc).__name__}: {exc}"})

    def _save(self, data):
        target = self._resolve(data["path"].split("?", 1)[0])
        html = data["html"]
        if not target or not target.endswith(".html"):
            return self._respond(400, {"ok": False, "error": "not an html path"})
        if not os.path.isfile(target):
            return self._respond(403, {"ok": False, "error": "refusing to create new files"})
        if "<body" not in html or "</html>" not in html:
            return self._respond(400, {"ok": False, "error": "payload does not look like a full page"})
        with open(target, "w", encoding="utf-8") as f:
            f.write(html)
        rel = os.path.relpath(target, ROOT)
        print(f"  saved {rel} ({len(html)} chars)")
        return self._respond(200, {"ok": True, "file": rel})

    def _upload(self, data):
        folder = data.get("dir")
        if folder not in UPLOAD_DIRS:
            return self._respond(400, {"ok": False, "error": "bad upload folder"})
        name = os.path.basename(data.get("name", "")).strip()
        name = re.sub(r"[^A-Za-z0-9._ -]+", "-", name).strip(" .-") or "upload"
        stem, ext = os.path.splitext(name)
        os.makedirs(os.path.join(ROOT, folder), exist_ok=True)
        candidate, n = name, 2
        while os.path.exists(os.path.join(ROOT, folder, candidate)):
            candidate = f"{stem}-{n}{ext}"
            n += 1
        blob = base64.b64decode(data["data"])
        with open(os.path.join(ROOT, folder, candidate), "wb") as f:
            f.write(blob)
        rel = f"{folder}/{candidate}"
        print(f"  uploaded {rel} ({len(blob) // 1024} KB)")
        return self._respond(200, {"ok": True, "path": rel})

    def _news(self, data):
        items = data["items"]
        if not isinstance(items, list):
            return self._respond(400, {"ok": False, "error": "items must be a list"})
        clean = []
        for it in items:
            if not (it.get("date") and it.get("title") and it.get("body")):
                return self._respond(400, {"ok": False, "error": "every item needs a date, title and text"})
            row = {"date": it["date"].strip(), "title": it["title"].strip(), "body": it["body"].strip()}
            if (it.get("link") or "").strip():
                row["link"] = it["link"].strip()
                row["link_text"] = (it.get("link_text") or "").strip() or "Learn More"
            clean.append(row)
        with open(NEWS_JSON, "w", encoding="utf-8") as f:
            json.dump(clean, f, indent=2, ensure_ascii=False)
            f.write("\n")
        _load_update_news().main()
        return self._respond(200, {"ok": True, "count": len(clean)})

    def _status(self):
        _, branch = _git("rev-parse", "--abbrev-ref", "HEAD")
        _, out = _git("status", "--porcelain", "--", *PUBLISH_PATHS)
        files = [line[3:].strip('"') for line in out.splitlines() if line.strip()]
        code, ahead = _git("rev-list", "--count", "@{u}..HEAD")
        return {"ok": True, "branch": branch, "files": files,
                "unpushed": int(ahead) if code == 0 and ahead.isdigit() else 0}

    def _publish(self, data):
        msg = (data.get("message") or "").strip() or "Update website content"
        log = []
        code, out = _git("add", "-A", "--", *PUBLISH_PATHS)
        log.append(out)
        if code:
            return self._respond(500, {"ok": False, "error": out})
        if _git("diff", "--cached", "--quiet")[0] != 0:
            code, out = _git("commit", "-m", msg)
            log.append(out)
            if code:
                return self._respond(500, {"ok": False, "error": out})
        code, out = _git("push", "origin", "HEAD")
        log.append(out)
        if code:
            return self._respond(500, {"ok": False, "error": "Committed, but the push failed:\n" + out})
        print("  published:", msg)
        return self._respond(200, {"ok": True, "log": "\n".join(x for x in log if x)})

    # -------------------------------------------------------------- helpers
    def _resolve(self, urlpath):
        """Map a URL path to a real file under ROOT (dirs -> index.html)."""
        path = self.translate_path(urlpath)
        if os.path.isdir(path):
            path = os.path.join(path, "index.html")
        real = os.path.realpath(path)
        if real != os.path.realpath(ROOT) and not real.startswith(os.path.realpath(ROOT) + os.sep):
            return None
        return real

    def _serve_bytes(self, body, ctype):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _respond(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Editing preview at http://127.0.0.1:{port}/  (Ctrl-C to stop)")
    server.serve_forever()


if __name__ == "__main__":
    main()
