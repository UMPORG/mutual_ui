import {
  BarChart3,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Handshake,
  House,
  Inbox,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  AppShell,
  PageHeader,
  PontoCarregamento,
  ProcuraApp,
  Separadores,
  StatusBadge,
  nomeDaApp,
  type GrupoNavApp,
  type MutualAppId,
} from "../src/index.ts";

/** `?pagina=shells&app=<id>`: that app's full AppShell; `&vista=todas`: every app side by side (one iframe each, in the chosen theme). */

const TODAS: MutualAppId[] = ["portal", "backoffice", "eventos", "simplex", "saude", "qr", "dns", "assistente", "protocolos", "monitor", "comunicacao", "rh"];

const NAV_BACKOFFICE: GrupoNavApp[] = [
  { itens: [{ href: "/inicio", rotulo: "Início", icone: House }] },
  {
    titulo: "Rede mutualista",
    itens: [
      { href: "/associacoes", rotulo: "Associações", icone: Building2 },
      { href: "/associados", rotulo: "Associados", icone: Users },
      { href: "/pedidos", rotulo: "Pedidos de adesão", icone: Inbox, contador: 3, contadorRotulo: "3 pedidos por decidir" },
    ],
  },
  {
    titulo: "Acompanhamento",
    itens: [
      { href: "/caracterizacao", rotulo: "Caracterização", icone: ClipboardList },
      { href: "/licencas", rotulo: "Licenças", icone: ShieldCheck },
      { href: "/indicadores", rotulo: "Indicadores", icone: BarChart3 },
    ],
  },
  {
    titulo: "Serviços",
    itens: [
      { href: "/pagamentos", rotulo: "Pagamentos online", icone: Wallet },
      { href: "/protocolos", rotulo: "Protocolos", icone: Handshake, externo: true },
    ],
  },
];

const NAV_SIMPLES: GrupoNavApp[] = [
  {
    itens: [
      { href: "/inicio", rotulo: "Início", icone: House },
      { href: "/caracterizacao", rotulo: "Eventos", icone: CalendarDays },
      { href: "/formacoes", rotulo: "Formações", icone: GraduationCap },
      { href: "/relatorios", rotulo: "Relatórios", icone: BarChart3 },
      { href: "/definicoes", rotulo: "Definições", icone: Settings },
    ],
  },
];

const LINHAS: [string, string, string, "info" | "neutral"][] = [
  ["Caracterização 2026", "1 set – 31 out 2026", "52 de 87", "info"],
  ["Caracterização 2025", "1 set – 31 out 2025", "84 de 86", "neutral"],
  ["Caracterização 2024", "2 set – 15 nov 2024", "79 de 85", "neutral"],
  ["Caracterização 2023", "1 set – 31 out 2023", "80 de 84", "neutral"],
];

/** `&foco=escondido|contagem|tarefa|longo|nada|indisponivel`: what Recursos Humanos answers to the bar's widget (default: a task and 3 left). */
const FOCOS: Record<string, { emCurso: { texto: string | null } | null; porConcluirHoje: number }> = {
  omissao: { emCurso: { texto: "Rever a ata da reunião" }, porConcluirHoje: 3 },
  escondido: { emCurso: { texto: null }, porConcluirHoje: 3 },
  contagem: { emCurso: null, porConcluirHoje: 3 },
  tarefa: { emCurso: { texto: "Rever a ata da reunião" }, porConcluirHoje: 0 },
  longo: { emCurso: { texto: "Preparar os documentos da assembleia geral e enviar a convocatória às associações" }, porConcluirHoje: 12 },
  nada: { emCurso: null, porConcluirHoje: 0 },
};
const pedirDeVerdade = window.fetch.bind(window);
window.fetch = Object.assign(
  (alvo: RequestInfo | URL, opcoes?: RequestInit) => {
    const url = String(alvo instanceof Request ? alvo.url : alvo);
    if (!url.startsWith("/rh/api/")) return pedirDeVerdade(alvo, opcoes);
    const caso = FOCOS[new URLSearchParams(location.search).get("foco") ?? "omissao"];
    if (!caso || !url.startsWith("/rh/api/foco")) return Promise.resolve(new Response(null, { status: caso ? 403 : 503 }));
    return Promise.resolve(Response.json({ success: true, data: { ...caso, atrasadas: 0, contexto: "demonstracao" } }));
  },
  { preconnect: window.fetch.preconnect },
);

/** `&pendente=1`: every in-app entry shows the loading dot (in an app it comes from `useLinkStatus`). */
function PendenteShowcase() {
  return <PontoCarregamento pendente />;
}

function Conteudo({ nome }: { nome: string }) {
  return (
    <div className="m-pagina">
      <PageHeader
        breadcrumbs={[{ label: "Acompanhamento" }]}
        title="Caracterização"
        description={`Questionário anual às associações — exemplo da moldura de ${nome}.`}
        actions={
          <a href="#nova" className="m-btn m-btn-primary inline-flex min-h-11 items-center gap-2 rounded-lg px-4">
            <Plus aria-hidden size={20} /> Nova campanha
          </a>
        }
        separadores={
          <Separadores
            rotulo="Secções da caracterização"
            itens={[
              { href: "/campanhas", rotulo: "Campanhas", ativo: true },
              { href: "/respostas", rotulo: "Respostas" },
              { href: "/estatisticas", rotulo: "Estatísticas nacionais" },
              { href: "/documentos", rotulo: "Documentos públicos" },
              { href: "/regioes", rotulo: "Regiões" },
            ]}
          />
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {["Ano: 2026", "Estado", "Região"].map((c) => (
          <button key={c} type="button" className="m-btn m-btn-outline inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5">
            {c} <ChevronDown aria-hidden size={16} />
          </button>
        ))}
        <button type="button" className="m-btn m-btn-outline ml-auto inline-flex min-h-11 items-center rounded-lg px-4">
          Exportar respostas
        </button>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ["Associações convidadas", "87"],
          ["Respostas submetidas", "52"],
          ["Ainda por responder", "35"],
        ].map(([r, v]) => (
          <div key={r} className="m-surface px-5 py-4">
            <p className="text-sm text-muted-foreground">{r}</p>
            <p className="text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <div className="m-surface overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-sm text-muted-foreground">
            <tr>
              {["Campanha", "Período", "Respostas", "Estado"].map((c) => (
                <th key={c} className="border-b border-border px-5 py-3 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LINHAS.map(([n, p, r, e]) => (
              <tr key={n} className="border-b border-border last:border-0">
                <td className="px-5 py-3.5">
                  <a href="#" className="font-semibold underline decoration-border underline-offset-4">
                    {n}
                  </a>
                </td>
                <td className="px-5 py-3.5">{p}</td>
                <td className="px-5 py-3.5">{r}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge tone={e}>{e === "info" ? "A decorrer" : "Fechada"}</StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaginaShells() {
  const q = new URLSearchParams(location.search);
  if (q.get("vista") === "todas") {
    const tema = q.get("tema") ?? "claro";
    return (
      <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {TODAS.map((a) => (
          <iframe
            key={a}
            title={`Moldura — ${a}`}
            src={`?pagina=shells&app=${a}&tema=${tema}&movimento=reduzido`}
            className="h-[32rem] w-full rounded-xl border border-border bg-background"
          />
        ))}
      </div>
    );
  }
  const app = (document.documentElement.dataset.app ?? "backoffice") as Exclude<MutualAppId, "cartao">;
  const nome = nomeDaApp(app) ?? app;
  const semNav = app === "qr" || app === "portal";
  return (
    <AppShell
      app={app}
      caminhoAtual="/caracterizacao"
      disponiveis={TODAS}
      conta={
        app === "qr"
          ? undefined
          : {
              nome: "Ana Martins",
              perfil: "Serviços centrais",
              organizacao: "União das Mutualidades Portuguesas",
              variasOrganizacoes: true,
              onTerminarSessao: () => alert("Terminar sessão"),
            }
      }
      navegacao={semNav ? undefined : app === "backoffice" ? NAV_BACKOFFICE : NAV_SIMPLES}
      procura={app === "qr" ? undefined : <ProcuraApp rotulo={`Procurar em ${nome}`} onProcurar={() => undefined} />}
      IndicadorLigacao={new URLSearchParams(location.search).get("pendente") === "1" ? PendenteShowcase : undefined}
      inicioHref="#"
    >
      <Conteudo nome={nome} />
    </AppShell>
  );
}
