import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppShell } from "../src/shell.tsx";
import { ajudaDaApp, hrefAtivo, hrefAtualDoMenu, iniciais } from "../src/shell-nav.ts";

test("hrefAtivo: the longest matching entry wins; tabs keep their page current", () => {
  const hrefs = ["/admin", "/admin/associacoes", "/admin/caracterizacao", "/admin/licencas"];
  assert.equal(hrefAtivo(hrefs, "/admin"), "/admin");
  assert.equal(hrefAtivo(hrefs, "/admin/associacoes/12"), "/admin/associacoes");
  assert.equal(hrefAtivo(hrefs, "/admin/caracterizacao/respostas"), "/admin/caracterizacao");
  assert.equal(hrefAtivo(hrefs, "/admin/licencas/planos"), "/admin/licencas");
  // «Início» (a prefix of everything) only when nothing longer matches.
  assert.equal(hrefAtivo(hrefs, "/admin/perfil"), "/admin");
});

test("hrefAtivo: a root «/» is current only on itself; no false prefix matches", () => {
  assert.equal(hrefAtivo(["/", "/eventos"], "/"), "/");
  assert.equal(hrefAtivo(["/", "/eventos"], "/eventos/3"), "/eventos");
  assert.equal(hrefAtivo(["/", "/eventos"], "/formacoes"), null);
  assert.equal(hrefAtivo(["/admin/kpi"], "/admin/kpis"), null);
  assert.equal(hrefAtivo(["/admin/kpis/"], "/admin/kpis?ano=2026#topo"), "/admin/kpis/");
});

test("hrefAtualDoMenu: one current entry — an explicit one beats a prefix like «/admin»", () => {
  const menu = [
    { href: "/admin" },
    { href: "/admin/associacoes" },
    { href: "/admin/caracterizacao/campanhas", ativo: true },
    { href: "/protocolos", externo: true },
  ];
  assert.equal(hrefAtualDoMenu(menu, "/admin/caracterizacao/respostas"), "/admin/caracterizacao/campanhas");
  const semExplicito = menu.map((i) => ({ ...i, ativo: i.href.includes("caracterizacao") ? false : undefined }));
  assert.equal(hrefAtualDoMenu(semExplicito, "/admin/associacoes/3"), "/admin/associacoes");
  assert.equal(hrefAtualDoMenu(semExplicito, "/admin/caracterizacao/respostas"), "/admin");
  assert.equal(hrefAtualDoMenu([{ href: "/protocolos", externo: true }], "/protocolos"), null);
});

test("iniciais: first and last name, without particles", () => {
  assert.equal(iniciais("Ana Maria Martins"), "AM");
  assert.equal(iniciais("Rui da Costa"), "RC");
  assert.equal(iniciais("  teresa  "), "T");
  assert.equal(iniciais("Élio Órfão"), "ÉÓ");
  assert.equal(iniciais(""), "?");
  assert.equal(iniciais("Administração UMP (Demo)"), "AD");
  assert.equal(iniciais("(Demo)"), "D");
  assert.equal(iniciais("- ( ) "), "?");
});

test("ajudaDaApp: the Portal's help centre; the QR's section is «validador-qr»", () => {
  assert.equal(ajudaDaApp("backoffice", "/ajuda"), "/ajuda/backoffice");
  assert.equal(ajudaDaApp("qr", "/ajuda"), "/ajuda/validador-qr");
});

test("shell G is wired: css/shell.css imported by index.css and exported", () => {
  const index = readFileSync(new URL("../css/index.css", import.meta.url), "utf8");
  assert.match(index, /@import "\.\/shell\.css";/);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { exports: Record<string, string> };
  assert.equal(pkg.exports["./css/shell.css"], "./css/shell.css");
  const src = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
  for (const nome of ["AppShell", "NavApp", "MenuConta", "ProcuraApp", "Separadores", "LancadorApps"]) {
    assert.match(src, new RegExp(`\\b${nome}\\b`), `${nome} exported`);
  }
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  // 8px content layer, pill for the current page, 48px items, 44px bar buttons.
  assert.match(shell, /\.m-camada \{[^}]*border-radius: 8px;/);
  assert.match(shell, /\.m-nav-item\[aria-current="page"\] \{[^}]*background: var\(--moldura-selecao\)/);
  assert.match(shell, /\.m-nav-item \{[^}]*min-height: 3rem;/);
  assert.match(shell, /\.m-barra-botao \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem;/);
});

test("motion (v0.14): one set of tokens, zero under Reduzir movimento, only opacity/transform/colour move", () => {
  const tokens = readFileSync(new URL("../css/tokens.css", import.meta.url), "utf8");
  for (const nome of ["--movimento-rapido", "--movimento-medio", "--movimento-lento", "--curva-entrada", "--curva-saida"]) {
    assert.match(tokens, new RegExp(`${nome}:`), `${nome} declared`);
  }
  assert.match(tokens, /html\[data-movimento="reduzido"\] \{[^}]*--movimento-medio: 0ms;/);
  assert.match(tokens, /prefers-reduced-motion: reduce\)[^{]*\{\s*:root \{[^}]*--movimento-lento: 0ms;/);
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  const permitidas = new Set(["opacity", "transform", "background-color", "color", "border-color", "box-shadow", "overlay", "display"]);
  for (const bloco of shell.matchAll(/transition:\s*([^;]+);/g)) {
    for (const parte of bloco[1]!.split(",")) {
      const propriedade = parte.trim().split(/\s+/)[0]!;
      assert.ok(permitidas.has(propriedade), `transition of «${propriedade}» in css/shell.css (layout must not animate)`);
    }
  }
  assert.doesNotMatch(shell, /\d{3,}ms/, "durations come from the tokens");
});

test("form sub-sections and the actions bar (v0.16): legend inside the card, no rule or grey band", () => {
  const sup = readFileSync(new URL("../css/superficies.css", import.meta.url), "utf8");
  // The legend is floated into the card (it never cuts the border) and cleared.
  assert.match(sup, /\.m-subseccao > legend \{[^}]*float: left;[^}]*width: 100%;/);
  assert.match(sup, /\.m-subseccao > legend \+ \* \{ clear: both; \}/);
  assert.match(sup, /\.m-subseccao \{[^}]*background: var\(--card\);/);
  // Buttons placed directly in it keep their width.
  assert.match(sup, /\.m-subseccao > :is\(button, a, \.m-btn\) \{ align-self: flex-start; \}/);
  // The bar sits on the page surface; it lifts only while stuck.
  const barra = sup.match(/\.m-barra-acoes-corpo \{([^}]*)\}/)?.[1] ?? "";
  assert.match(barra, /background: var\(--camada/);
  assert.doesNotMatch(barra, /border-top|--muted|--background\)/);
  assert.match(sup, /container-type: scroll-state;/);
  assert.match(sup, /@container scroll-state\(stuck: bottom\)/);
  assert.match(sup, /html\.contraste \.m-subseccao:not\(\.m-subseccao-simples\) \{ border: 2px solid #000000;/);
});

test("NavApp: `IndicadorLigacao` (PontoCarregamento) only inside in-app entries", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { NavApp, PontoCarregamento } = await import("../src/shell.tsx");
  const Parado = () => createElement(PontoCarregamento, { pendente: false });
  const ACarregar = () => createElement(PontoCarregamento, { pendente: true });
  const grupos = [{ itens: [{ href: "/", rotulo: "Início" }, { href: "/kpis", rotulo: "Indicadores" }, { href: "/protocolos", rotulo: "Protocolos", externo: true }] }];
  const sem = renderToStaticMarkup(createElement(NavApp, { grupos, caminhoAtual: "/" }));
  assert.doesNotMatch(sem, /m-nav-pendente/);
  const parado = renderToStaticMarkup(createElement(NavApp, { grupos, caminhoAtual: "/", IndicadorLigacao: Parado }));
  assert.equal(parado.match(/class="m-nav-pendente"/g)?.length, 2);
  assert.doesNotMatch(parado, /data-pendente/);
  const aCarregar = renderToStaticMarkup(createElement(NavApp, { grupos, caminhoAtual: "/", IndicadorLigacao: ACarregar }));
  assert.equal(aCarregar.match(/data-pendente="true"/g)?.length, 2);
  assert.match(aCarregar, /<span aria-hidden="true" class="m-nav-pendente"/);
});

test("collapsed menu: hidden from <html data-navegacao> before first paint; the dot moves with tokens only", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  assert.match(shell, /html\[data-navegacao="recolhida"\] \.m-app-nav \{ display: none; \}/);
  assert.match(shell, /html:not\(\[data-navegacao="recolhida"\]\) \.m-app-com-nav/);
  const ponto = shell.slice(shell.indexOf(".m-nav-pendente {"), shell.indexOf(".m-nav-pendente[data-pendente"));
  assert.doesNotMatch(ponto, /\d+ms/);
  assert.match(ponto, /transition:\s*opacity var\(--movimento-rapido\)/);
});

test("ProcuraApp: always handled client-side (onProcurar), the GET action is only the fallback", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { ProcuraApp } = await import("../src/shell.tsx");
  const html = renderToStaticMarkup(createElement(ProcuraApp, { rotulo: "Procurar", action: "/dns/", onProcurar: () => {} }));
  assert.match(html, /^<form role="search"[^>]* action="\/dns\/" method="get"/);
});

test("the Portal's identity is the «Portal Mutual» logo; every other app keeps its tile and name", () => {
  const barra = (app: "portal" | "backoffice") =>
    renderToStaticMarkup(createElement(AppShell, { app, caminhoAtual: "/", children: "x" })).match(/<a[^>]*class="m-app-identidade">(.*?)<\/a>/)![1]!;
  const portal = barra("portal");
  assert.match(portal, /^<svg class="m-logo-portal"[^>]*role="img" aria-label="Portal Mutual"/);
  assert.match(portal, /<svg class="m-logo-portal-empilhado"[^>]*fill="currentColor" role="img" aria-label="Portal Mutual"/);
  assert.match(portal, /fill="currentColor"/);
  assert.doesNotMatch(portal, /m-icone-app|m-app-nomes|#fff|url\(|Gradient/);
  const outra = barra("backoffice");
  assert.match(outra, /m-icone-app/);
  assert.match(outra, /<small>UMP<\/small> <strong>Backoffice<\/strong>/);
  assert.doesNotMatch(outra, /m-logo-portal|Mutual/);
});

test("Portal logo: horizontal from 48rem, stacked below, one of them hidden by CSS", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  assert.match(shell, /\.m-logo-portal-empilhado \{ display: none;[^}]*height: 38px; \}/);
  assert.match(shell, /@media \(max-width: 47\.99rem\) \{\s*\.m-logo-portal \{ display: none; \}\s*\.m-logo-portal-empilhado \{ display: block; \}/);
});

test("narrow bar (below 64rem): the identity shrinks before the controls wrap, never on desktop", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  const estreito = shell.match(/@media \(max-width: 63\.99rem\) \{([\s\S]*?)\n  \}/)![1]!;
  assert.match(estreito, /\.m-app-barra \{ flex-wrap: wrap; justify-content: flex-end; gap: 0; \}/);
  assert.match(estreito, /\.m-app-identidade \{\s*flex: 1000 1 8\.5rem;\s*max-width: max-content;/);
  assert.match(estreito, /\.m-app-nomes small \{\s*contain: inline-size;[^}]*text-overflow: ellipsis;/);
  // Phones: a smaller basis keeps every button on one line at 320px.
  assert.match(shell, /@media \(max-width: 47\.99rem\) \{[^@]*\.m-app-identidade \{ flex-basis: 5\.75rem; \}/);
});

test("search field focus stays visible where box-shadow is off (Alto contraste, forced colours)", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  assert.match(shell, /html\.contraste \.m-procura:focus-within \{ outline: 3px solid #000000; outline-offset: 2px; \}/);
  assert.match(shell, /forced-colors: active\) \{[\s\S]*?\.m-procura:focus-within \{ outline: 3px solid Highlight;/);
});

test("Portal bar words are capitals by CSS only, and the phone search row has room above and below", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  assert.match(shell, /\[data-shell-app="portal"\] \.m-app-barra \.m-barra-util \{ text-transform: uppercase;/);
  assert.match(shell, /\.m-app-procura-telefone \{ padding: 0\.5rem; \}/);
});

test("Portal bar icons: hidden only with enlarged text (150% from 48rem, 112% and 125% below 70rem)", () => {
  const shell = readFileSync(new URL("../css/shell.css", import.meta.url), "utf8");
  const escondidos = shell.match(/[^\n]*\.m-barra-util > svg \{ display: none; \}/g)!;
  assert.equal(escondidos.length, 2);
  assert.match(shell, /@media \(48rem <= width < 70rem\) \{\s*html:is\(\[data-texto="112"\], \[data-texto="125"\]\)[^\n]*> svg \{ display: none; \}/);
  assert.match(shell, /@media \(min-width: 48rem\) \{\s*html\[data-texto="150"\][^\n]*> svg \{ display: none; \}/);
});
