# Identidade visual MUTU@L

Contrato de cores e marca partilhado por todas as aplicações: as decisões e os
valores medidos. Os valores vivem em `css/tokens.css` e `css/dados.css`; os
testes em `tests/tokens.test.ts`. Classes e movimento: [superficies.md](superficies.md).

## Princípios

1. **Uma marca.** `--primary` = `--brand` `#1f6f36` (verde da bandeira,
   escurecido para 6,2:1 sobre branco). Em modo escuro `#7cc97a` com texto
   escuro. As cores puras da bandeira (`#6dba6a`, `#e8393c`) só aparecem no
   logótipo e em ilustrações.
2. **Cada app é reconhecível** pela sua cor (`--app-accent`, ativada por
   `data-app` no `<html>`), só na moldura, no azulejo, no ícone da página
   atual, no traço do separador atual e no mosaico do Portal. **Nunca** em
   botões, ligações, foco, crachás ou estados.
3. **Cor de perfil** (`--role-accent`, `data-role`) só no crachá de perfil.
4. **Estados semânticos partilhados** (`success`, `warning`, `info`,
   `destructive` + variantes `-soft`). Nunca classes de paleta crua para
   estado. Estado = ícone + palavras, nunca só cor.
5. **Moldura com a cor da app — shell G** (decisão do dono: estrutura do
   Google Workspace + camadas do Fluent). A barra de topo tem a cor cheia da
   app, com texto branco; o menu lateral e a moldura do conteúdo têm a mesma
   cor esbatida (`--moldura`); o conteúdo assenta numa **só camada neutra**
   elevada (`--camada`, cantos de 8 px). Os cinzentos do conteúdo são neutros puros (`r = g = b`), nos
   dois temas.
6. **Rótulos sem abreviaturas**, texto base 16 px, alvos ≥ 44 px (48 px nos
   fluxos principais), WCAG AA em todos os pares; Alto contraste 7:1.

## Cores de aplicação (`--app-accent`, `--app-marca`)

Cores aprovadas pelo dono. `tests/tokens.test.ts` falha se duas apps ficarem a
menos de 5 em ΔE OKLab ×100 (conta a claridade, não só o matiz), no claro e no
escuro. Os pares mais próximos: Portal / Saúde 5,2 (claro) e Rec. Humanos /
Simplex 5,4 (escuro). No escuro, a Carta Social mantém o verde da marca, igual
ao Portal.

| App | Claro (barra, azulejo e acento) | Escuro |
| --- | --- | --- |
| Portal | azulejo `#2a4148` petróleo, acento `#1f6f36` | `#7cc97a` (azulejo igual) |
| Cartão Digital | marca `#1f6f36` | `#7cc97a` |
| Carta Social Mutualista | `#14532d` verde escuro | `#7cc97a` |
| Backoffice | `#1e4fa8` azul | `#99beff` |
| Eventos | `#7430b8` roxo | `#d1b4ff` |
| Comunicação | `#c9313f` vermelho coral | `#ffa09e` |
| Simplex | `#8f6700` ocre | `#e1bf80` |
| Validador QR | `#4a6785` cinzento-azulado | `#abc0d7` |
| Saúde | `#15803d` verde | `#89e29d` |
| Servidores e DNS | `#475569` ardósia | `#cbd5e1` |
| Recursos Humanos | `#735a48` sépia | `#d6bda8` |
| Monitorização | `#6b7500` oliva | `#d9dc6a` |
| Assistente | `#00797a` turquesa | `#8cd3d3` |
| Protocolos | `#b84a00` laranja | `#ffb595` |

Todas as cores claras têm ≥ 5,0:1 sobre branco. O turquesa do Assistente fica
perto do perfil «Associação» (`#0f766e`) e o verde da Saúde é o de
`--success`; as apps mostram o nome do perfil, não o crachá, e os estados têm
sempre ícone e palavras.

## Moldura (shell G)

**Barra de topo** (`--barra-*`): a cor da app (`--app-marca`), igual no claro e
no escuro, com texto e ícones brancos; passar o ponteiro ou abrir escurece
(preto a 22 %); anel de foco branco. O azulejo e o avatar ficam invertidos
(fundo branco, desenho na cor da app). A procura é um campo neutro
(`--procura-fundo`) com borda clara. Os painéis abertos na barra são cartões
neutros.

**Portal** (`[data-app="portal"]`): barra com gradiente petróleo, igual no claro e
no escuro (`#2a4148` 0 %, `#2e4950` 25 %, `#325259` 50 %, `#385c63` 75 %,
`#40686e` 100 %; texto branco ≥ 6,1:1), com o logótipo «Portal Mutual» em vez
do azulejo e do nome. A página é lisa: `--moldura` igual a `--camada`, hover e página atual
neutros.

**Ícone do Portal** (decisão do dono): o logótipo «Portal Mutual» empilhado, a
branco sobre `#2a4148` (10,8:1), no mosaico, no ícone do telemóvel e nos de 192
e 512 px. No separador do navegador (`icon.svg`, `favicon.ico`, 16 e 32 px) e
em `GlifoApp` aparece só o «P», porque as palavras não se leem. O desenho do
designer não se altera: só tamanho e posição. «MUTUAL» pode estar visível no
logótipo da barra do Portal e no ícone do Portal, e em mais lado nenhum.

**Menu lateral e moldura do conteúdo** (`--moldura*`): cor da app a 14 % sobre
branco (hover 21 %, página atual 28 %); no escuro, 22 % sobre `#141414` (36 % e
50 %, proposta por aprovar). Página atual a negrito, ícone na cor da app (branco
no escuro). Conteúdo: `--camada` branca ou `#141414`, cantos de 8 px, sombra
suave.

Medido em todas as apps, claro e escuro (`tests/tokens.test.ts`):

| Par | Mínimo exigido | Pior caso medido |
| --- | --- | --- |
| Texto branco na barra · com hover | 4,5:1 | 5,0:1 · 7,3:1 (Saúde) |
| Borda da procura sobre a barra | 3:1 | 3,4:1 (Saúde escuro) |
| Texto sobre o menu, o hover e a página atual | 7:1 | 9,3:1 (Monitorização escuro) |
| Texto suave e títulos dos grupos | 4,5:1 | 5,1:1 (Carta Social claro) |
| Anel de foco sobre o menu | 3:1 | 3,8:1 (Carta Social claro) |
| Ícone da página atual | 3:1 | 3,3:1 (Saúde claro) |

Também medidos, nos dois temas: texto e texto suave ≥ 7:1 sobre fundo,
cartão, `muted` e `secondary`; estados, marca e pares `-soft` ≥ 4,5:1;
`--input` (bordas dos campos) e `--ring` ≥ 3:1.

Em Alto contraste tudo fica preto sobre branco (barra ≥ 7:1): barra branca com
texto preto e traço por baixo, azulejo preto, menu branco, item atual preto com
texto branco, camada com contorno de 2 px, `[data-app]` e `[data-role]`
aninhados também a preto.

## Rolagem

Uma só barra de rolagem, vertical e horizontal: fina (6 px numa faixa de
12 px), arredondada, cresce para 8 px e escurece sob o ponteiro. Polegar
3,3:1 sobre o fundo (claro), 3,6:1 (escuro). Em Alto contraste é mais grossa
(16 px) e sólida; com as cores forçadas do Windows usa as cores do sistema.
Detalhes técnicos: `css/rolagem.css` e [superficies.md](superficies.md).

## Cores de perfil (`--role-accent`)

| Perfil (roles) | Claro | Escuro |
| --- | --- | --- |
| Administração UMP (`admin`) | `#881337` | `#fda4af` |
| Associação (`associacao`, `admin_associacao`) | `#0f766e` | `#5eead4` |
| Equipa de Eventos (`gestor_evento`, `operador_evento`) | `#3730a3` | `#a5b4fc` |
| Saúde (`profissional_saude`, `gestor_clinica`, `rececionista`) | `#9d174d` | `#f9a8d4` |
| Associado (Cartão Digital) | usa a marca | — |

## Paleta dos gráficos «MUTU@L» (`css/dados.css`)

Uma só paleta categórica, `--serie-1..8`: o verde da marca primeiro, depois
uma ordem fixa (azul, magenta, amarelo, água, laranja, violeta, vermelho), com
passos próprios para o escuro e o alto contraste. Cinzento `--serie-outros`
para «Outros» e séries de contexto. Nunca um 9.º tom: o resto agrupa-se em
«Outros». Validada com ΔE OKLab ×100 e simulação de daltonismo (Machado 2009):

| Modo | Superfície | Daltonismo, pior par adjacente | Visão normal, pior par | Contraste |
| --- | --- | --- | --- | --- |
| Claro | `#ffffff` | 9,1 | 19,6 | 3 tons abaixo de 3:1: há sempre «Ver dados» e legenda |
| Escuro | `#1c1c1c` | 8,4 | 19,3 | todos ≥ 3:1 |
| Alto contraste | `#ffffff` | 10,6 | 16,6 | todos ≥ 5:1 |

Os quatro primeiros tons passam o teste em todos os pares nos dois modos
(13,0 no claro, 9,4 no escuro); por isso o `GraficoDonut` mostra no máximo 4
fatias mais «Outros». A cor segue a entidade (`color` fixa um tom). Os estados
usam as suas cores (`sucesso`, `aviso`, `perigo`, `info`), nunca um tom da
série, exceto quando a série é mesmo um estado.
