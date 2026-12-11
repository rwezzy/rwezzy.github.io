"""Local QA only: delay the derived arm asset to verify the loading UI."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
import argparse, time
parser=argparse.ArgumentParser()
parser.add_argument('--port',type=int,default=8146)
parser.add_argument('--delay',type=float,default=0)
args=parser.parse_args()
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0].endswith('/mobile-loading/arm.glb'):
            time.sleep(args.delay)
        super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
handler=partial(Handler,directory=str(Path(__file__).resolve().parents[2]))
print(f'Local loading QA: http://127.0.0.1:{args.port}/studio-loading-preview.html?mode=full; arm delay {args.delay}s',flush=True)
ThreadingHTTPServer(('127.0.0.1',args.port),handler).serve_forever()
