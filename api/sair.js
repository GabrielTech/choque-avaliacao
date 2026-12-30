const { setCookie, redirecionar, COOKIE_SESSAO } = require("./_util");
module.exports = (req, res) => {
  setCookie(res, COOKIE_SESSAO, "", 0);
  redirecionar(res, "/");
};
