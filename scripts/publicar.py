#!/usr/bin/env python3
"""Prepara la web en _site/. Lo usan Cloudflare Pages (holoalbum.carlosvj.com) y GitHub Pages (la dirección antigua).
  publicar.py          la app
  publicar.py mudanza  solo la página que lleva a la dirección nueva, para la dirección antigua
Variables, todas opcionales: SUPABASE_URL y SUPABASE_KEY (tu propio servidor), UMAMI (id del sitio en Umami)
y, para las cuentas, CLOUD_URL, CLOUD_KEY, GOOGLE_CLIENT_ID y PRIVACY_EMAIL: o están las cuatro o se publica sin cuentas."""
import html, json, os, pathlib, shutil, sys

ROOT, SITE = pathlib.Path(__file__).resolve().parent.parent, "_site"
OUT = ROOT / SITE
NEW, OLD = "https://holoalbum.carlosvj.com/", "https://cvjimeno.github.io/pokealbum/"
env = lambda k: os.environ.get(k, "").strip()

if OUT.exists():
    shutil.rmtree(OUT)
if sys.argv[1:] == ["mudanza"]:
    page = (ROOT / "mudanza/index.html").read_text(encoding="utf-8")
    for f in ("index.html", "404.html", "escaner/index.html"):
        (OUT / f).parent.mkdir(parents=True, exist_ok=True)
        (OUT / f).write_text(page, encoding="utf-8")
    for f in ROOT.glob("google*.html"):  # verificación de Search Console
        shutil.copy(f, OUT)
    shutil.copy(ROOT / "version.json", OUT)  # quien tenga la app abierta verá que hay versión nueva; al recargar, llega a la mudanza
    print("Mudanza lista")
    sys.exit()

for k in ("SUPABASE_KEY", "CLOUD_KEY"):
    if env(k).startswith("sb_secret_") or "service_role" in env(k):
        sys.exit(f"ERROR: {k} es la clave secreta; usa la publicable")
skip = {".git", ".github", ".wrangler", "node_modules", SITE, "docs", "supabase", "scripts", "mudanza", "README.md", "README.en.md"}
shutil.copytree(ROOT, OUT, ignore=lambda d, fs: [f for f in fs if pathlib.Path(d) == ROOT and f in skip])

cloud = {k: env(k) for k in ("CLOUD_URL", "CLOUD_KEY", "GOOGLE_CLIENT_ID")}
privacy = OUT / "privacidad.html"
if all(cloud.values()) and env("PRIVACY_EMAIL"):
    privacy.write_text(privacy.read_text(encoding="utf-8").replace("%CORREO%", html.escape(env("PRIVACY_EMAIL"))), encoding="utf-8")
else:  # sin las cuatro variables: sin cuentas y sin política de privacidad
    cloud = dict.fromkeys(cloud, "")
    privacy.unlink()
conf = {k: env(k) for k in ("SUPABASE_URL", "SUPABASE_KEY", "UMAMI")} | cloud
(OUT / "config.js").write_text("".join(f"export const {k} = {json.dumps(v)};\n" for k, v in conf.items()), encoding="utf-8")
print((OUT / "config.js").read_text(encoding="utf-8"))

if not env("CF_PAGES"):  # mientras la dirección antigua siga sirviendo la app, que se anuncie con la suya
    for f in ("index.html", "escaner/index.html", "sitemap.xml"):
        p = OUT / f
        p.write_text(p.read_text(encoding="utf-8").replace(NEW, OLD), encoding="utf-8")

# todos los sets en un archivo: una descarga en vez de una por set
S = OUT / "sets"
al = {x["code"]: json.loads((S / f"{x['code']}.json").read_text(encoding="utf-8")) for x in json.loads((S / "index.json").read_text(encoding="utf-8"))}
(S / "all.json").write_text(json.dumps(al, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
files = [p for p in OUT.rglob("*") if p.is_file()]
print(len(al), "sets ·", len(files), "archivos ·", max(p.stat().st_size for p in files) // 1024, "KB el mayor")
