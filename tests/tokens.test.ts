import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { MutualAppId } from "../src/apps.ts";
import { GLIFOS_APPS } from "../src/icones.ts";

/** Shell G: top bar solid in the app colour with white text; side menu and frame in its tint (light: over white 14/21/28%; dark: over #141414 22/36/50%). Every pair is measured in every app, light, dark and Alto contraste, resolving the real CSS (var, color-mix in srgb), and app colours stay apart in OKLab. */

const css = readFileSync(new URL("../css/tokens.css", import.meta.url), "utf8");

function canais(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function misturar(a: string, p: number, b: string): string {
  const [x, y] = [canais(a), canais(b)];
  return "#" + x.map((v, i) => Math.round((v * p + y[i]! * (1 - p)) * 255).toString(16).padStart(2, "0")).join("");
}
function oklab(hex: string): [number, number, number] {
  const [r, g, b] = canais(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r! + 0.5363325363 * g! + 0.0514459929 * b!);
  const m = Math.cbrt(0.2119034982 * r! + 0.6806995451 * g! + 0.1073969566 * b!);
  const s = Math.cbrt(0.0883024619 * r! + 0.2817188376 * g! + 0.6299787005 * b!);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
/** OKLab ΔE ×100: lightness counts, unlike a hue angle. */
function distancia(a: string, b: string): number {
  const [x, y] = [oklab(a), oklab(b)];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

function declaracoes(seletor: RegExp): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (let m; (m = re.exec(css)); ) {
    const sel = m[1]!.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!seletor.test(sel)) continue;
    for (const d of m[2]!.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6}|\d+%)/gi)) out[d[1]!] = d[2]!.toLowerCase();
  }
  return out;
}

const raiz = declaracoes(/^:root$/);
const escuroRaiz = declaracoes(/^\.dark$/);
const APPS = ["portal", "backoffice", "eventos", "simplex", "qr", "saude", "dns", "monitor", "assistente", "protocolos", "comunicacao", "rh", "carta"];
/** Apps whose glyph has a secondary shape (role `s`), drawn at 72% in the app colour on the white tile of the bar. */
const COM_SECUNDARIO = APPS.filter((a) => GLIFOS_APPS[a as MutualAppId].some((f) => f.papel === "s"));

const prefs = readFileSync(new URL("../css/preferencias.css", import.meta.url), "utf8");
type Tema = "claro" | "escuro" | "contraste" | "contraste escuro";

/** Every custom property that reaches <html data-app="…">, in cascade order (source order, then specificity). */
function propriedades(app: string, tema: Tema): Record<string, string> {
  const escuro = tema.includes("escuro");
  const alvos = new Map<string, number>([[":root", 1], ["[data-app]", 1], [`[data-app="${app}"]`, 1]]);
  if (escuro) alvos.set(".dark", 1).set(`.dark[data-app="${app}"]`, 2);
  if (tema.startsWith("contraste")) alvos.set("html.contraste", 3).set("html.contraste[data-app]", 4);
  const regras: { peso: number; corpo: string }[] = [];
  for (const folha of [css, prefs]) {
    for (const m of folha.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const peso = Math.max(0, ...m[1]!.split(",").map((sel) => alvos.get(sel.trim()) ?? 0));
      if (peso) regras.push({ peso, corpo: m[2]! });
    }
  }
  const out: Record<string, string> = {};
  for (const r of regras.sort((a, b) => a.peso - b.peso))
    for (const d of r.corpo.matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[d[1]!] = d[2]!.trim();
  return out;
}

/** The hex a property computes to: var() (with fallback) and `color-mix(in srgb, A p%, B)`. */
function cor(p: Record<string, string>, valor: string): string {
  const v = valor.trim();
  if (v.startsWith("#")) return v.toLowerCase();
  const ref = v.match(/^var\((--[\w-]+)(?:,\s*(.+))?\)$/);
  if (ref) return cor(p, p[ref[1]!] ?? ref[2]!);
  const mistura = v.match(/^color-mix\(in srgb, (var\([^)]+\)) (var\([^)]+\)|\d+%), (var\([^)]+\))\)$/);
  assert.ok(mistura, `colour not understood: ${v}`);
  const pct = mistura[2]!.startsWith("var") ? p[mistura[2]!.slice(4, -1)]! : mistura[2]!;
  return misturar(cor(p, mistura[1]!), parseFloat(pct) / 100, cor(p, mistura[3]!));
}

/** The bar hover is either a solid colour or a translucent black over the bar. */
function barraHover(p: Record<string, string>, barra: string): string {
  const v = p["--barra-hover"]!;
  const alfa = v.match(/^rgb\(0 0 0 \/ ([\d.]+)\)$/)?.[1];
  return alfa ? misturar("#000000", parseFloat(alfa), barra) : cor(p, v);
}

/** The colours the bar paints: its solid colour, or every stop of a gradient (the Portal) plus the solid stand-in. */
function fundosDaBarra(p: Record<string, string>): string[] {
  const v = p["--barra-fundo"]!;
  if (!v.startsWith("linear-gradient")) return [cor(p, v)];
  return [...v.match(/#[0-9a-f]{6}/g)!, cor(p, "var(--barra-cor)")];
}

type Par = [string, string, string, number];
function verificar(pares: Par[]) {
  for (const [nome, a, b, min] of pares) {
    const r = contraste(a, b);
    assert.ok(r >= min, `${nome} (${a} / ${b}): ${r.toFixed(2)} < ${min}`);
  }
}

function paresDaBarra(app: string, p: Record<string, string>, textoMin: number): Par[] {
  return fundosDaBarra(p).flatMap((barra) => paresSobre(app, p, textoMin, barra));
}

function paresSobre(app: string, p: Record<string, string>, textoMin: number, barra: string): Par[] {
  const c = (n: string) => cor(p, `var(${n})`);
  const hover = barraHover(p, barra);
  const pares: Par[] = [
    ["texto na barra", c("--barra-foreground"), barra, textoMin],
    ["«UMP» na barra", c("--barra-muted-foreground"), barra, textoMin],
    ["texto na barra, hover ou aberto", c("--barra-foreground"), hover, textoMin],
    ["anel de foco na barra", c("--barra-anel"), barra, 3],
    ["borda da procura sobre a barra", c("--barra-procura-borda"), barra, 3],
    ["glifo no azulejo invertido e iniciais no avatar", c("--barra-azulejo-glifo"), c("--barra-azulejo"), 4.5],
    ["azulejo sobre a barra", c("--barra-azulejo"), barra, 3],
  ];
  if (COM_SECUNDARIO.includes(app)) {
    pares.push(["forma secundária no azulejo invertido", misturar(c("--barra-azulejo-glifo"), 0.72, c("--barra-azulejo")), c("--barra-azulejo"), 3]);
  }
  return pares;
}

for (const app of APPS) {
  for (const tema of ["claro", "escuro"] as const) {
    test(`${app} (${tema}): the bar in the app colour and its tinted menu keep the contrast floor`, () => {
      const p = propriedades(app, tema);
      const c = (n: string) => cor(p, `var(${n})`);
      const pares = paresDaBarra(app, p, 4.5);
      for (const sup of ["--moldura", "--moldura-hover", "--moldura-selecao"]) {
        pares.push([`texto sobre ${sup}`, c("--moldura-foreground"), c(sup), 7]);
        pares.push([`texto suave sobre ${sup}`, c("--moldura-muted-foreground"), c(sup), 4.5]);
        pares.push([`anel de foco sobre ${sup}`, c("--ring"), c(sup), 3]);
      }
      pares.push(["ícone da página atual", c("--app-icone-ativo"), c("--moldura-selecao"), 3]);
      pares.push(["glifo branco no azulejo", "#ffffff", c("--app-marca"), 4.5]);
      pares.push(["traço do separador atual", c("--app-accent"), c("--camada"), 3]);
      pares.push(["texto na camada", c("--foreground"), c("--camada"), 7]);
      pares.push(["contador", c("--camada"), c("--foreground"), 4.5]);
      // The search field: neutral input surface; on phones it sits on the frame.
      pares.push(["borda da procura sobre a moldura", c("--procura-borda"), c("--moldura"), 3]);
      pares.push(["borda da procura sobre o próprio campo", c("--procura-borda"), c("--procura-fundo"), 3]);
      pares.push(["texto escrito na procura", c("--foreground"), c("--procura-fundo"), 7]);
      pares.push(["sugestão e lupa da procura", c("--muted-foreground"), c("--procura-fundo"), 4.5]);
      pares.push(["anel de foco da procura", c("--ring-conteudo"), c("--procura-fundo"), 3]);
      pares.push(["cor da app como texto", c("--app-accent"), tema === "claro" ? c("--background") : c("--card"), 4.5]);
      verificar(pares);
    });
  }
  for (const tema of ["contraste", "contraste escuro"] as const) {
    test(`${app} (${tema}): the top bar is black on white at 7:1`, () => {
      const p = propriedades(app, tema);
      assert.equal(cor(p, "var(--barra-fundo)"), "#ffffff");
      assert.equal(cor(p, "var(--barra-azulejo)"), "#000000");
      verificar(paresDaBarra(app, p, 7).map(([n, a, b, min]) => [n, a, b, Math.max(7, min)] as Par));
    });
  }
}

test("the frame is the app colour at 14/21/28% (22/36/50% in dark), the content layer neutral", () => {
  for (const [tema, base, pcts] of [["claro", "#ffffff", [0.14, 0.21, 0.28]], ["escuro", "#141414", [0.22, 0.36, 0.5]]] as const) {
    const p = propriedades("saude", tema);
    ["--moldura", "--moldura-hover", "--moldura-selecao"].forEach((n, i) => {
      assert.equal(cor(p, `var(${n})`), misturar("#15803d", pcts[i]!, base), `${tema} ${n}`);
    });
    const c = cor(p, "var(--camada)");
    assert.ok(c.slice(1, 3) === c.slice(3, 5) && c.slice(3, 5) === c.slice(5, 7), `--camada ${c} is not neutral`);
  }
});

const STOPS_PORTAL = ["#2a4148", "#2e4950", "#325259", "#385c63", "#40686e"];

test("Portal: petrol gradient bar, the same in light and dark, with white text on every stop", () => {
  for (const tema of ["claro", "escuro"] as const) {
    const p = propriedades("portal", tema);
    assert.equal(p["--barra-fundo"], `linear-gradient(90deg, ${STOPS_PORTAL.map((s, i) => `${s} ${i * 25}%`).join(", ")})`);
    assert.deepEqual(fundosDaBarra(p), [...STOPS_PORTAL, "#40686e"]);
    assert.equal(cor(p, "var(--barra-foreground)"), "#ffffff");
    // The contrast of text, hover, focus ring and search edge at each stop is in the per-app test above (paresDaBarra).
  }
});

test("Portal: no tinted frame (frame = content layer, neutral hover and current page); other apps keep theirs", () => {
  const neutro = (h: string) => h.slice(1, 3) === h.slice(3, 5) && h.slice(3, 5) === h.slice(5, 7);
  for (const tema of ["claro", "escuro"] as const) {
    const p = propriedades("portal", tema);
    assert.equal(cor(p, "var(--moldura)"), cor(p, "var(--camada)"), tema);
    for (const n of ["--moldura", "--moldura-hover", "--moldura-selecao"]) assert.ok(neutro(cor(p, `var(${n})`)), `${tema} ${n}`);
    const outra = propriedades("backoffice", tema);
    assert.ok(!neutro(cor(outra, "var(--moldura)")));
    assert.equal(outra["--barra-fundo"], "var(--barra-cor)");
  }
});

test("the app colours stay apart: ≥ 5 in OKLab ΔE ×100, light and dark", () => {
  for (const tema of ["claro", "escuro"] as const) {
    // In dark, Carta Social keeps the brand's green: it is the Portal's colour.
    const lista = APPS.filter((a) => tema === "claro" || a !== "carta").map((a) => [a, cor(propriedades(a, tema), "var(--app-accent)")] as const);
    for (let i = 0; i < lista.length; i++)
      for (let j = i + 1; j < lista.length; j++) {
        const d = distancia(lista[i]![1], lista[j]![1]);
        assert.ok(d >= 5, `${lista[i]![0]} / ${lista[j]![0]} (${tema}): ${d.toFixed(1)}`);
      }
  }
});

test("the search field is the neutral input surface, never the tinted frame (v0.16)", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  const regra = shell.match(/\.m-procura \{([^}]*)\}/)?.[1] ?? "";
  assert.match(regra, /background: var\(--procura-fundo\)/);
  assert.match(regra, /border: 1px solid var\(--procura-borda\)/);
  // Light: the same white as the form fields; dark: the dark input surface.
  assert.equal(raiz["--procura-fundo"], raiz["--card"]);
  assert.equal(escuroRaiz["--procura-fundo"], escuroRaiz["--card"]);
  // High contrast: white field, black border.
  const pref = readFileSync(new URL("../css/preferencias.css", import.meta.url), "utf8");
  assert.match(pref, /--procura-fundo: #ffffff;\s*--procura-borda: #000000;/);
});

import { bordasComMais } from "../src/rolagem-bordas.ts";

test("bordasComMais: shadows only toward hidden content", () => {
  const base = { scrollTop: 0, scrollHeight: 100, clientHeight: 100, scrollWidth: 1000, clientWidth: 400 };
  assert.deepEqual(
    [bordasComMais({ ...base, scrollLeft: 0 }).inicio, bordasComMais({ ...base, scrollLeft: 0 }).fim],
    [false, true],
  );
  const meio = bordasComMais({ ...base, scrollLeft: 300 });
  assert.equal(meio.inicio && meio.fim, true);
  const fim = bordasComMais({ ...base, scrollLeft: 599.6 }); // zoom rounding
  assert.deepEqual([fim.inicio, fim.fim], [true, false]);
  const cabe = bordasComMais({ ...base, scrollWidth: 400.5, scrollLeft: 0 });
  assert.equal(cabe.transbordaX || cabe.inicio || cabe.fim || cabe.cima || cabe.baixo, false);
  const vertical = bordasComMais({ ...base, scrollWidth: 400, scrollLeft: 0, scrollHeight: 500, scrollTop: 200 });
  assert.deepEqual([vertical.cima, vertical.baixo, vertical.transbordaY], [true, true, true]);
});

test("invalid field tint: text, placeholder and red border stay readable (light, dark)", () => {
  for (const [tema, t] of [["claro", raiz], ["escuro", { ...raiz, ...escuroRaiz }]] as const) {
    const fundo = t["--destructive-soft"]!;
    assert.ok(fundo, `${tema}: --destructive-soft declared`);
    assert.ok(contraste(t["--foreground"]!, fundo) >= 7, `${tema}: text on the tint`);
    assert.ok(contraste(t["--muted-foreground"]!, fundo) >= 4.5, `${tema}: placeholder on the tint`);
    assert.ok(contraste(t["--destructive"]!, fundo) >= 3, `${tema}: red border on the tint`);
  }
});

test("invalid field tint is wired in css/controlos.css, with an Alto contraste override", () => {
  const controlos = readFileSync(new URL("../css/controlos.css", import.meta.url), "utf8");
  assert.match(controlos, /\.m-field\[aria-invalid="true"\][^{]*\{[^}]*background-color:\s*var\(--destructive-soft\)/);
  assert.match(controlos, /html\.contraste \.m-field\[aria-invalid="true"\][^{]*\{[^}]*border:\s*3px solid var\(--destructive\)/);
});

test("DataTable scroller is a containing block (sr-only text cannot widen the page)", () => {
  const dados = readFileSync(new URL("../css/dados.css", import.meta.url), "utf8");
  assert.match(dados, /\.m-tabela-rolo\s*\{\s*position:\s*relative;/);
  const tabela = readFileSync(new URL("../src/tabela.tsx", import.meta.url), "utf8");
  assert.match(tabela, /"m-tabela-rolo m-scroll-x relative"/);
});

// Content tokens must be NEUTRAL in every theme (app identity lives only in the shell frame and accents) and readable in dark.
const NEUTROS = ["--background", "--card", "--popover", "--secondary", "--muted", "--accent", "--border", "--input", "--foreground", "--muted-foreground"];
for (const [tema, t] of [["claro", raiz], ["escuro", { ...raiz, ...escuroRaiz }]] as const) {
  test(`content tokens are neutral grey (${tema})`, () => {
    for (const k of NEUTROS) {
      const h = t[k]!;
      assert.ok(h, `${k} declared`);
      assert.ok(h.slice(1, 3) === h.slice(3, 5) && h.slice(3, 5) === h.slice(5, 7), `${k} ${h} is not neutral`);
    }
  });
  test(`content text and controls keep the contrast floor (${tema})`, () => {
    const pares: [string, string, number][] = [
      ["--foreground", "--background", 7],
      ["--foreground", "--card", 7],
      ["--muted-foreground", "--background", 7],
      ["--muted-foreground", "--card", 7],
      ["--muted-foreground", "--muted", 7],
      ["--muted-foreground", "--secondary", 7],
      ["--secondary-foreground", "--secondary", 7],
      ["--brand", "--card", 4.5],
      ["--brand", "--background", 4.5],
      ["--brand-foreground", "--brand", 4.5],
      ["--brand-soft-foreground", "--brand-soft", 4.5],
      ["--destructive", "--card", 4.5],
      ["--destructive-foreground", "--destructive", 4.5],
      ["--success", "--card", 4.5],
      ["--warning", "--card", 4.5],
      ["--info", "--card", 4.5],
      ["--success-soft-foreground", "--success-soft", 4.5],
      ["--warning-soft-foreground", "--warning-soft", 4.5],
      ["--warning-soft-foreground", "--card", 4.5],
      ["--info-soft-foreground", "--info-soft", 4.5],
      ["--destructive-soft-foreground", "--destructive-soft", 4.5],
      // UI components (WCAG 1.4.11): form borders, the switch when off, focus.
      ["--input", "--card", 3],
      ["--input", "--background", 3],
      ["--ring", "--card", 3],
      ["--ring", "--background", 3],
    ];
    for (const [a, b, min] of pares) {
      const r = contraste(t[a]!, t[b]!);
      assert.ok(r >= min, `${a} on ${b}: ${r.toFixed(2)} < ${min}`);
    }
  });
}
