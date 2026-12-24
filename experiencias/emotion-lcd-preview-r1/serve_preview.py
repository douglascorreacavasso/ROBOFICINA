"""Loopback-only static preview, fixed allowlist; no uploads, command routes or hardware."""
import functools,http.server
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PATHS={'/','/index.html','/preview.mjs','/ui.mjs','/native/lcd.js','/native/pecas.js','/native/three/three.module.min.js','/native/three/addons/geometries/RoundedBoxGeometry.js','/native/three/addons/utils/BufferGeometryUtils.js'}
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.headers.get('Host')!=f'127.0.0.1:{self.server.server_port}':
   self.send_error(403);return
  if self.path not in PATHS:
   self.send_error(404);return
  if self.path=='/':self.path='/index.html'
  super().do_GET()
 def do_HEAD(self):self.send_error(405)
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('X-Content-Type-Options','nosniff')
  super().end_headers()
if __name__=='__main__':
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as s:
  print(f'Prévia experimental: http://127.0.0.1:{s.server_port}/',flush=True)
  try:s.serve_forever()
  except KeyboardInterrupt:pass
