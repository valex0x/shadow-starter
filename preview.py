"""Serve a generated ES module scene on loopback. Canvas scenes can open directly."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path
import shutil
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != "127.0.0.1:"+str(self.server.server_port):
            return self.send_error(403)
        name=unquote(urlsplit(self.path).path)[1:] or "scene.html"
        path=(ROOT/name).resolve()
        if (not path.is_relative_to(ROOT) or not path.is_file() or
            any(p.startswith(".") or ":" in p or "\\" in p for p in name.split("/")) or
            path.suffix.lower() not in {".html",".js",".jpg",".jpeg",".webp",".png",".wav",".svg",".glb",".gltf",".bin"}):
            return self.send_error(404)
        mime="text/javascript" if path.suffix==".js" else mimetypes.guess_type(path)[0]
        self.send_response(200)
        self.send_header("Content-Type",mime or "application/octet-stream")
        self.send_header("Cache-Control","no-store")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.send_header("Content-Length",str(path.stat().st_size))
        self.end_headers()
        with path.open("rb") as source:
            shutil.copyfileobj(source,self.wfile)


if __name__=="__main__":
    with ThreadingHTTPServer(("127.0.0.1",0),Preview) as http:
        print(f"Open http://127.0.0.1:{http.server_port}/scene.html • Ctrl+C to stop",flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
