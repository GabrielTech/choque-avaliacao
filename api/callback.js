// Volta do Discord: confere se a pessoa está no servidor e tem o cargo Oficial
const {
  env, siteUrl, assinar, lerCookies, setCookie, redirecionar,
  COOKIE_SESSAO, COOKIE_STATE, DURACAO_SESSAO_S,
} = require("./_util");

module.exports = async (req, res) => {
  try {
    const url = new URL(req.url, "https://x");
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookies = lerCookies(req);
    setCookie(res, COOKIE_STATE, "", 0); // state é de uso único

    if (url.searchParams.get("error")) return redirecionar(res, "/?erro=negado");
    if (!code || !state || state !== cookies[COOKIE_STATE]) return redirecionar(res, "/?erro=estado");

    // 1) troca o code pelo token do usuário
    const tokenResp = await fetch("https://discord.com/api/v10/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env("DISCORD_CLIENT_ID"),
        client_secret: env("DISCORD_CLIENT_SECRET"),
        grant_type: "authorization_code",
        code,
        redirect_uri: siteUrl(req) + "/api/callback",
      }),
    });
    if (!tokenResp.ok) {
      console.error("Discord token:", tokenResp.status, await tokenResp.text());
      return redirecionar(res, "/?erro=config");
    }
    const { access_token } = await tokenResp.json();

    // 2) pergunta ao Discord o cadastro da pessoa no servidor da CHOQUE (inclui os cargos)
    const guildId = env("DISCORD_GUILD_ID");
    const membroResp = await fetch(`https://discord.com/api/v10/users/@me/guilds/${guildId}/member`, {
      headers: { Authorization: "Bearer " + access_token },
    });
    if (membroResp.status === 404 || membroResp.status === 403) return redirecionar(res, "/?erro=sem-servidor");
    if (!membroResp.ok) {
      console.error("Discord member:", membroResp.status, await membroResp.text());
      return redirecionar(res, "/?erro=config");
    }
    const membro = await membroResp.json();

    // 3) confere o cargo (aceita vários IDs separados por vírgula)
    const permitidos = env("DISCORD_ROLE_ID").split(",").map(s => s.trim()).filter(Boolean);
    const temCargo = (membro.roles || []).some(r => permitidos.includes(r));
    if (!temCargo) return redirecionar(res, "/?erro=sem-cargo");

    const u = membro.user || {};
    const avatar = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : null;
    const sessao = {
      id: u.id,
      usuario: u.username,
      nome: membro.nick || u.global_name || u.username,
      avatar,
      exp: Date.now() + DURACAO_SESSAO_S * 1000,
    };
    setCookie(res, COOKIE_SESSAO, assinar(sessao), DURACAO_SESSAO_S);
    redirecionar(res, "/");
  } catch (e) {
    console.error(e);
    redirecionar(res, "/?erro=config");
  }
};
