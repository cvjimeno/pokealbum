// Buscador: entiende lo que se escribe («pikachu 2000», «charizard sar», «eevee evoluciones», «gengar -vmax») sin servidor ni IA.
// parse() convierte el texto en términos; search() los aplica al índice. No toca la página: lo que se ve lo pinta app.js.

const plain = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’‘`´]/g, "").replace(/\s*♀/g, "f").replace(/\s*♂/g, "m");
// palabras, separando también donde cambia la escritura: «リザードンVMAX» = «リザードン» + «vmax»
const RUN = /[\p{Script=Latin}\p{N}]+|(?:(?!\p{Script=Latin})[\p{L}\p{M}])+/gu;
const wordsOf = t => plain(t).match(RUN) || [];
const pad = t => " " + wordsOf(t).join(" ") + " ";
const isLatin = t => /^[\p{Script=Latin}\p{N}]+$/u.test(t);

/* ---------- vocabulario ---------- */
const has = (...ws) => x => ws.some(w => x.words.includes(` ${w} `));
const inRg = (...ks) => x => ks.includes(x.c.rg);
const RAW_UR = new Set(["UR", "Ultra Rare"]);
const totalOf = no => /^\D*(\d+)\/\D*(\d+)/.exec(no || "");
// «UR» es dorada en japonés y ultra rara en inglés, y «HR» es arcoíris en japonés y dorada en inglés: valen las dos
const RARITIES = [
  ["c|comun|comunes|common", "C", inRg("C")], ["u|infrecuente|infrecuentes|uncommon", "U", inRg("U")], ["r|rara|rare", "R", inRg("R")],
  ["holo|holos|holografica|holograficas", "Holo", inRg("Holo")], ["rr|doble rara|double rare", "RR", inRg("RR")], ["rrr|triple rara|triple rare", "RRR", x => x.c.rar === "RRR"], ["ace|ace spec", "ACE", inRg("ACE")],
  ["ar|ir|ilustracion rara|illustration rare", "AR / IR", inRg("AR")], ["sr|ultra rara|ultra rare", "SR", inRg("SR")],
  ["sar|sir|ilustracion especial|ilustracion especial rara|special illustration rare|special illustration", "SAR / SIR", inRg("SAR")],
  ["ur", "UR", x => x.c.rg === "UR" || RAW_UR.has(x.c.rar)], ["dorada|doradas|gold|hyper rare|hiper rara", "Dorada", inRg("UR")],
  ["hr", "HR", x => x.c.rg === "HR" || x.c.rar === "HR"], ["arcoiris|rainbow|rainbow rare", "Arcoíris", inRg("HR")],
  ["shiny|shinies|variocolor|variocolores", "Shiny", inRg("S", "SSR", "Shining")], ["ssr", "SSR", inRg("SSR")], ["ma|mar|mega attack|mega ataque", "MA / MAR", inRg("MA")], ["mur|mhr|mega hiper rara|mega hyper rare", "MUR / MHR", inRg("MUR")],
  ["bwr", "BWR", inRg("BWR")], ["fur", "FUR", inRg("FUR")], ["promo|promos", "Promo", inRg("Promo")], ["amazing|amazing rare", "Amazing", inRg("Amazing")], ["gold star", "Star ★", inRg("Star")],
  ["ilustracion|ilustraciones|illustration", "Ilustración (AR, SAR)", inRg("AR", "SAR")], ["full art|fullart|full arts", "Full art (SR, AR, SAR)", inRg("SR", "AR", "SAR")],
  ["secreta|secretas|secret|secret rare", "Secretas", x => { const m = totalOf(x.c.no); return ["Secret", "Secreta"].includes(x.c.rg) || !!m && +m[1] > +m[2] }],
];
// tipo de la carta (color); los que no existen como color en las cartas (volador, hielo…) se miran en la Pokédex
const CARD_TYPES = [["planta|hierba|grass", "G", "Planta"], ["fuego|fire", "R", "Fuego"], ["agua|water", "W", "Agua"], ["rayo|electrico|electrica|lightning|electric", "L", "Rayo"], ["psiquico|psiquica|psychic", "P", "Psíquico"], ["lucha|fighting", "F", "Lucha"],
  ["oscuro|oscura|oscuridad|siniestro|dark|darkness", "D", "Oscuro"], ["metal|metalico|metalica|acero|steel", "M", "Metálico"], ["dragon", "N", "Dragón"], ["incoloro|incolora|colorless", "C", "Incoloro"]];
// en los datos las energías salen casi todas como incoloras: se reconocen, igual que su tipo, por el nombre
const ENERGY = /(energy|エネルギー|에너지)(\s*◇)?$|^(energ[ií]a|unit energy)\s/i, isEnergy = c => !c.dex && ENERGY.test(c.nm.normalize("NFC"));
const ENERGY_CJK = { G: /草|풀/, R: /炎|불꽃/, W: /水|물/, L: /雷|번개/, P: /超|초/, F: /闘|격투/, D: /悪|악/, M: /鋼|강철/ };
const DEX_TYPES = [["hielo|ice", "ice", "Hielo"], ["veneno|poison", "poison", "Veneno"], ["tierra|ground", "ground", "Tierra"], ["volador|voladores|flying", "flying", "Volador"], ["bicho|bichos|bug", "bug", "Bicho"], ["roca|rock", "rock", "Roca"], ["fantasma|fantasmas|ghost", "ghost", "Fantasma"], ["hada|hadas|fairy", "fairy", "Hada"]];
const isPair = x => (x.c.dex?.length || 0) > 1;
const MECHS = [["vmax", "VMAX", has("vmax")], ["vstar", "VSTAR", has("vstar")], ["v", "V", x => has("v")(x) && !has("v union")(x)], ["v union|vunion", "V-UNIÓN", has("v union")], ["gx", "GX", has("gx")], ["ex", "ex / EX", has("ex")],
  ["mega|megas", "Mega", x => has("mega")(x) || x.words.startsWith(" m ") || /^(メガ|메가)/.test(x.c.nm) && !x.jaMega], ["break", "BREAK", has("break")], ["lvx|lv x", "LV.X", has("lv x")], ["prime", "Prime", inRg("Prime")], ["legend", "LEGEND", has("legend")],
  ["radiante|radiantes|radiant", "Radiantes", x => x.c.rg === "Radiant" || has("radiant", "radiante")(x)], ["prisma|prism|prism star", "Prisma ◇", inRg("Prism", "Prism Star")], ["tag team|tagteam", "TAG TEAM", x => isPair(x) && has("gx")(x)]];
const LANG_WORDS = [["ingles|inglesa|inglesas|english|eng", "EN", "Inglés"], ["espanol|espanola|espanolas|castellano|spanish|esp", "ES", "Español"], ["japones|japonesa|japonesas|japanese|jap|jp|jpn", "JP", "Japonés"], ["coreano|coreana|coreanas|korean|kr|kor", "KR", "Coreano"], ["chino|china|chinas|chinese|cn", "CN", "Chino"]];
const REGIONS = [["kanto", 1], ["johto", 2], ["hoenn", 3], ["sinnoh", 4], ["teselia|unova", 5], ["kalos", 6], ["alola", 7, "alola"], ["galar", 8, "galar"], ["paldea", 9, "paldea"], ["hisui", 0, "hisui"]];
const REGION_OF = ["Hisui", "Kanto", "Johto", "Hoenn", "Sinnoh", "Teselia", "Kalos", "Alola", "Galar", "Paldea"];
const ORD = { primera: 1, segunda: 2, tercera: 3, cuarta: 4, quinta: 5, sexta: 6, septima: 7, octava: 8, novena: 9, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 };
const THEME_WORDS = [["inicial|iniciales|starter|starters", "ini"], ["legendario|legendarios|legendary|legendaries", "leg"], ["mitico|miticos|singular|singulares|mythical", "myth"], ["pseudolegendario|pseudolegendarios", "pseudo"], ["ultraente|ultraentes|ultra beast|ultra beasts", "ub"], ["paradoja|paradojas|paradox", "para"], ["fosil|fosiles", "fossil"], ["bebe|bebes|baby", "baby"], ["eeveelution|eeveelutions|eeveeluciones", "eevee"]];
const STATUS = [["me faltan|me falta|faltan|falta|faltas|missing", "Me faltan", (x, e) => !(e.count(x.ref) > 0)], ["tengo|que tengo|las que tengo|mias|owned", "Tengo", (x, e) => e.count(x.ref) > 0], ["repetida|repetidas|repes|repe|duplicates|duplicate", "Repetidas", (x, e) => e.count(x.ref) > 1], ["wishlist|wishlists|deseadas|deseos", "En tus wishlists", (x, e) => e.wish(x.ref)]];
const SORTS = [["mas antiguas|antiguas|mas viejas|viejas|oldest", "old", "Antiguas primero"], ["mas nuevas|nuevas|mas recientes|recientes|newest", "new", "Nuevas primero"], ["mas raras|raras|rarest", "rar", "Más raras primero"]];
const LINE = new Set(["evoluciones", "evolucion", "evos", "linea", "linea evolutiva", "familia", "family"]);
const STOP = new Set("de del el la los las lo con y e en al que carta cartas card cards pokemon tipo tipos type rareza ano anos year numero the of and with in".split(" "));
const OR = new Set([",", ";", "o", "u", "or"]);

/* ---------- índice ---------- */
// h: lo que ya sabe app.js { canon, abbr, rgShort, rgName, themeOf, themeName }
export function buildIndex(sets, setData, dex, h) {
  const rows = [], species = new Map(), codes = new Map(), setNames = new Map(), kw = new Map();
  const add = (m, k, v) => { const l = m.get(k); if (!l) m.set(k, [v]); else if (!l.includes(v)) l.push(v) };
  for (const s of dex.species) for (const name of new Set([s.es, s.en, s.ja])) { const w = wordsOf(name); if (!w.length) continue; add(species, w.join(" "), s.n); if (w.length > 1) add(species, w.join(""), s.n) }
  for (const n of [29, 32]) add(species, "nidoran", n);
  const jaMega = new Set(dex.species.filter(s => /^メガ/.test(s.ja)).map(s => s.n)); // Meganium y Yanmega empiezan así en japonés y coreano
  for (const st of sets) {
    if (st.kind === "dex") continue;
    const ab = plain(h.abbr(st)); for (const k of [ab, st.code]) if (/\d/.test(k) && /[a-z]/.test(k)) add(codes, k, st.code); if (ab.length > 2 && !/\d/.test(ab)) add(codes, ab.toUpperCase(), st.code);
    const nw = wordsOf(st.name).filter(w => !STOP.has(w)); if (nw.length > 1 && !st.kind) add(setNames, nw.join(" "), st.name);
    const sw = wordsOf(st.series).filter(w => !STOP.has(w)); if (sw.length > 1) add(setNames, sw.join(" "), st.series);
    const sHay = [plain(st.name), ab].join(" | "), stNums = wordsOf(st.name), rel = st.released || String(st.year || "");
    for (const c of setData[st.code].cards) {
      const ref = st.code + ":" + c.id; if (h.canon(ref) !== ref) continue; // la de la colección especial que ya sale en su set
      const sp = (c.dex || []).map(n => dex.byN[n]).filter(Boolean), no = String(c.no || "");
      rows.push({ ref, c, set: st, words: pad(c.nm), jaMega: sp.some(s => jaMega.has(s.n)), rel, year: +rel.slice(0, 4) || 0, lang: st.kind ? "SP" : st.lang, first: no.split("/")[0].replace(/^0+(?=\d)/, "").toLowerCase(), stNums,
        hay: [plain(c.nm), ...sp.flatMap(s => [s.es, s.en, s.ja]).map(plain), sHay, no.toLowerCase(), plain(c.sub), plain(h.rgShort(c.rg) + " " + h.rgName(c.rg)), plain(c.il)].join(" | ") });
    }
  }
  const put = (alts, make) => { for (const a of alts.split("|")) kw.set(a, make) };
  for (const [a, label, test] of RARITIES) put(a, { kind: "rar", label, test });
  for (const [a, t, label] of CARD_TYPES) { const named = has(...a.split("|")); put(a, { kind: "type", label, test: x => !isEnergy(x.c) ? x.c.t === t : t !== "C" && (x.c.t === t || named(x) || !!ENERGY_CJK[t]?.test(x.c.nm.normalize("NFC"))) }) }
  for (const [a, t, label] of DEX_TYPES) put(a, { kind: "dtype", label, test: x => (x.c.dex || []).some(n => dex.byN[n]?.t.includes(t)) });
  for (const [a, label, test] of MECHS) put(a, { kind: "mech", label, test });
  for (const [a, l, label] of LANG_WORDS) put(a, { kind: "lang", label, test: x => x.lang === l });
  for (const [a, g, form] of REGIONS) put(a, genTerm(g, form, dex));
  for (const [a, k] of THEME_WORDS) put(a, { kind: "theme", label: h.themeName(k), test: x => (x.c.dex || []).some(n => h.themeOf(k).has(n)) });
  for (const [a, label, test] of STATUS) put(a, { kind: "status", label, test });
  for (const [a, sort, label] of SORTS) put(a, { kind: "sort", sort, label });
  put("energia|energias|energy|energies", { kind: "class", label: "Energías", test: x => isEnergy(x.c) });
  put("entrenador|entrenadora|entrenadores|trainer|trainers", { kind: "class", label: "Entrenadores", test: x => x.c.t === "T" && !x.c.dex && !isEnergy(x.c) });
  put("juntos|pareja|parejas|duo|duos", { kind: "class", label: "Varios Pokémon juntos", test: isPair });
  return { rows, species, codes, setNames, kw, dex, vocab: null };
}
const genTerm = (g, form, dex) => ({ kind: "gen", label: g ? `Gen ${g} · ${REGION_OF[g]}` : "Hisui",
  test: x => !!form && x.hay.includes(form) || (x.c.dex || []).some(n => g ? dex.byN[n]?.g === g : n >= 899 && n <= 905) });
const yearTerm = (a, b) => ({ kind: "year", label: a === b ? `Año ${a}` : a <= 1996 ? `Hasta ${b}` : b >= 2100 ? `Desde ${a}` : `De ${a} a ${b}`, test: x => x.year >= a && x.year <= b });

/* ---------- del texto a los términos ---------- */
const TOKEN = /["“”«»]([^"“”«»]+)["“”«»]|(?<yr>\d{4}\s*[-–—]\s*\d{4}(?!\d))|(?<num>#?[a-z]*\d+\/[a-z]*\d+)|(?<neg>(?<=^|\s)[-–—](?=\S))|(?<or>[,;])|(?<w>(?:(?=[\p{Script=Latin}\p{N}])[\p{L}\p{N}\p{M}]|['’](?=\p{L})|[♀♂])+|(?:(?!\p{Script=Latin})[\p{L}\p{M}])+)/giu;
const isYear = w => /^(199[6-9]|20[0-4]\d)$/.test(w || "");
export function parse(raw, ix) {
  const toks = [];
  for (const m of raw.matchAll(TOKEN)) {
    const g = m.groups;
    if (m[1]) toks.push({ raw: m[0], w: plain(m[1]).trim(), q: true }); else if (g.neg) toks.push({ neg: true, raw: "-" }); else if (g.or) toks.push({ raw: ",", w: "," });
    else if (g.yr) toks.push({ raw: m[0], w: "", yr: m[0].match(/\d{4}/g).map(Number) }); else if (g.num) toks.push({ raw: m[0], w: plain(m[0]).replace("#", ""), num: true }); else toks.push({ raw: m[0], w: plain(m[0]) });
  }
  const terms = []; let neg = false, or = false;
  const push = (n, t) => { const r = toks.slice(i, i + n).map(k => k.raw).join(" "); terms.push({ ...t, raw: r, neg, or: or && terms.length > 0 && !neg }); neg = or = false; i += n };
  const at = k => { const t = toks[i + k]; return t && !t.q && !t.neg && !t.yr && !t.num ? t.w : undefined };
  const longest = (map, max, ok = () => true) => { for (let n = Math.min(max, toks.length - i); n > 0; n--) { const ws = Array.from({ length: n }, (_, k) => at(k)); if (ws.includes(undefined)) continue; const k = ws.join(" "); if (map.has(k) && ok(n)) return [n, k] } };
  let i = 0;
  while (i < toks.length) {
    const t = toks[i], w = t.w;
    if (t.neg || w === "sin" && i + 1 < toks.length) { neg = true; i++; continue }
    if (t.q) { if (w) push(1, literal(w, true)); else i++; continue }
    if (t.yr) { push(1, yearTerm(Math.min(...t.yr), Math.max(...t.yr))); continue }
    if (t.num) { const [a, b] = w.split("/").map(p => p.replace(/^0+(?=\d)/, "")); push(1, { kind: "num", label: w, test: x => { const [c, d] = String(x.c.no || "").toLowerCase().split("/").map(p => p.replace(/^0+(?=\d)/, "")); return c === a && d === b } }); continue }
    if (OR.has(w) && terms.length && i + 1 < toks.length) { or = true; i++; continue }
    // años
    const between = w === "entre" || w === "between" ? 1 : 0;
    if (isYear(at(between)) && ["a", "y", "to", "and", "hasta"].includes(at(between + 1)) && isYear(at(between + 2)) && (between || !["y", "and"].includes(at(1)))) { const a = +at(between), b = +at(between + 2); push(between + 3, yearTerm(Math.min(a, b), Math.max(a, b))); continue }
    if (["desde", "since"].includes(w) && isYear(at(1))) { push(2, yearTerm(+at(1), 2100)); continue }
    if (["hasta", "until"].includes(w) && isYear(at(1))) { push(2, yearTerm(1900, +at(1))); continue }
    if (w === "antes" && at(1) === "de" && isYear(at(2))) { push(3, yearTerm(1900, at(2) - 1)); continue }
    if (w === "before" && isYear(at(1))) { push(2, yearTerm(1900, at(1) - 1)); continue }
    if (w === "despues" && at(1) === "de" && isYear(at(2))) { push(3, yearTerm(+at(2) + 1, 2100)); continue }
    if (w === "after" && isYear(at(1))) { push(2, yearTerm(+at(1) + 1, 2100)); continue }
    if (w === "90s") { push(1, yearTerm(1900, 1999)); continue }
    if (w === "anos" && at(1) === "90") { push(2, yearTerm(1900, 1999)); continue }
    if (isYear(w)) { push(1, yearTerm(+w, +w)); continue }
    // generación: «gen 3», «gen3», «3ª gen», «tercera generación»
    const isGen = v => ["gen", "generacion", "generation"].includes(v), dig = v => { const m = /^([1-9])[ªºa]?$/.exec(v || ""); return m ? +m[1] : ORD[v] || 0 }, g1 = /^gen([1-9])$/.exec(w || "");
    const gen = g1 ? [1, +g1[1]] : isGen(w) && dig(at(1)) ? [2, dig(at(1))] : dig(w) && isGen(at(1)) ? [2, dig(w)] : null;
    if (gen) { push(gen[0], genTerm(gen[1], REGIONS.find(r => r[1] === gen[1])?.[2], ix.dex)); continue }
    // nombre completo de un set de varias palabras («evoluciones prismaticas», «team up»), con o sin «de», «y»…
    const set = setPhrase(toks, i, ix); if (set) { // también las cartas que lo llevan en el nombre: «team rocket» es un set y además «Team Rocket's Meowth»
      const names = ix.setNames.get(set[1]), txt = toks.slice(i, i + set[0]).map(k => k.w).join(" "); push(set[0], { kind: "set", label: names[0], test: x => names.includes(x.set.name) || names.includes(x.set.series) || x.hay.includes(txt) }); continue }
    const sp = longest(ix.species, 4), kw = longest(ix.kw, 4);
    if (sp && (!kw || sp[0] >= kw[0])) { const ns = ix.species.get(sp[1]); push(sp[0], { kind: "species", ns, label: ix.dex.byN[ns[0]].es, test: x => x.c.dex ? x.c.dex.some(n => ns.includes(n)) : x.words.includes(` ${sp[1]} `) }); continue }
    if (LINE.has(`${w} ${at(1)}`)) { push(2, { kind: "line", w }); continue }
    if (LINE.has(w)) { push(1, { kind: "line", w }); continue }
    if (kw) { push(kw[0], ix.kw.get(kw[1])); continue }
    const code = ix.codes.get(w) || /^[A-Z]{3,}$/.test(t.raw) && ix.codes.get(t.raw);
    if (code) { push(1, { kind: "set", label: t.raw.toUpperCase(), test: x => code.includes(x.set.code) }); continue }
    if (STOP.has(w)) { const nameXY = w === "y" && i === toks.length - 1 && terms.some(k => k.label === "Mega"); if (!nameXY) { t.stop = true; i++; continue } }
    if (/^\d+$/.test(w)) { const n = w.replace(/^0+(?=\d)/, ""); push(1, { kind: "num", label: w, test: x => x.first === n || (x.c.dex || []).includes(+n) || x.stNums.includes(w) }); continue }
    if ((w === "x" || w === "y") && terms.some(k => k.label === "Mega")) { push(1, { kind: "text", w, label: w.toUpperCase(), test: x => x.words.includes(` ${w} `) }); continue } // Mega Charizard X, no «Inferno X»
    push(1, literal(w));
  }
  // solo palabras vacías («la», camino de «Latias»): se buscan tal cual
  if (!terms.length) for (const t of toks) if (t.w && !OR.has(t.w)) terms.push({ ...literal(t.w), raw: t.raw, neg: false, or: false });
  // «eevee evoluciones»: toda la línea evolutiva de los Pokémon escritos
  const line = terms.filter(t => t.kind === "line"), sps = terms.filter(t => t.kind === "species");
  if (line.length && sps.length) {
    for (const s of sps) { const ch = new Set(s.ns.map(n => ix.dex.byN[n].c)); s.test = x => (x.c.dex || []).some(n => ch.has(ix.dex.byN[n]?.c)); s.label = "Evoluciones de " + s.label; s.kind = "family"; s.raw = line[0].raw + " " + s.raw }
    return { terms: terms.filter(t => t.kind !== "line") };
  }
  for (const t of line) Object.assign(t, literal(t.w));
  return { terms };
}
function setPhrase(toks, i, ix) {
  let best = null; const ws = [];
  for (let k = i; k < toks.length && ws.length < 8; k++) { const t = toks[k]; if (t.neg || t.q || t.yr || t.num) break; if (STOP.has(t.w)) { if (!ws.length) return null; continue } ws.push(t.w); if (ix.setNames.has(ws.join(" "))) best = [k - i + 1, ws.join(" ")] }
  return best;
}
// texto suelto: en cualquier parte de la carta. Las muy cortas, solo al principio de una palabra (una letra, la palabra entera)
function literal(w, quoted) {
  const t = { kind: "text", w, label: `«${w}»` };
  const word = (a, b) => { const re = new RegExp(`(?<![\\p{L}\\p{N}])${a}${b}`, "u"); return { ...t, quoted, test: x => re.test(x.hay) } };
  if (quoted) return word(w.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"), "(?![\\p{L}\\p{N}])");
  if (isLatin(w) && w.length < 3) return word(w, w.length < 2 ? "s?(?![\\p{Script=Latin}\\p{N}])" : ""); // «N»: también «N's» y «Nの»
  return { ...t, test: x => x.hay.includes(w) };
}

/* ---------- buscar ---------- */
// dos rarezas, años, idiomas, colores o generaciones no pueden darse a la vez: «sar ar» es una cosa o la otra
const EITHER = new Set(["rar", "year", "lang", "type", "gen"]);
function groupsOf(terms) { // [[a, b], [c]] = (a o b) y c
  const gs = []; let prev = null;
  for (const t of terms) {
    if (t.kind === "sort" || t.neg) { if (t.neg && t.test) gs.push([t]); continue }
    const same = EITHER.has(t.kind) && gs.find(g => !g[0].neg && g[0].kind === t.kind);
    if (t.or && prev) prev.push(t); else if (same) { same.push(t); prev = same } else gs.push(prev = [t]);
  }
  return gs;
}
const okGroup = (g, x, env) => g[0].neg ? !g[0].test(x, env) : g.some(t => t.test(x, env));
const pick = (rows, gs, env) => rows.filter(x => gs.every(g => okGroup(g, x, env)));
export const queryOf = terms => terms.map((t, i) => (i && t.or ? "o " : "") + (t.neg ? "-" : "") + t.raw).join(" ");

export function search(raw, ix, env, lang = "") {
  const size = l => env.key ? new Set(l.map(x => env.key(x.ref))).size : l.length; // env.key: la misma ilustración en varios idiomas cuenta una vez
  const rows = lang ? ix.rows.filter(x => x.lang === lang) : ix.rows;
  let { terms } = parse(raw, ix), note = null, gs = groupsOf(terms), hits = pick(rows, gs.filter(g => g[0].kind !== "status"), env);
  // erratas: solo para una palabra que no está en ninguna carta
  if (!hits.length || terms.some(t => t.or)) {
    const fix = []; for (const t of terms) if (t.kind === "text" && !t.quoted && !t.neg && !ix.rows.some(x => t.test(x))) { const to = closest(t.w, ix); if (to) { fix.push([t.raw, to]); t.raw = to } }
    if (fix.length) { terms = parse(queryOf(terms), ix).terms; gs = groupsOf(terms); hits = pick(rows, gs.filter(g => g[0].kind !== "status"), env); note = { fix } }
  }
  // una letra suelta al final es una palabra a medio escribir
  const end = terms.at(-1); if (!hits.length && terms.length > 1 && end.kind === "text" && end.w.length < 2 && !end.quoted) { terms = terms.slice(0, -1); gs = groupsOf(terms); hits = pick(rows, gs.filter(g => g[0].kind !== "status"), env) }
  // «pikachu charizard»: no salen juntos en ninguna carta; mejor las de cada uno que nada
  const one = gs.filter(g => ["species", "family"].includes(g[0].kind) && !g[0].neg);
  if (!hits.length && one.length > 1) {
    const g2 = [...gs.filter(g => !one.includes(g)), one.flat()], h2 = pick(rows, g2.filter(g => g[0].kind !== "status"), env);
    if (h2.length) { gs = g2; hits = h2; note = { ...note, apart: one.flat().map(t => t.label) } }
  }
  const st = gs.filter(g => g[0].kind === "status"), list = st.length ? pick(hits, st, env) : hits, without = [];
  if (!list.length && terms.length > 1) for (const t of terms) { if (t.kind === "sort") continue; const rest = terms.filter(y => y !== t), n = size(pick(rows, groupsOf(rest), env)); if (n) without.push({ raw: t.raw, q: queryOf(rest), n }) }
  return { terms, hits, list, note, without, status: st.length > 0, sort: terms.find(t => t.kind === "sort")?.sort || "" };
}
// primero las que llevan en el nombre lo que se ha escrito; app.js desempata
export const nameRank = (terms, x) => { let n = 0; for (const t of terms) if (!t.neg) { if (t.kind === "species" || t.kind === "family") n += x.c.dex && t.test(x) ? 2 : 0; else if (t.kind === "text") n += x.words.includes(` ${t.w} `) ? 2 : x.words.includes(" " + t.w) ? 1 : 0 } return n };

/* ---------- erratas ---------- */
function closest(w, ix) {
  const max = !isLatin(w) || /\d/.test(w) || w.length < 4 ? 0 : w.length < 7 ? 1 : 2; if (!max) return null;
  if (!ix.vocab) { // palabra → [veces, cómo se escribe]; se prepara la primera vez que hace falta
    const v = ix.vocab = new Map(), add = (t, n) => { for (const p of String(t || "").match(/[\p{Script=Latin}\p{M}'’]+/gu) || []) { const k = plain(p); if (k.length < 4) continue; const e = v.get(k); if (e) e[0] += n; else v.set(k, [n, p]) } };
    for (const s of ix.dex.species) { add(s.es, 1000); if (s.en !== s.es) add(s.en, 1000) } for (const k of ix.kw.keys()) add(k, 500);
    for (const x of ix.rows) { add(x.c.nm, 1); add(x.c.il, 1) } for (const s of new Set(ix.rows.map(x => x.set))) add(s.name, 5);
  }
  let best = null, bd = max + 1, bn = 0;
  for (const [k, [n, p]] of ix.vocab) { if (Math.abs(k.length - w.length) > max) continue; const d = dist(w, k, Math.min(max, bd)) + (k[0] === w[0] ? 0 : .5); if (d < bd || d === bd && n > bn) { best = p; bd = d; bn = n } }
  return best;
}
function dist(a, b, max) { // letras de más, de menos, cambiadas o bailadas
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); if (c[j] < lo) lo = c[j] }
    if (lo > max) return 9; p2 = p; p = c;
  }
  return p[b.length];
}
