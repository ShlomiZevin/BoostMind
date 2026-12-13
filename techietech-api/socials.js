// A customer's own accounts, for tagging it in its videos (his ask, 2026-12-13: "a place for the user name on each platform").
// The brand fills them on its agreement (/offer/<id>, optional - contract.js keeps them as contracts/<id>.socials); a session can set
// or fix them on the customer itself (customers/<id>.socials, scripts/customers/customer.mjs socials) and that one wins.
// Read by Backstage -> customers, the verse MCP and the Studio, which tags them by itself (zoomcut/render/publish.mjs tagsOf).
const NETS = ['instagram', 'tiktok', 'youtube', 'facebook', 'x'];
const OK = { instagram: /^[a-z0-9._]{1,30}$/i, tiktok: /^[a-z0-9._]{2,24}$/i, youtube: /^[\p{L}\p{M}\p{N}._·-]{3,30}$/u, facebook: /^[a-z0-9.]{3,60}$/i, x: /^[a-z0-9_]{1,15}$/i };
const HOST = { instagram: /(^|\.)instagram\.com$/, tiktok: /(^|\.)tiktok\.com$/, youtube: /(^|\.)youtube\.com$/, facebook: /(^|\.)(facebook|fb)\.com$/, x: /(^|\.)(x|twitter)\.com$/ };
// "@name", "name" or the account's link -> the name alone ('' = empty; null = not an account of this platform)
function handle(net, v) {
  let t = String(v ?? '').replace(/[​-‏‪-‮⁦-⁩]/g, '').trim();
  if (!t) return '';
  if (t.length > 300) return null;
  if (/^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)*\.com\//i.test(t)) {
    let u; try { u = new URL(/^https?:/i.test(t) ? t : `https://${t}`); } catch { return null; }
    if (!HOST[net].test(u.hostname.toLowerCase())) return null;
    let seg; try { seg = decodeURIComponent(u.pathname).split('/').filter(Boolean); } catch { return null; }
    if (net === 'facebook' && seg[0] === 'profile.php') { const id = u.searchParams.get('id') || ''; return /^\d{5,20}$/.test(id) ? id : null; }   // a page with no name of its own
    if ((net === 'youtube' || net === 'tiktok') && !(seg[0] || '').startsWith('@')) return null;   // /channel/UC..., a video: not a name that can be tagged
    t = seg[0] || '';
  }
  t = t.replace(/^@+\s*/, '');
  return OK[net].test(t) ? t : null;
}
// {instagram, ...} as typed -> only the filled ones, clean; bad = the first platform whose name isn't one
function clean(o) {
  const out = {};
  for (const n of NETS) { const h = handle(n, o && o[n]); if (h === null) return { bad: n }; if (h) out[n] = h; }
  return { socials: out };
}
module.exports = { NETS, handle, clean };
