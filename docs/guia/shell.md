# Shell G and navigation

Owner decision (shell G): Google Workspace structure + Fluent layering. One `AppShell` for every desk
app (`src/shell.tsx`, `css/shell.css`), no local variants.

## Shells per audience

| App | Audience | Shell |
| --- | --- | --- |
| Portal | UMP and association teams | Gateway: login, launcher of the apps the account can use |
| Backoffice, Servidores e DNS, Monitorização, Protocolos, Comunicação, Recursos Humanos | UMP services / IT, association leaders | Desk shell, tables first |
| Simplex | Treasurers, accountants, boards | Desk shell; forms and financial maps, sticky action bar |
| Saúde | Reception, health professionals, managers | Desk shell + unit selector; Balcão is the reception home; tablet-friendly |
| Eventos (gestão) / (público) | Organisers / associates and public | Desk shell with an event workspace / public site, one call to action per page |
| Validador QR | Staff at the door | Full-screen tool, big result states, no navigation |
| Carta Social Mutualista | Public (no login), anyone in Portugal | No `AppShell`: own public header (Pesquisar, Indicadores, Sobre), `m-canvas`, footer; `/carta` and its own domain; always in the launcher |
| Cartão Digital | Associados | Own host and design (`urlCartao`), not in `CAMINHOS`/`MUTUAL_APPS` |

## `AppShell`

Top bar (☰, tile + platform name (default «UMP») + app name, search, Ajuda and Acessibilidade with text, launcher, avatar) →
navigation (grouped destinations only) → one neutral content layer (`--camada`, 8px corners). Below
64rem: top bar + drawer (Ajuda, Acessibilidade and the account at its end).

Colours: the top bar is the solid app colour with white text (`--barra-*`, inverted tile and avatar); the
navigation, drawer and frame around the content are its light tint (`--moldura*`). Bar rules are scoped to
`.m-app-barra`; popovers opened from it stay neutral cards. `barraExtra` sits on the colour: give it its own
surface and text colour, or let it inherit the bar's white.

Portal (`app="portal"`): petrol gradient bar (the same in light and dark), the «Portal Mutual» logo as the
identity link (other apps keep tile + platform and app name), «Assistente», «Ajuda» and «Acessibilidade» in
capitals with icons from 48rem (words only at 150% text, and at 112% or 125% below 70rem; icons only below 48rem), and a plain page (`--moldura` = `--camada`). When the
controls do not fit (large text) the bar wraps to a second line.

Props: `app`, `caminhoAtual` (`usePathname()`), `LinkComponent`, `disponiveis`, `conta` (`{ nome,
perfil, organizacao, variasOrganizacoes, onTerminarSessao, aTerminar, extra }` → avatar menu with
«Mudar de organização» and «Terminar sessão»), `navegacao` (`GrupoNavApp[]`: `{ titulo?, itens: { href,
rotulo, icone, contador?, externo?, ativo? }[] }`), `procura` (`<ProcuraApp rotulo onProcurar action?/>`, see [Search](#search-procuraapp)),
`antesDaNavegacao`/`depoisDaNavegacao` (e.g. a unit selector), `barraExtra`, `inicioHref`, `ajudaHref`,
`declaracaoHref` (accessibility statement), `assistente` (see [assistente.md](assistente.md)), `lancamento`
(`eu.lancamento`, see [Lançamento](#lançamento)), `IndicadorLigacao` (with `LinkComponent={Link}`, a component
rendered inside each in-app link: `function Pendente() { const { pending } = useLinkStatus(); return
<PontoCarregamento pendente={pending} />; }` with `useLinkStatus` from `next/link`; a small dot fades in on the
entry whose page is loading, after a short delay so a quick navigation never flashes it. Never pass the hook
itself as a prop: the React Compiler rejects it).

- Renders `<main id="conteudo-principal">` (the scroller, back to the top on every navigation). Wrap
  pages in `.m-pagina` (16px gutters on phones, 24px from 40rem, 32px from 64rem; bottom room for the demo
  pill; max 80rem, centred) or `m-pagina-larga` (no maximum).
- Screens without navigation (Validador QR, Portal launcher) omit `navegacao`; public screens omit
  `conta`/`disponiveis`.
- The «Esconder o menu» choice is kept per app (`<app>.navegacao-recolhida`) and applied before first paint by
  `<PreferenciasScript />` (it reads `data-app` on `<html>`, so that value must be the `AppShell` `app`): a
  collapsed menu never shows for a frame.
- Tour targets: `[data-shell="menu|navegacao|ajuda|acessibilidade|aplicacoes|conta|organizacao|sair|assistente"]`.
- Exported pieces for special cases: `NavApp`, `MenuConta`, `hrefAtivo`, `hrefAtualDoMenu`, `iniciais`,
  `classeItemMenu`, `classeItemNav`, `posicionarPopover`.

## Navigation rules

- ≤ 8 destinations in 2–3 short groups with small titles; no abbreviations.
- **No actions in the navigation.** A page's own action («Nova campanha», «Criar evento», «Nova
  conversa») is the brand-green primary button (`buttonClasses()` / `m-btn m-btn-primary`) in
  `PageHeader actions`, only on the pages where it applies; it wraps under the title on phones.
- Exactly ONE current entry (`hrefAtualDoMenu`): the longest matching href, or the entry the app marks
  `ativo: true` (then nothing is inferred). Current = 28% pill (50% dark), bold, icon in the app colour (white in dark);
  hover = 21% (36%), normal weight.
- Sub-pages are tabs on the page: `<Separadores rotulo itens caminhoAtual LinkComponent/>` in
  `PageHeader separadores` — never a second menu level.
- Links to another MUTU@L app are `externo` (↗).

## Search (`ProcuraApp`)

`onProcurar` is required and navigates client-side, never a full page load:
`<ProcuraApp rotulo="Procurar protocolos" action="/protocolos/protocolos" onProcurar={(t) => router.push(t ? `/protocolos?q=${encodeURIComponent(t)}` : "/protocolos")} />`.
Paths given to `router.push` are relative to the app's basePath; `action` (absolute, `?q=`) only serves a
submit before the page is interactive.

`.m-procura` is the neutral input surface (`--procura-fundo`: white light, `#1c1c1c` dark — the form
fields' surface) with a 1px border (in the bar `--barra-procura-borda`, ≥ 3:1 on every app colour; below the
bar on phones `--procura-borda`), muted placeholder and icon, thicker edge on hover, ring on focus. Alto
contraste: white, 2px black border.
Never tinted with the app colour.

## Launcher and app icons

- `disponiveis = appsDisponiveis(eu.apps, eu.lancamento)` from `GET /api/v1/acessos/eu`: Portal + every app whose
  `apps.<id>` is not null (Validador QR only with Eventos; the public Carta Social Mutualista always) — the same set and order as the Portal launcher.
  Show the profile name (`apps.<app>.nome`) and organisation, never a login role.
- `LancadorApps` (inside `AppShell`): round nine-dot button (tooltip «Aplicações»), grid of 3
  columns of icon + name, only `disponiveis` (Portal first, Cartão never), current app with a tick +
  «(está aqui)». Keyboard: focus on the current app, arrows, Home/End, Enter, Esc back to the button.
- `IconeApp({ app, tamanho?, titulo? })`: the «folha» base in `--app-marca` with a white glyph (inverted
  in the top bar: white base, glyph in the app colour) — used in the top bar, launcher, Portal tiles, lists of apps, favicons. Never a Lucide icon on a coloured square.
  Favicons: [pacote.md](pacote.md#favicons-and-home-screen-icons).
- `GlifoApp({ app, tamanho?, titulo? })`: the same glyph WITHOUT the base, in `currentColor` (follows
  light, dark, Alto contraste and forced colours). For buttons and titles that name an app — the top-bar
  «Assistente», the chat title, the assistant actions («Preencher a partir de um documento», drafts).
  The Assistente mark is the AI chat bot (a speech-bubble head with two eyes and an antenna), never Lucide
  `Sparkles`, stars or a plain speech bubble. Cut-outs (`k`) are real holes (a mask) in `GlifoApp`.

## Page parts

- `PageHeader` (`title`, `description`, `actions`, `breadcrumbs`, `eyebrow`, `separadores`,
  `LinkComponent`): 28px title (`text-pagina`), 24px below it.
- `SemAcesso` (`app`, `motivo`, `utilizador`, `organizacao`, `variasOrganizacoes`, `acaoSair`,
  `portalHref`, `acoes`): the one «no access» page. The Cartão uses `app="cartao"` with
  `motivo="sem-associado"` and an absolute `portalHref`.
- `EmBreve({ app, dentroDoShell?, portalHref? })`: «Disponível em breve» for an app or page the UMP has
  not opened yet (see [Lançamento](#lançamento)).
- `ServicoIndisponivel({ app, tentarHref })`: the one «Serviço temporariamente indisponível» page, no
  Portal link ([plataforma.md](plataforma.md)).
- `EmptyState` (`variant="page"` default, `"inline"` inside cards, tables, charts), `StatusCallout`,
  `Breadcrumbs` (phones: «‹ Parent» only).

## Lançamento

The UMP opens apps, pages and the assistant gradually (launch switches in `eu.lancamento`; details in
[plataforma.md](plataforma.md#lançamento)). An app wires it once:

```tsx
<AppShell app="backoffice" caminhoAtual={usePathname()} lancamento={eu.lancamento}
  disponiveis={appsDisponiveis(eu.apps, eu.lancamento)}
  assistente={eu.assistenteNaPagina ? <ChatFlutuante app="backoffice" /> : undefined} …>
```

- With `lancamento` the shell drops switched-off apps from the launcher, switched-off pages from the
  navigation (`filtrarNavPorLancamento`), and hides «Assistente», the chat, «Preencher com um documento»
  and `RascunhoTexto` on pages where the assistant is off (`useAssistenteLigado()`).
- The app gates its pages itself (layout or page): `paginaLigada(eu.lancamento, "backoffice", caminho)`
  false → `<EmBreve app="backoffice" dentroDoShell />` in place of the page. A switched-off app
  (`appLigada` false) renders `<EmBreve app="…" />` (full screen) instead of the shell.

## Migrating a screen into the shell

Replace any sidebar, mobile bar and canvas with one `AppShell`; move sub-pages into `Separadores`; drop app
CSS that targets `bg-sidebar`/`m-canvas` inside the shell; point tour steps at `[data-shell=…]` or the
page's button. Showcase: `?pagina=shells&app=<id>` (full frame), `&vista=todas` (all apps).
