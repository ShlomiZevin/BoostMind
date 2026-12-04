// How we write scripts in the Shlomiverse - the writing guide every GPT reads through the MCP before it writes (his ask,
// 2026-11-17: "a skill that whoever works with our MCP will read and work accordingly ... and after a session I tell him
// 'we learned stuff, update the skill'"). One record, Firestore scriptCraft/guide: {text (the guide, markdown), lessons:
// [{d, text, characters, why}] (what a session learned, added at his word), v, updated, by}. Every change keeps the record
// as it was in scriptCraft/guide/versions - nothing he wrote is ever lost. Read / written by mcp.js; the seed below is the
// first version, from his words (2026-11-17) - once the record exists the database is the truth, not this file.
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');

const SEED = `# איך כותבים תסריט בשלומיוורס

השלומיוורס אמיתי: הדמויות הן אנשים אמיתיים, וכל סרטון הוא רגע מהחיים שלהן. כותבים בעברית, לסרטון קצר (טיקטוק / אינסטגרם).

## 1. קודם הדמות
לפני השורה הראשונה - get_character לכל דמות שבסצנה. דף הדמות (Backstage → דמויות, ששלומי מעצב) הוא האמת היחידה עליה:
מי זה, איך מדבר, מה מצחיק, הפרודיה, הדיסוננס, הניואנסים, הקאצ'פרייז. לא ממציאים לדמות משהו שסותר את הדף.
"החיים שלה" בדף = אירוע לכל סרטון, לפי הסדר - זו ההמשכיות: מה כבר קרה לה, ומה היא יודעת.

## 2. הצחוק בא מהאמת
זה לא צריך להיות "סופר מצחיק". זה צריך להיות "אלוהים, זה כל כך אמיתי, זה כל כך נכון".
- תופסים ניואנס פשוט מהיומיום: משפט שכולם שמעו, תנועה קטנה, הרגל, מבוכה מוכרת, הדרך שבה מישהו עונה לטלפון.
  הצחוק בא מההכרה. ניואנס קטן ומדויק שווה יותר מבדיחה גדולה.
- כל שורה נשמעת בדיוק כמו שהדמות הזאת הייתה אומרת אותה - אוצר המילים שלה, המנגינה שלה, מה שהיא לא הייתה אומרת אף פעם.
- בלי פאנצ'ים מאולצים, בלי קריצות לקהל, בלי להסביר את הבדיחה.

## 3. מה מצחיק בדמות - הפרודיה והדיסוננס
לכל דמות יש פרודיה (מה היא משקפת מהחיים) ודיסוננס (הסתירה שבלב שלה). בונים מצב שמפעיל את הסתירה הזאת מול העיניים -
לא מספרים עליה. שתי דמויות בסצנה = שני דיסוננסים שנפגשים.

## 4. קאצ'פרייז - רק מהדף, ובמשורה
רק המשפטים שבדף הדמות, אחד או שניים בסרטון, במקום שבו הם נוחתים טבעי. דמות בלי קאצ'פרייז - כל הדיבור שלה הוא החתימה.

## 5. תסריטים שכבר עבדו - מעתיקים את המכניקה
לדמות שכבר יש לה סרטונים: list_videos ואז get_video לתמלולים. בונים על המכניקה שעבדה - המבנה, הקצב, איך המצב מסלים,
איפה ההפתעה, מי מגיב למי, איך זה נגמר. מעתיקים את המכניקה, לא את הבדיחות ולא את המשפטים. כששלומי אומר איזה סרטון
עבד במיוחד - מתחילים ממנו.

## 6. איך התסריט כתוב - בעיקר מה שהדמויות אומרות
- התסריט הוא הטקסט: הדיאלוג והמילים שהדמויות מדברות. זה מה ששלומי צריך.
- כמעט בלי הוראות בימוי. לא כותבים מה הדמות מרגישה, איך היא מגיבה, מה הפרצוף שלה או איך היא זזה - שלומי משחק את
  זה בעצמו. מותר משהו קטן כשבלעדיו לא מבינים (\`[טלפון מצלצל]\`, \`[שתיקה 0.8]\`), בסוגריים מרובעים, ובמשורה.
- כל שורה: \`שם הדמות: הטקסט\` (השם כמו בדף הדמות).
- שורה שנקטעת באמצע נגמרת ב-\`—\` (מישהו נכנס לו לדברים).
- קצר. כל שורה מקדמת משהו; שורה שאפשר להוריד - מורידים.

## 7. אפשרות: סוף שרק בשלומיוורס
יש לנו פורמט שבו הגרסה לרשתות "מאבדת קליטה" ברגע הכי מותח: שני גליצ'ים, התמונה קופאת ומתפרקת לפיקסלים, ו"הקשר עם
יקום שלומיוורס נותק - לסיום המלא מוזמנים לטוס לביקור". השלומיוורס הוא יקום מקביל של אנשים אמיתיים, אז זה לא "תוכן
נעול" - פשוט הקליטה משם נפלה. הסוף - השיא, הפאנץ', מה שקרה באמת - רק בשלומיוורס.
זו אפשרות לדבר עליה עם שלומי, לא חובה: לא כל תסריט בנוי ככה, ולא מציעים את זה כל פעם.
כשזה מתאים (יש צוק טבעי, וסוף ששווה קליק) - אפשר להציע, ואם הוא רוצה: מסמנים בתסריט את המקום שבו הקליטה נופלת,
בשורה נפרדת: \`[עד כאן ברשתות]\`. הנפילה היא רגע לפני התשובה / הגילוי / השיא, כשהצופה הכי רוצה לדעת מה קורה - גם באמצע
משפט (קליטה שנופלת לא מחכה לסוף המשפט). הכי טוב כשהנפילה עצמה מצחיקה בתוך הסצנה (שיחת זום, "תישאר איתי על הקו").

## 8. בסוף הסשן - שומרים מה שלמדנו
רק כששלומי מבקש ("למדנו משהו", "תעדכן", "תכניס לסקיל של התסריטים") - בכל רגע בסשן, לא רק בסוף:
- משהו על דמות מסוימת (ניואנס, מה מצחיק אותה, איך היא מדברת, משפט שלה) → update_character_sheet. קודם מראים לו בדיוק מה
  ישתנה בדף, ורק אחרי שהוא מאשר - שולחים.
- משהו על איך כותבים בכלל → update_writing_guide (add_lesson) - לקח אחד, ברור, במילים שלו.
`;

// Two guides (his ask, 2026-12-04: "how we write scripts for ads ... systematic"): `sketch` = the guide above (scriptCraft/guide),
// `ad` = only what is DIFFERENT when the script is a sponsored video for a brand (scriptCraft/ads) - it sits ON TOP of the
// sketch guide, never instead of it: an ad is still a Shlomiverse sketch, so a GPT writing one reads both. The ads guide starts
// EMPTY (his call): it is written only from what he and his ChatGPT conclude, starting with the first brand script he writes with it. What one
// brand likes or refuses is not here - it is that customer's notes (customers.js).
const KINDS = { sketch: { doc: 'guide', seed: SEED, title: 'איך כותבים תסריט בשלומיוורס' }, ad: { doc: 'ads', seed: '', title: 'איך כותבים תסריט לפרסומת (ממומן למותג)' } };
const kindOf = (k) => (k === 'ad' ? 'ad' : 'sketch');
const ref = (k) => admin.firestore().collection('scriptCraft').doc(KINDS[kindOf(k)].doc);
async function get(k = 'sketch') {
  const d = await ref(k).get();
  return d.exists ? d.data() : { text: KINDS[kindOf(k)].seed, lessons: [], v: 0 };
}
const day = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
function text(g) {
  const ls = (g.lessons || []).map((l) => `- ${l.d}${l.characters ? ` (${l.characters})` : ''}: ${l.text}`).join('\n');
  return `${g.text}${ls ? `\n## לקחים מסשנים (מה שלמדנו - חלק מהמדריך)\n${ls}\n` : ''}`;
}
// what a GPT reads before it writes: the sketch guide; for an ad, the sketch guide AND the ads guide on top of it
async function read(k = 'sketch') {
  const base = text(await get('sketch'));
  if (kindOf(k) !== 'ad') return base;
  const ad = await get('ad'), body = text(ad).trim();
  return `${base}\n\n---\n\n# ${KINDS.ad.title}\nזה תסריט ממומן למותג: כל מה שלמעלה נשאר בתוקף - זה עדיין סרטון של השלומיוורס. כאן רק מה ששונה כשיש מותג.\nלפני הכתיבה: get_customer של המותג - הבריף שלהם (כולל מה שאסור), ההסכם, וההערות שלמדנו עליהם - והם גוברים על כל השאר.\n\n${body || `(עוד אין כאן כלום - המדריך הזה נבנה מהסשנים של שלומי. בסוף סשן, כששלומי מבקש לשמור את המסקנות: update_writing_guide עם kind = "ad".)`}\n`;
}
// action: add_lesson {text, characters?, why?} | rewrite {text, why, clear_lessons?} - the old record goes to versions first
async function change(a, by) {
  const k = kindOf(a.kind), g = await get(k), next = { text: g.text, lessons: [...(g.lessons || [])] };
  const t = String(a.text || '').trim();
  if (!t) return { error: 'text is empty' };
  if (a.action === 'add_lesson') next.lessons.push({ d: day(), text: t.slice(0, 2000), characters: String(a.characters || '').slice(0, 200), why: String(a.why || '').slice(0, 500) });
  else if (a.action === 'rewrite') {
    if (!String(a.why || '').trim()) return { error: 'a rewrite needs why - what changed and why' };
    if (String(g.text || '').trim() && t.length < 200) return { error: 'a rewrite is the WHOLE guide - this text is too short (to add one thing use add_lesson)' };
    next.text = t.slice(0, 40000);
    if (a.clear_lessons) next.lessons = [];
  } else return { error: 'action is add_lesson or rewrite' };
  const v = (g.v || 0) + 1;
  if (g.v) await ref(k).collection('versions').doc(String(g.v)).set({ text: g.text, lessons: g.lessons || [], replacedBy: by, why: String(a.why || a.action), t: FieldValue.serverTimestamp() });
  await ref(k).set({ ...next, v, updated: FieldValue.serverTimestamp(), by });
  return { ok: true, v, lessons: next.lessons.length, kind: k };
}

module.exports = { get, text, read, change, SEED, KINDS };
