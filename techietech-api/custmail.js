// THE email template for everything that goes to a customer (a brand) - his rule, 2026-12-19: "I want a fixed template for the
// mail that goes out" (after the review mail's black/orange/bordeaux was "really ugly"). Light: dark text on light grey, a white
// card for a note, a black button. Every customer mail (videoreview.js - a new cut; contract.js - the agreement) is built here only:
// a new kind of customer mail = call layout(), never a new look.
const guard = require('./guard');
const SITE = 'https://shlomiverse.com';
const C = { bg: '#f3f3f5', ink: '#16161a', text: '#33333a', soft: '#6b6b75', faint: '#8a8a93' };

// parts (every one optional): brandLogo, brand, hello (a first name), title, sub, poster {src, href, caption}, body, small,
// note {head, text}, big (a code / number in large type), button, href, footer
function layout(o) {
  const e = guard.esc;
  const logos = `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 22px"><tr>
<td style="padding:0 8px"><img src="${SITE}/verse/logo-160.png" width="64" height="64" alt="שלומיוורס" style="display:block;border:0"></td>
${o.brandLogo || o.brand ? `<td style="padding:0 6px;color:${C.faint};font-size:22px">×</td>
<td style="padding:0 8px">${o.brandLogo ? `<img src="${e(o.brandLogo)}" width="56" height="56" alt="${e(o.brand || '')}" style="display:block;border:0;border-radius:14px;background:#ffffff;padding:4px;box-shadow:0 2px 8px rgba(0,0,0,.08)">` : `<span style="font-size:20px;font-weight:800">${e(o.brand)}</span>`}</td>` : ''}</tr></table>`;
  return `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:${C.bg}"><div dir="rtl" style="background:${C.bg};padding:34px 16px 30px;font-family:Heebo,Arial,sans-serif;text-align:center;color:${C.ink}">
${logos}
${o.hello ? `<div style="font-size:17px;color:#44444c;margin-bottom:6px">היי ${e(o.hello)},</div>` : ''}
${o.title ? `<div style="font-size:26px;line-height:1.25;font-weight:900;margin:0 auto 6px;max-width:460px">${e(o.title)}</div>` : ''}
${o.sub ? `<div style="font-size:16px;color:${C.soft};font-weight:700;margin-bottom:22px">${e(o.sub)}</div>` : ''}
${o.poster && o.poster.src ? `<a href="${e(o.poster.href || o.href || '')}" style="text-decoration:none"><img src="${e(o.poster.src)}" width="240" alt="" style="display:block;margin:0 auto;border:0;border-radius:18px;max-width:70%;height:auto;box-shadow:0 14px 32px rgba(0,0,0,.18)"></a>
${o.poster.caption ? `<div style="font-size:13px;color:${C.faint};margin-top:8px">${e(o.poster.caption)}</div>` : ''}` : ''}
${o.body ? `<div style="font-size:16px;line-height:1.6;color:${C.text};max-width:440px;margin:20px auto 0;white-space:pre-line">${e(o.body)}</div>` : ''}
${o.small ? `<div style="font-size:14px;line-height:1.6;color:${C.soft};max-width:440px;margin:10px auto 0">${e(o.small)}</div>` : ''}
${o.big ? `<div style="font-size:42px;font-weight:900;letter-spacing:10px;color:${C.ink};direction:ltr;margin:18px 0">${e(o.big)}</div>` : ''}
${o.note && o.note.text ? `<div dir="rtl" style="max-width:440px;margin:20px auto 0;text-align:right;background:#ffffff;border-right:3px solid ${C.ink};border-radius:12px;padding:14px 16px;box-shadow:0 2px 10px rgba(0,0,0,.06)">
${o.note.head ? `<div style="font-size:13px;font-weight:800;color:${C.ink};margin-bottom:4px">${e(o.note.head)}</div>` : ''}<div style="font-size:15px;line-height:1.6;color:${C.text}">${e(o.note.text)}</div></div>` : ''}
${o.href && o.button ? `<a href="${e(o.href)}" style="display:inline-block;margin-top:26px;background:${C.ink};color:#ffffff;font-weight:800;font-size:17px;text-decoration:none;padding:15px 36px;border-radius:99px">${e(o.button)}</a>` : ''}
<div style="font-size:13px;color:${C.faint};margin-top:28px;line-height:1.6">${o.footer === undefined ? 'יש שאלה? אפשר פשוט להשיב למייל הזה.<br>שלומיוורס' : e(o.footer)}</div></div></body></html>`;
}
module.exports = { layout };
