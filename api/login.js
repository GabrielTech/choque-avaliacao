// Inicia o login com Discord
const crypto = require("crypto");
const { env, siteUrl, setCookie, redirecionar, COOKIE_STATE } = require("./_util");

module.exports = (req, res) => {
  try {
    const state = crypto.randomBytes(16).toString("hex");
    setCookie(res, COOKIE_STATE, state, 600);
    const params = new URLSearchParams({
      client_id: env("DISCORD_CLIENT_ID"),
      redirect_uri: siteUrl(req) + "/api/callback",
      response_type: "code",
      scope: "identify guilds.members.read",
      state,
    });
    redirecionar(res, "https://discord.com/oauth2/authorize?" + params.toString());
  } catch (e) {
    console.error(e);
    redirecionar(res, "/?erro=config");
  }
};
