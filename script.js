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
function getDb() {
  if (db) return db;
  const problema = configOk();
  if (problema) throw new Error(problema);
  db = window.supabase.createClient(limparUrl(SUPABASE_URL), SUPABASE_ANON_KEY.trim());
  return db;
}
const TOTAL = Object.keys(TITULOS_PAGINAS).length;
let pagina = 1;
const respostas = {};
const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function montarProgresso() {
  $("progresso").innerHTML = Array.from({ length: TOTAL }, (_, i) => `<div id="p${i + 1}"></div>`).join("");
}

function render() {
  $("tituloPagina").textContent = TITULOS_PAGINAS[pagina];
  $("contador").textContent = `Etapa ${pagina} de ${TOTAL}`;
  for (let i = 1; i <= TOTAL; i++) $("p" + i).classList.toggle("ativo", i <= pagina);
  $("btnVoltar").classList.toggle("hidden", pagina === 1);
  $("btnProximo").textContent = pagina === TOTAL ? "Enviar avaliação" : "Próxima página →";
  $("mensagem").innerHTML = "";

  $("campos").innerHTML = PERGUNTAS.filter(p => p.pagina === pagina).map(p => {
    const v = respostas[p.id] ?? "";
    let campo = "";
    if (p.tipo === "texto") campo = `<input type="text" data-id="${p.id}" value="${esc(v)}">`;
    else if (p.tipo === "numero") campo = `<input type="number" min="10" max="99" data-id="${p.id}" value="${esc(v)}">`;
    else if (p.tipo === "longo") campo = `<textarea data-id="${p.id}">${esc(v)}</textarea>`;
    else campo = p.opcoes.map(o =>
      `<label class="opcao"><input type="radio" name="q${p.id}" data-id="${p.id}" value="${esc(o)}" ${v === o ? "checked" : ""}>${esc(o)}</label>`).join("");
    return `<div class="pergunta" id="perg${p.id}"><label class="titulo">${p.id}. ${esc(p.label)}</label>${campo}</div>`;
  }).join("");
  window.scrollTo(0, 0);
}

function coletar() {
  document.querySelectorAll("[data-id]").forEach(el => {
    if (el.type === "radio") { if (el.checked) respostas[el.dataset.id] = el.value; }
    else respostas[el.dataset.id] = el.value.trim();
  });
}

function validar() {
  let primeiro = null;
  PERGUNTAS.filter(p => p.pagina === pagina).forEach(p => {
    const ok = respostas[p.id] && String(respostas[p.id]).length > 0;
    const caixa = $("perg" + p.id);
    caixa.querySelectorAll("input[type=text],input[type=number],textarea").forEach(e => e.classList.toggle("erro-campo", !ok));
    if (!ok && !primeiro) primeiro = caixa;
  });
  if (primeiro) {
    primeiro.scrollIntoView({ behavior: "smooth", block: "center" });
    $("mensagem").innerHTML = '<div class="msg erro">Responda todas as perguntas desta página antes de continuar.</div>';
    return false;
  }
  return true;
}

$("btnVoltar").onclick = () => { coletar(); pagina--; render(); };

$("btnProximo").onclick = async () => {
  coletar();
  if (!validar()) return;
  if (pagina < TOTAL) { pagina++; render(); return; }

  const btn = $("btnProximo");
  btn.disabled = true; btn.textContent = "Enviando...";
  let error = null;
  try {
    const r = await getDb().from("avaliacoes").insert({
      nome: respostas[1],
      idade: parseInt(respostas[2], 10) || null,
      id_jogo: respostas[3],
      respostas: respostas
    });
    error = r.error;
  } catch (e) { error = e; }
  if (error) {
    console.error(error);
    $("mensagem").innerHTML = '<div class="msg erro">Erro ao enviar: ' + esc(error.message || "tente novamente") + '</div>';
    btn.disabled = false; btn.textContent = "Enviar avaliação";
    return;
  }
  $("formulario").classList.add("hidden");
  $("progresso").classList.add("hidden");
  $("sucesso").classList.remove("hidden");
  window.scrollTo(0, 0);
};

montarProgresso();
render();

window.addEventListener("error", (e) => {
  const m = document.getElementById("mensagem");
  if (m) m.innerHTML = '<div class="msg erro">Erro no site: ' + esc(e.message) + '</div>';
});
