'use strict';
/* Tarot – nepovinný souhrn výkladu od umělé inteligence (Claude).
   Klíč zadává uživatelka v Nastavení. Ukládá se jen v tomto zařízení, zvlášť od ostatních dat,
   takže se nedostane do zálohy. Bez klíče se nikam nic neposílá. */

const AI_KEY = 'tarot-ai';
const AI_MODELS = [
  ['claude-opus-5-6', 'Nejlepší', 'Claude Opus 5.6 · zhruba 1 Kč za souhrn'],
  ['claude-sonnet-5-6', 'Střední', 'Claude Sonnet 5.6 · zhruba 50 haléřů za souhrn'],
  ['claude-haiku-5-5', 'Úsporný', 'Claude Haiku 5.5 · pár haléřů za souhrn'],
];
const AI_SYSTEM = `Jsi laskavá a věcná průvodkyně tarotem. Uživatelka se učí vykládat karty a prosí o souhrn svého výkladu.
Piš česky, tykej jí a oslovuj ji v ženském rodě.
Napiš jeden souvislý souhrn, který karty propojí do jedné odpovědi na její otázku – ne výčet karet po jedné. U malého výkladu asi 150–250 slov, u velkého nejvýš 350.
Všimni si, co se opakuje (živly, velká arkána, čísla, obrácené karty) a jak na sebe pozice navazují.
Na konec přidej jednu konkrétní radu a jednu otázku k zamyšlení.
Nepředpovídej s jistotou – tarot je zrcadlo k zamyšlení, rozhodnutí je vždy na ní. Ve věcech zdraví, práva a peněz ji odkaž na odborníky.
Piš prostý text v odstavcích, bez nadpisů, odrážek a hvězdiček.`;

let aiBusy = false;

function aiCfg() {
  try { const c = JSON.parse(localStorage.getItem(AI_KEY)); if (c && typeof c === 'object') return { key: String(c.key || ''), model: AI_MODELS.some(m => m[0] === c.model) ? c.model : AI_MODELS[0][0] }; } catch (e) { /* nic uloženého */ }
  return { key: '', model: AI_MODELS[0][0] };
}
function aiSet(c) { try { localStorage.setItem(AI_KEY, JSON.stringify(c)); } catch (e) { toast('Nepodařilo se uložit.'); } }

// Panel v Nastavení
function aiSettingsHTML() {
  const c = aiCfg();
  return `<section class="panel"><h3>✨ Souhrn od umělé inteligence</h3>
    <p class="small muted">Nepovinné. Když sem vložíš svůj klíč ke službě Claude, aplikace ti na požádání napíše souhrn výkladu na míru tvé otázce. Je to placená služba – platíš ji ze svého účtu u firmy Anthropic.</p>
    ${c.key ? `<p><b>Klíč je uložený</b> <span class="small muted">(končí na …${esc(c.key.slice(-4))})</span></p>
      <p style="margin-top:10px"><b>Kvalita souhrnu</b></p>
      ${AI_MODELS.map(m => `<button class="switch${c.model === m[0] ? ' on' : ''}" data-a="aiModel" data-m="${m[0]}" role="radio" aria-checked="${c.model === m[0]}"><i></i><span><b>${m[1]}</b><br><span class="small muted">${m[2]}</span></span></button>`).join('')}
      <div class="gap"></div><button class="btn sm danger" data-a="aiKeyDel">Smazat klíč z telefonu</button>`
    : `<label class="f" for="aikey">Můj klíč (začíná na sk-ant-)</label><input id="aikey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…">
      <div class="gap"></div><button class="btn sm" data-a="aiKeySave">Uložit klíč</button>`}
    <p class="small muted" style="margin-top:12px">Klíč zůstává jen v tomto telefonu a nedává se do zálohy. Nikomu ho neposílej. Při každém souhrnu odejde tvoje otázka a vytažené karty firmě Anthropic; jméno toho, pro koho vykládáš, se neposílá. Ceny jsou jen odhad – u svého účtu si nastav měsíční limit útraty.</p></section>`;
}

// Panel u výkladu (x = rozpracovaný výklad R, nebo záznam z deníku)
function aiPanelHTML(x) {
  const c = aiCfg();
  if (!c.key && !x.ai) return '';
  const id = x.id ? ` data-id="${esc(x.id)}"` : '';
  return `<div class="panel glow" id="aiPanel"><h3>✨ Souhrn od umělé inteligence</h3>
    ${x.ai ? x.ai.split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('') : '<p class="small muted">Spojí karty do jedné odpovědi na tvou otázku. Potřebuje internet a stojí pár haléřů až korunu z tvého účtu.</p>'}
    ${c.key ? `<button class="btn sm${x.ai ? ' ghost' : ''}" data-a="aiRun"${id}${aiBusy ? ' disabled' : ''}>${aiBusy ? 'Píšu souhrn…' : x.ai ? 'Napsat znovu' : 'Napsat souhrn'}</button>` : ''}
    <p class="small muted" style="margin-top:10px">Souhrn píše počítač – je to podnět k zamyšlení, ne jistota.</p></div>`;
}

// Zadání pro AI: rozložení, otázka a karty. Jméno („pro koho“) se neposílá.
function aiPrompt(x) {
  const sp = SPREADS[x.spread], pos = spreadPos(x.spread, x), out = [];
  out.push('Rozložení: ' + spreadName(x.spread, x));
  out.push('Otázka: ' + (String(x.question || '').trim() || 'bez konkrétní otázky'));
  if (x.who) out.push('Výklad nedělám pro sebe, ale pro někoho blízkého.');
  if (sp.opts && Array.isArray(x.opts) && x.opts.some(Boolean)) out.push(`Možnosti: A = ${x.opts[0] || 'první možnost'}, B = ${x.opts[1] || 'druhá možnost'}`);
  out.push('', 'Karty:');
  x.cards.forEach((k, i) => { const cd = BY_ID[k.id]; out.push(`${i + 1}. ${pos[i][0]} (${pos[i][1]}): ${cardName(cd)}${k.rev ? ' – obrácená' : ''}; klíčová slova: ${cd.kw}`); });
  out.push('', 'Prosím o souhrn tohoto výkladu.');
  return out.join('\n');
}

async function aiAsk(x) {
  const c = aiCfg();
  if (!navigator.onLine) throw new Error('Jsi bez internetu. Souhrn od AI zkus později.');
  const body = { model: c.model, max_tokens: 6000, system: AI_SYSTEM, output_config: { effort: 'low' }, messages: [{ role: 'user', content: aiPrompt(x) }] };
  const headers = { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
  // Když by model odpověď odmítl, služba sama zkusí náhradní model (u úsporného modelu to nejde).
  if (c.model !== 'claude-haiku-5-5') { headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; body.fallbacks = 'default'; }
  let res;
  try { res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) }); }
  catch (e) { throw new Error('Nepodařilo se spojit se službou. Zkontroluj internet a zkus to znovu.'); }
  let data = null;
  try { data = await res.json(); } catch (e) { /* odpověď není čitelná */ }
  if (!res.ok) {
    const msg = String(data && data.error && data.error.message || '');
    if (res.status === 401) throw new Error('Klíč neplatí. Zkontroluj ho v Nastavení.');
    if (/credit balance/i.test(msg)) throw new Error('Na účtu došel kredit. Dobít ho jde na webu Claude Console.');
    if (res.status === 429) throw new Error('Moc požadavků najednou nebo je vyčerpaný limit. Zkus to za chvíli.');
    if (res.status === 403) throw new Error('Tvůj účet tohle volání nedovoluje.');
    if (res.status >= 500) throw new Error('Služba je teď přetížená. Zkus to za chvíli.');
    throw new Error('Služba souhrn nenapsala (chyba ' + res.status + ').');
  }
  if (!data || data.stop_reason === 'refusal') throw new Error('Na tuhle otázku AI souhrn nenapsala. Zkus ji položit jinak.');
  const text = (Array.isArray(data.content) ? data.content : []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  if (!text) throw new Error('Souhrn přišel prázdný. Zkus to znovu.');
  return text.slice(0, 6000);
}

// Akce (klepnutí) – app.js si je přidá ke svým.
const AI_ACTIONS = {
  aiKeySave() {
    const v = ($('#aikey').value || '').trim();
    if (!/^sk-ant-[\w-]{20,}$/.test(v)) { toast('Tohle nevypadá jako klíč. Má začínat na sk-ant-'); return; }
    aiSet({ key: v, model: aiCfg().model }); render(); toast('Klíč uložen ✓');
  },
  aiKeyDel() { if (!confirm('Smazat klíč z tohoto telefonu? Souhrny od AI přestanou fungovat, dokud ho nezadáš znovu.')) return; try { localStorage.removeItem(AI_KEY); } catch (e) { /* nic */ } render(); toast('Klíč smazán'); },
  aiModel(el) { const c = aiCfg(); c.model = el.dataset.m; aiSet(c); render(); },
  async aiRun(el) {
    if (aiBusy) return;
    const id = el.dataset.id, x = id ? S.journal.find(j => j.id === id) : R;
    if (!x) return;
    if (!id) A.rNotes();
    if (x.ai && !confirm('Napsat souhrn znovu? Starý se přepíše a zaplatíš další.')) return;
    const draw = () => { const p = $('#aiPanel'); if (p && (id ? S.journal.includes(x) : R === x)) p.outerHTML = aiPanelHTML(x); };
    aiBusy = true; draw();
    try { x.ai = await aiAsk(x); if (id) save(); }
    catch (e) { toast(e.message); }
    aiBusy = false; draw();
  },
};
