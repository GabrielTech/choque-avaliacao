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
  let erroMsg = null;
  try {
    const resp = await fetch("/api/enviar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ respostas })
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) erroMsg = dados.erro || "Erro ao enviar. Tente novamente.";
  } catch (e) { erroMsg = "Sem conexão com o servidor. Tente novamente."; }
  if (erroMsg) {
    $("mensagem").innerHTML = '<div class="msg erro">' + esc(erroMsg) + '</div>';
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

const ERROS_LOGIN = {
  "sem-cargo": 'Acesso negado: você precisa ter o cargo "Oficial" no Discord da CHOQUE.',
  "sem-servidor": "Você não está no servidor do Discord da CHOQUE.",
  "negado": "Login cancelado.",
  "estado": "Sessão de login inválida. Tente entrar novamente.",
  "config": "Erro de configuração do servidor. Avise a administração.",
};

function mostrarUsuario(d, idImg, idNome) {
  $(idNome).textContent = d.nome;
  if (d.avatar) { $(idImg).src = d.avatar; $(idImg).classList.remove("hidden"); }
}

async function verificarSessao() {
  const erro = new URLSearchParams(location.search).get("erro");
  if (erro) {
    $("avisoErro").innerHTML = '<div class="msg erro">' + esc(ERROS_LOGIN[erro] || "Erro no login.") + "</div>";
    history.replaceState(null, "", location.pathname);
  }
  try {
    const resp = await fetch("/api/sessao", { cache: "no-store" });
    const d = await resp.json();
    $("carregando").classList.add("hidden");
    if (!d.logado) { $("areaLogin").classList.remove("hidden"); return; }
    if (d.jaEnviou) { mostrarUsuario(d, "userAvatar2", "userNome2"); $("areaJaEnviou").classList.remove("hidden"); return; }
    mostrarUsuario(d, "userAvatar", "userNome");
    $("areaLogado").classList.remove("hidden");
  } catch (e) {
    $("carregando").classList.add("hidden");
    $("areaLogin").classList.remove("hidden");
  }
}

$("btnIniciar").onclick = () => {
  $("inicio").classList.add("hidden");
  $("progresso").classList.remove("hidden");
  $("formulario").classList.remove("hidden");
  window.scrollTo(0, 0);
};

verificarSessao();
