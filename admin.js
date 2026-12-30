function limparUrl(u) {
  u = String(u || "").trim().replace(/^["']|["']$/g, "");
  if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  return u.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
}
function configOk() {
  if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined") return "config.js não foi carregado.";
  if (SUPABASE_URL.includes("COLE_AQUI") || SUPABASE_ANON_KEY.includes("COLE_AQUI")) return "O config.js ainda não foi preenchido.";
  try { new URL(limparUrl(SUPABASE_URL)); } catch (e) { return "A SUPABASE_URL no config.js é inválida (deve ser https://xxxx.supabase.co)."; }
  return null;
}
let db = null;
const problemaConfig = configOk();
if (!problemaConfig) db = window.supabase.createClient(limparUrl(SUPABASE_URL), SUPABASE_ANON_KEY.trim());

function traduzirErroLogin(msg) {
  const m = (msg || "").toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos (ou o usuário não existe neste projeto Supabase).";
  if (m.includes("not confirmed")) return "E-mail não confirmado. No Supabase, confirme o usuário (Auto Confirm).";
  if (m.includes("fetch") || m.includes("url")) return "Não foi possível conectar ao Supabase. Verifique a SUPABASE_URL no config.js.";
  return msg;
}
const $ = (id) => document.getElementById(id);
let todas = [];
let filtro = "todos";
let atual = null;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const mostrar = (tela) => ["telaLogin", "telaLista", "telaDetalhe"].forEach(t => $(t).classList.toggle("hidden", t !== tela));
const badge = (s) => `<span class="badge ${s}">${s.toUpperCase()}</span>`;

async function iniciar() {
  if (problemaConfig) { mostrar("telaLogin"); $("msgLogin").innerHTML = '<div class="msg erro">Erro de configuração: ' + problemaConfig + '</div>'; return; }
  const { data } = await db.auth.getSession();
  if (data.session) { await carregar(); mostrar("telaLista"); } else mostrar("telaLogin");
}

$("btnLogin").onclick = async () => {
  $("msgLogin").innerHTML = "";
  if (problemaConfig) { $("msgLogin").innerHTML = '<div class="msg erro">Erro de configuração: ' + problemaConfig + '</div>'; return; }
  let error = null;
  try {
    const r = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("senha").value });
    error = r.error;
  } catch (e) { error = e; }
  if (error) { $("msgLogin").innerHTML = '<div class="msg erro">Falha no login: ' + traduzirErroLogin(error.message) + '</div>'; return; }
  await carregar(); mostrar("telaLista");
};
$("senha").addEventListener("keydown", e => { if (e.key === "Enter") $("btnLogin").click(); });

$("btnSair").onclick = async () => { await db.auth.signOut(); mostrar("telaLogin"); };

async function carregar() {
  const { data, error } = await db.from("avaliacoes").select("*").order("created_at", { ascending: false });
  if (error) { $("lista").innerHTML = '<div class="msg erro">Sem permissão ou erro ao carregar.</div>'; return; }
  todas = data; renderLista();
}

function renderLista() {
  const itens = todas.filter(a => filtro === "todos" || a.status === filtro);
  $("lista").innerHTML = itens.length ? itens.map(a => `
    <div class="item-lista" data-id="${a.id}">
      <div><strong>${esc(a.nome)}</strong><br><small style="color:var(--mut)">ID ${esc(a.id_jogo)} • ${esc(a.idade)} anos • ${a.discord_nome ? "Discord: " + esc(a.discord_nome) + " • " : ""}${new Date(a.created_at).toLocaleString("pt-BR")}</small></div>
      <div>${a.nota !== null ? `<strong>${a.nota}</strong> ` : ""}${badge(a.status)}</div>
    </div>`).join("") : "<p>Nenhuma avaliação encontrada.</p>";
  document.querySelectorAll(".item-lista").forEach(el => el.onclick = () => abrir(el.dataset.id));
}

$("filtros").onclick = (e) => {
  if (e.target.tagName !== "BUTTON") return;
  filtro = e.target.dataset.f;
  document.querySelectorAll("#filtros button").forEach(b => b.classList.toggle("ativo", b === e.target));
  renderLista();
};

function abrir(id) {
  atual = todas.find(a => String(a.id) === String(id));
  $("detNome").textContent = atual.nome;
  $("detBadge").innerHTML = badge(atual.status);
  $("detInfo").textContent = `ID ${atual.id_jogo} • ${atual.idade} anos • ${atual.discord_nome ? "Discord: " + atual.discord_nome + " (" + atual.discord_id + ") • " : ""}enviado em ${new Date(atual.created_at).toLocaleString("pt-BR")}`;
  $("detRespostas").innerHTML = PERGUNTAS.map(p => `
    <div class="resposta"><div class="q">${p.id}. ${esc(p.label)}</div><div class="r">${esc(atual.respostas[p.id]) || "<em>sem resposta</em>"}</div></div>`).join("");
  $("nota").value = atual.nota ?? "";
  $("observacao").value = atual.observacao ?? "";
  $("msgAval").innerHTML = "";
  mostrar("telaDetalhe"); window.scrollTo(0, 0);
}

$("btnVoltarLista").onclick = () => mostrar("telaLista");

async function avaliar(status) {
  const nota = $("nota").value === "" ? null : parseFloat($("nota").value);
  if (nota === null || nota < 0 || nota > 10) { $("msgAval").innerHTML = '<div class="msg erro">Informe uma nota entre 0 e 10.</div>'; return; }
  const { error } = await db.from("avaliacoes").update({ status, nota, observacao: $("observacao").value.trim() }).eq("id", atual.id);
  if (error) { $("msgAval").innerHTML = '<div class="msg erro">Erro ao salvar.</div>'; return; }
  await carregar();
  $("msgAval").innerHTML = `<div class="msg sucesso">Candidato ${status === "aprovado" ? "aprovado" : "reprovado"} com sucesso.</div>`;
  $("detBadge").innerHTML = badge(status);
}
$("btnAprovar").onclick = () => avaliar("aprovado");
$("btnReprovar").onclick = () => avaliar("reprovado");

iniciar();
