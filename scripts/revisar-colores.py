#!/usr/bin/env python3
"""Avisa de colores fijos que deberían salir del tema. Uso: python3 scripts/revisar-colores.py
Falla si, fuera de los temas (:root y [data-theme=…] de style.css), aparece:
 1. un mostaza o dorado escrito a mano (tiene que ser var(--gold) o var(--btn));
 2. un color de letra fijo en una regla que pinta con --gold, --btn o --red, o en un botón principal (.main);
 3. un tema al que le falta alguna variable.
 4. un tema que no sea el Clásico con un mostaza en --gold, --btn o --red.
Lo que sí es dorado de verdad (tipos, medallas) se marca en OK."""
import colorsys, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OK = (".mtypes", ".tc-", "--type-", ".dlog", ".scandoubt", ".syncdot", "[data-foil")
NEED = "dark gold ongold red onred btn onbtn bg page ink mute pocket line card foil f0 want".split()
bad = []
def mustard(h):
    h = h.lstrip("#"); h = "".join(c * 2 for c in h) if len(h) in (3, 4) else h
    a, s, v = colorsys.rgb_to_hsv(*(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
    return 32 < a * 360 < 55 and s > .5 and v > .47
for f in ("style.css", "escaner/escaner.css"):
    css = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group().count("\n"), (ROOT / f).read_text(encoding="utf-8"), flags=re.S)
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel, body = m.group(1).strip(), m.group(2); line = css.count("\n", 0, m.start(2)) + 1
        if re.fullmatch(r"(:root,)?\[data-theme=\w+\]", sel):
            miss = [v for v in NEED if not re.search(rf"--{v}:", body)]
            if miss: bad.append(f"{f}:{line} al tema {sel} le falta {', '.join(miss)}")
            if "clasico" not in sel:
                for v, h in re.findall(r"--(gold|btn|red):[^;]*?(#[0-9a-fA-F]{3,8})\b", body):
                    if mustard(h) and "ambar" not in sel: bad.append(f"{f}:{line} mostaza en --{v} del tema {sel}")
            continue
        if any(k in sel or k in body for k in OK): continue
        for h in re.findall(r"#[0-9a-fA-F]{3,8}\b", body):
            if mustard(h): bad.append(f"{f}:{line} mostaza fijo {h} en «{sel[-60:]}»")
        painted = re.search(r"background:var\(--(gold|btn|red)\)", body) or (re.search(r"\.main$", sel) and "background" not in body)
        if painted and re.search(r"(?<![-\w])color:#", body): bad.append(f"{f}:{line} letra fija sobre un color del tema en «{sel[-60:]}»")
print("\n".join(bad) or "Colores: todo sale del tema."); sys.exit(bool(bad))
