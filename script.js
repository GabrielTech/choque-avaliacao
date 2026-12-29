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

// ===== TELA INICIAL =====
// Imagem de reserva (ilustração) caso a foto ainda não esteja na pasta "imagens"
function ilustracaoPolicial(cor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16233f"/><stop offset="1" stop-color="#0a0f1a"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/><path d="M30 400 C30 300 90 270 150 270 C210 270 270 300 270 400Z" fill="${cor}"/><path d="M125 270 L150 320 L175 270Z" fill="#e6edf3"/><rect x="128" y="215" width="44" height="60" rx="14" fill="#d9a77c"/><ellipse cx="150" cy="185" rx="48" ry="58" fill="#e0b088"/><path d="M92 150 Q150 95 208 150 L208 160 Q150 130 92 160Z" fill="#0d1117"/><path d="M85 150 Q150 60 215 150 L215 170 L85 170Z" fill="${cor}"/><rect x="80" y="160" width="140" height="14" rx="5" fill="#0d1117"/><path d="M150 100 l9 18 20 3 -14 14 4 20 -19 -10 -19 10 4 -20 -14 -14 20 -3Z" fill="#f2c94c" transform="translate(0,-6) scale(1)"/><circle cx="130" cy="190" r="4" fill="#222"/><circle cx="170" cy="190" r="4" fill="#222"/><rect x="138" y="216" width="24" height="4" rx="2" fill="#a0634a"/><circle cx="105" cy="320" r="9" fill="#f2c94c"/><rect x="170" y="305" width="60" height="10" rx="3" fill="#f2c94c" opacity=".85"/></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
document.querySelectorAll("img.pol").forEach((img, i) => {
  const cores = ["#1f3a6b", "#1f6feb", "#243b55"];
  img.onerror = () => { img.onerror = null; img.src = ilustracaoPolicial(cores[i % 3]); };
  if (img.complete && img.naturalWidth === 0) img.onerror();
});

document.getElementById("btnIniciar").onclick = () => {
  document.getElementById("inicio").classList.add("hidden");
  document.getElementById("progresso").classList.remove("hidden");
  document.getElementById("formulario").classList.remove("hidden");
  window.scrollTo(0, 0);
};
