"""Build a WebOS component from the pinned standalone edition (offline vendor cache)."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out', required=True, type=Path)
out = parser.parse_args().out.resolve()
if out.exists() or out.is_relative_to(root):
    parser.error('Choose a new external output directory.')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=root, text=True).strip()


if git('status', '--porcelain'):
    raise SystemExit('Commit the component sources before packaging.')
with tempfile.TemporaryDirectory(dir=out.parent) as temp:
    subprocess.run(['node', 'devshell/edition.mjs', '--offline', '--out', temp], cwd=root, check=True)
    build = Path(temp) / 'component'
    build.mkdir()
    native = Path(temp, 'bimcraft-browser-edition-vdev').rename(build / 'native')
    for unused in ['.htaccess', 'web.config', 'sw.js']:
        (native / unused).unlink()
    page = native / 'index.html'
    html = page.read_text().replace('<html ', '<html data-editor="bimcraft" ', 1)
    html = html.replace('<head>', '<head><script src="scoped-editor-storage.js"></script><script src="workspace-storage.js"></script>', 1)
    # Desktop owns offline storage. The standalone edition retains its worker.
    html = html.replace('id="cc-offline"', 'id="unused-offline"')

    def external(match):
        attrs, body = match.groups()
        if 'src=' in attrs or 'application/json' in attrs or 'importmap' in attrs:
            return match[0]
        code = body.encode()
        filename = 'startup-' + hashlib.sha256(code).hexdigest()[:16] + '.js'
        (native / filename).write_bytes(code)
        return f'<script{attrs} src="./{filename}"></script>'

    html = re.sub(r'<script\b([^>]*)>(.*?)</script>', external, html, flags=re.S)
    page.write_text(html)
    shutil.copyfile(root / 'webos/workspace-storage.js', native / 'workspace-storage.js')
    shutil.copyfile(root / 'webos/app.mjs', build / 'index.mjs')
    files = []
    for file in sorted(build.rglob('*')):
        if file.is_file():
            data = file.read_bytes()
            files.append(dict(path=file.relative_to(build).as_posix(), bytes=len(data),
                              sha256=hashlib.sha256(data).hexdigest()))
    receipt = {'schema': 'webos-component-build/1', 'component': 'bimcraft',
               'sourceCommit': git('rev-parse', 'HEAD'), 'sourceTree': git('rev-parse', 'HEAD^{tree}'),
               'vendorSHA256': hashlib.sha256((root/'devshell/vendor.json').read_bytes()).hexdigest(),
               'files': files}
    (build / 'component-build.json').write_text(json.dumps(receipt, indent=2) + '\n')
    build.rename(out)
