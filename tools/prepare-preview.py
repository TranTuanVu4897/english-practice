"""Prepare the local demo HTML/public files after a direct esbuild preview build."""
from pathlib import Path
import shutil

project = Path(__file__).resolve().parent.parent
output = project / "dist"
if not (output / "assets" / "app.js").is_file():
    raise SystemExit("Build dist/assets/app.js first")
shutil.copytree(project / "public", output, dirs_exist_ok=True)
html = (project / "index.html").read_text(encoding="utf-8")
html = html.replace('/src/main.tsx', '/assets/app.js')
html = html.replace('</head>', '<link rel="stylesheet" href="/assets/app.css"/></head>')
(output / "index.html").write_text(html, encoding="utf-8")
print("Prepared local demo preview in dist")
