// Diz ao site quem está logado e se já enviou a avaliação
const { sessaoDoRequest, json, env, supabaseUrl } = require("./_util");

module.exports = async (req, res) => {
  try {
    const s = sessaoDoRequest(req);
    if (!s) return json(res, 200, { logado: false });

    let jaEnviou = false;
    try {
      const r = await fetch(`${supabaseUrl()}/rest/v1/avaliacoes?discord_id=eq.${encodeURIComponent(s.id)}&select=id&limit=1`, {
        headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: "Bearer " + env("SUPABASE_SERVICE_ROLE_KEY") },
      });
      if (r.ok) jaEnviou = (await r.json()).length > 0;
    } catch (e) { console.error(e); }

    json(res, 200, { logado: true, nome: s.nome, usuario: s.usuario, avatar: s.avatar, jaEnviou });
  } catch (e) {
    console.error(e);
    json(res, 500, { erro: "config" });
  }
};
