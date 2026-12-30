// Funções compartilhadas pelas rotas /api (arquivos que começam com "_" não viram rotas)
const crypto = require("crypto");

const COOKIE_SESSAO = "choque_sessao";
const COOKIE_STATE = "choque_state";
const DURACAO_SESSAO_S = 3 * 60 * 60; // 3 horas

function env(nome) {
  const v = process.env[nome];
  if (!v || !v.trim()) throw new Error("Variável de ambiente ausente: " + nome);
  return v.trim();
}

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.trim().replace(/\/+$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return "https://" + host;
}

function supabaseUrl() {
  let u = env("SUPABASE_URL").replace(/^["']|["']$/g, "");
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
}

function hmac(texto) {
  return crypto.createHmac("sha256", env("SESSION_SECRET")).update(texto).digest("base64url");
}

function assinar(payload) {
  const corpo = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return corpo + "." + hmac(corpo);
}

function verificar(token) {
  if (!token || token.indexOf(".") < 0) return null;
  const [corpo, sig] = token.split(".");
  const esperado = hmac(corpo);
  const a = Buffer.from(sig || ""), b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(corpo, "base64url").toString());
    if (!p.exp || Date.now() > p.exp) return null;
    return p;
  } catch (e) { return null; }
}

function lerCookies(req) {
  const out = {};
  (req.headers.cookie || "").split(";").forEach(par => {
    const i = par.indexOf("=");
    if (i > 0) out[par.slice(0, i).trim()] = decodeURIComponent(par.slice(i + 1).trim());
  });
  return out;
}

function setCookie(res, nome, valor, maxAgeS) {
  const c = `${nome}=${encodeURIComponent(valor)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeS}`;
  const atual = res.getHeader("Set-Cookie");
  const lista = !atual ? [] : Array.isArray(atual) ? atual : [atual];
  res.setHeader("Set-Cookie", [...lista, c]);
}

function sessaoDoRequest(req) {
  return verificar(lerCookies(req)[COOKIE_SESSAO]);
}

function redirecionar(res, destino) {
  res.statusCode = 302;
  res.setHeader("Location", destino);
  res.end();
}

function json(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

module.exports = {
  COOKIE_SESSAO, COOKIE_STATE, DURACAO_SESSAO_S,
  env, siteUrl, supabaseUrl, assinar, verificar, lerCookies, setCookie,
  sessaoDoRequest, redirecionar, json,
};
