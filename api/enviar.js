// Recebe a avaliação. Só aceita quem tem sessão válida (login Discord + cargo Oficial)
const { sessaoDoRequest, json, env, supabaseUrl } = require("./_util");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { erro: "metodo" });
  try {
    const s = sessaoDoRequest(req);
    if (!s) return json(res, 401, { erro: "Sessão expirada. Entre com o Discord novamente." });

    const r = req.body && req.body.respostas;
    if (!r || typeof r !== "object") return json(res, 400, { erro: "Dados inválidos." });

    const limpas = {};
    for (let i = 1; i <= 30; i++) {
      const v = r[i];
      if (typeof v !== "string" || !v.trim()) return json(res, 400, { erro: `A pergunta ${i} está sem resposta.` });
      if (v.length > 4000) return json(res, 400, { erro: `A resposta da pergunta ${i} é grande demais.` });
      limpas[i] = v.trim();
    }

    const chave = env("SUPABASE_SERVICE_ROLE_KEY");
    const resp = await fetch(`${supabaseUrl()}/rest/v1/avaliacoes`, {
      method: "POST",
      headers: { apikey: chave, Authorization: "Bearer " + chave, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        nome: limpas[1].slice(0, 120),
        idade: parseInt(limpas[2], 10) || null,
        id_jogo: limpas[3].slice(0, 60),
        respostas: limpas,
        discord_id: s.id,
        discord_nome: `${s.nome} (@${s.usuario})`,
        discord_avatar: s.avatar,
      }),
    });

    if (resp.status === 409) return json(res, 409, { erro: "Você já enviou sua avaliação." });
    if (!resp.ok) {
      console.error("Supabase insert:", resp.status, await resp.text());
      return json(res, 500, { erro: "Não foi possível salvar. Avise a administração." });
    }
    json(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    json(res, 500, { erro: "Erro no servidor. Avise a administração." });
  }
};
