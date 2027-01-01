#!/usr/bin/env python3
"""Arma dist/static.sql con los archivos de public/ (minificados) para guardarlos en la tabla static_files de D1.

El Worker sirve la app desde esa tabla. Para publicar un cambio de la interfaz:
  1. python3 scripts/publish-static.py
  2. npx wrangler d1 execute mi-gimnasio --remote --file dist/static.sql
     (o subir el archivo con la importación de D1 por la API de Cloudflare)
"""
import base64, hashlib, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
pub, out = root / "public", root / "dist" / "static.sql"
q = lambda s: "'" + s.replace("'", "''") + "'"
CHUNK, paths = 80000, []
sql = "CREATE TABLE IF NOT EXISTS static_files (path TEXT PRIMARY KEY, body TEXT NOT NULL, sha TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));\n"
# Huella de todo public/: identifica la versión en index.html y sw.js, así el teléfono sabe que hay una nueva
build = hashlib.sha256(b"".join(f.name.encode() + f.read_bytes() for f in sorted(pub.rglob("*")) if f.is_file())).hexdigest()[:12]
for f in sorted(pub.rglob("*")):
    if f.is_dir() or f.suffix == ".ico":
        continue
    # PNG (íconos de la app) se guardan como texto base64 con prefijo b64:
    text = "b64:" + base64.b64encode(f.read_bytes()).decode() if f.suffix == ".png" else f.read_text().replace("__BUILD__", build)
    if f.suffix in (".js", ".css"):
        text = subprocess.run(["npx", "esbuild", "--minify", f"--loader={f.suffix[1:]}"], input=text, capture_output=True, text=True, check=True, cwd=root).stdout
    path = "/" + str(f.relative_to(pub))
    sha = hashlib.sha256(text.encode()).hexdigest()
    # D1 rechaza sentencias de más de 100 KB: un archivo grande se guarda en partes (path#00, path#01…) y la fila principal dice "parts:N"
    rows = [(path, text)]
    if len(text) > CHUNK:
        parts = [text[i:i + CHUNK] for i in range(0, len(text), CHUNK)]
        rows = [(path, f"parts:{len(parts)}")] + [(f"{path}#{k:02d}", t) for k, t in enumerate(parts)]
    for pth, body in rows:
        sql += f"INSERT INTO static_files (path, body, sha) VALUES ({q(pth)}, {q(body)}, {q(sha)}) ON CONFLICT(path) DO UPDATE SET body=excluded.body, sha=excluded.sha, updated_at=datetime('now');\n"
        paths.append(pth)
    print(f"{path:24} {len(text):>7} {sha[:12]}{f'  ({len(rows) - 1} partes)' if len(rows) > 1 else ''}")
sql += "DELETE FROM static_files WHERE path NOT IN (" + ", ".join(q(p) for p in paths) + ");\n"
out.parent.mkdir(exist_ok=True)
out.write_text(sql)
print("versión", build)
print(f"{out.relative_to(root)}  {len(sql)} bytes  md5 {hashlib.md5(sql.encode()).hexdigest()}")
