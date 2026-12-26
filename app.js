{
const KEY = 'weinkeller.v1', $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const artOf = Object.fromEntries(ARTEN.map(a => [a[0], a]));
const dishOf = Object.fromEntries(GERICHTE.map(g => [g[0], g]));
const SUESSE = { trocken: 'Trocken', feinherb: 'Halbtrocken / feinherb', suess: 'Lieblich / süß' };
const year = new Date().getFullYear();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const int = (v, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : ''; };

// Everything that enters the list, typed or imported, goes through here.
function clean(w) {
  if (!w || typeof w !== 'object') return null;
  const t = (v, n) => String(v ?? '').trim().slice(0, n);
  const r = { id: t(w.id, 40) || newId(), art: artOf[w.art] ? w.art : 'weiss', name: t(w.name, 120), sorte: t(w.sorte, 80), winzer: t(w.winzer, 120), jahr: int(w.jahr, 1900, 2100), suesse: SUESSE[w.suesse] ? w.suesse : 'trocken', zahl: int(w.zahl, 0, 9999) || 0, ort: t(w.ort, 80), bis: int(w.bis, 1900, 2150), stern: int(w.stern, 0, 5) || 0, notiz: t(w.notiz, 1000), bsp: !!w.bsp };
  return r.name || r.sorte ? r : null;
}
let mem = [], view = 'keller', filter = '', dish = '', saveOk = true;
try { mem = (JSON.parse(localStorage.getItem(KEY)) || []).map(clean).filter(Boolean); } catch { mem = []; }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); saveOk = true; }
  catch { saveOk = false; }
  draw();
  if (!saveOk) toast('Speichern hat nicht geklappt. Bitte eine Sicherung machen.');
}

function grape(art, sorte) {
  const q = norm(sorte); if (!q) return null;
  const list = SORTEN.filter(s => s[1] === art);
  const hit = x => list.find(s => norm(s[0]) === x) || list.find(s => x.includes(norm(s[0])))
    || (x.length > 3 && list.find(s => norm(s[0]).includes(x)));
  const direct = hit(q); if (direct) return direct;
  for (const a in ALIAS) if (q.includes(norm(a))) { const h = hit(norm(ALIAS[a])); if (h) return h; }
  if (art === 'saft' && /rot|dornf|spaetb|trolling|regent|lemberg/.test(q)) return list[1];
  return null;
}
const styleOf = (art, g) => STILE.indexOf(g ? g[2] : STANDARD[art]);
// 0–5, digits from the table plus sweetness and signature dishes
function fit(d, art, g, suesse) {
  let s = +d[3][styleOf(art, g)]; const f = d[4];
  if (art !== 'saft') {
    if (f === 's') s += suesse === 'suess' ? 2.5 : suesse === 'feinherb' ? 1 : -.5;
    else if (f === 'b') s += suesse === 'suess' ? 3 : suesse === 'feinherb' ? 1 : 0;
    else if (f === 'h') s += suesse === 'suess' ? .5 : suesse === 'feinherb' ? 1 : 0;
    else if (f !== 'o') s -= suesse === 'suess' ? 1.5 : suesse === 'feinherb' ? .3 : 0;
  }
  if (g && g[3].split(' ').includes(d[0]) && s >= 2) s += .7;
  return Math.max(0, Math.min(5, s));
}
const word = s => s >= 4.7 ? 'Passt perfekt' : s >= 3.7 ? 'Passt sehr gut' : s >= 2.7 ? 'Passt gut' : s >= 1.7 ? 'Geht' : 'Eher nicht';
const meter = s => `<span class="meter" role="img" aria-label="${s.toFixed(1).replace('.', ',')} von 5"><i style="width:${s * 20}%"></i></span>`;
const best = (art, g, su) => GERICHTE.filter(d => d[0] !== 'solo').map(d => [d, fit(d, art, g, su)]).sort((a, b) => b[1] - a[1]);
const title = w => w.name || w.sorte;
const sub = w => [w.name && w.sorte, w.winzer, w.jahr].filter(Boolean).join(', ');
const soon = w => w.bis && w.bis <= year;
const dueTag = w => soon(w) ? `<span class="tag">${w.bis < year ? 'Überfällig, bis ' + w.bis : 'Dieses Jahr trinken'}</span>` : '';

function bottle(c, art) {
  const s = art === 'saft' ? 'M15 8h14v16c0 6 7 8 7 17v63q0 4-4 4H12q-4 0-4-4V41c0-9 7-11 7-17z'
    : art === 'sekt' || art === 'secco' ? 'M17 4h10v24c0 12 10 16 10 32v44q0 4-4 4H11q-4 0-4-4V60c0-16 10-20 10-32z'
    : art === 'weiss' ? 'M18 4h8v24c0 14 8 20 8 36v40q0 4-4 4H14q-4 0-4-4V64c0-16 8-22 8-36z'
    : 'M17 4h10v28c0 6 8 6 8 14v58q0 4-4 4H13q-4 0-4-4V46c0-8 8-8 8-14z';
  return `<svg viewBox="0 0 44 112" aria-hidden="true"><path d="${s}" fill="${c}"/><path d="M14 58v40" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/><path d="M${art === 'saft' ? 15 : 17} 4h${art === 'saft' ? 14 : 10}v${art === 'sekt' ? 24 : 12}h-${art === 'saft' ? 14 : 10}z" fill="#260a16"/><path d="M${art === 'weiss' ? 10 : 9} 70h${art === 'weiss' ? 24 : 26}v22H${art === 'weiss' ? 10 : 9}z" fill="#fff"/><path d="M15 78h14M18 84h8" stroke="#5c0f2b" stroke-width="2"/></svg>`;
}
function drawRack() {
  $('rack').className = filter ? 'on' : '';
  $('rack').innerHTML = ARTEN.map(([id, n, c]) => `<button data-f="${id}" aria-pressed="${filter === id}">${bottle(c, id)}<b>${mem.filter(w => w.art === id).reduce((a, w) => a + w.zahl, 0)}</b>${n}</button>`).join('');
}
function rowHtml(w) {
  return `<div class="row"><button class="go" data-open="${esc(w.id)}"><i class="dot" style="background:${artOf[w.art][2]}"></i><span><strong>${esc(title(w))}</strong><span class="mut">${esc(sub(w))}</span>${w.zahl ? dueTag(w) : ''}</span></button><span class="cnt"><button data-dec="${esc(w.id)}" aria-label="Eine Flasche weniger: ${esc(title(w))}">−</button><b>${w.zahl}</b><button data-inc="${esc(w.id)}" aria-label="Eine Flasche mehr: ${esc(title(w))}">+</button></span></div>`;
}
function drawList() {
  if (!mem.length) {
    $('list').innerHTML = `<div class="empty"><h2>Noch keine Flasche im Regal</h2><p class="mut">Nimm deinen ersten Wein auf. Art und Rebsorte reichen, den Rest kannst du später ergänzen.</p><div class="btns"><button class="pri" data-new>Ersten Wein aufnehmen</button><button class="sec" data-demo>Mit Beispielen ansehen</button></div></div>`; return;
  }
  const q = norm($('q').value), by = $('sort').value, ai = w => ARTEN.findIndex(a => a[0] === w.art);
  const nm = (a, b) => title(a).localeCompare(title(b), 'de');
  const cmp = { art: (a, b) => ai(a) - ai(b) || nm(a, b), name: nm, sorte: (a, b) => (a.sorte || '\uffff').localeCompare(b.sorte || '\uffff', 'de') || nm(a, b), winzer: (a, b) => (a.winzer || '\uffff').localeCompare(b.winzer || '\uffff', 'de') || nm(a, b), alt: (a, b) => (a.jahr || 9999) - (b.jahr || 9999), bis: (a, b) => (a.bis || 9999) - (b.bis || 9999), viel: (a, b) => b.zahl - a.zahl, note: (a, b) => b.stern - a.stern }[by];
  const all = mem.filter(w => (!filter || w.art === filter) && q.split(/\s+/).every(t => norm([w.name, w.sorte, w.winzer, w.jahr, w.ort, w.notiz].join(' ')).includes(t))).sort(cmp);
  const da = all.filter(w => w.zahl), leer = all.filter(w => !w.zahl);
  const n = da.reduce((a, w) => a + w.zahl, 0);
  let h = mem.some(w => w.bsp) ? `<p class="mut">Du siehst Beispiele. <button data-undemo style="color:var(--act);font-weight:600;min-height:44px">Beispiele entfernen</button></p>` : '';
  h += `<p class="mut">${n} ${n === 1 ? 'Flasche' : 'Flaschen'}, ${da.length} ${da.length === 1 ? 'Wein' : 'verschiedene'}${filter ? ' · Filter: ' + artOf[filter][1] : ''}</p>`;
  let last = '';
  for (const w of da) { if (by === 'art' && w.art !== last) h += `<h2>${{ weiss: 'Weißwein', rot: 'Rotwein', saft: 'Traubensaft' }[w.art] || artOf[w.art][1]}</h2>`; last = w.art; h += rowHtml(w); }
  if (!all.length) h += '<p class="empty mut">Nichts gefunden. Ändere die Suche oder tippe oben erneut auf die Flasche.</p>';
  if (leer.length) h += `<h2>Ausgetrunken</h2>${leer.map(rowHtml).join('')}`;
  $('list').innerHTML = h;
}
function findDishes(q) {
  const ts = norm(q).split(/[^a-z0-9]+/).filter(t => t.length > 2 && !['mit', 'und', 'oder', 'vom', 'von', 'aus', 'the', 'dem', 'den'].includes(t));
  return GERICHTE.map(d => {
    const ks = (norm(d[1]) + ' ' + d[6]).split(/[^a-z0-9]+/).filter(k => k.length > 2);
    let s = 0;
    for (const t of ts) s += Math.max(0, ...ks.map(k => k === t ? 10 : k.startsWith(t) ? 6 : t.length > 3 && k.includes(t) ? 4 : k.length > 3 && t.includes(k) ? 5 + k.length / 10 : 0));
    return [d, s];
  }).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function drawFood() {
  if (dish) {
    const d = dishOf[dish];
    const mine = mem.filter(w => w.zahl).map(w => [w, fit(d, w.art, grape(w.art, w.sorte || w.name), w.suesse)]).sort((a, b) => b[1] - a[1] || (a[0].bis || 9999) - (b[0].bis || 9999) || b[0].stern - a[0].stern);
    const ok = mine.filter(x => x[1] >= 1.7), have = new Set(mem.filter(w => w.zahl).map(w => grape(w.art, w.sorte || w.name)?.[0]));
    const sw = d[4] === 's' || d[4] === 'b' ? 'suess' : d[4] === 'h' ? 'feinherb' : 'trocken';
    const buy = SORTEN.filter(g => !have.has(g[0])).map(g => [g, fit(d, g[1], g, sw)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    $('food').innerHTML = `<button data-back style="color:var(--act);font-weight:600;min-height:44px">‹ Alle Gerichte</button><h2 style="margin-top:4px;font-size:26px">${esc(d[1])}</h2><p>${esc(d[5])}</p>
<h2>Aus deinem Keller</h2>${ok.length ? ok.map(([w, s], i) => `<div class="row"><b class="rank">${i + 1}</b><button class="go" data-open="${esc(w.id)}"><i class="dot" style="background:${artOf[w.art][2]}"></i><span style="flex:1"><strong>${esc(title(w))}</strong><span class="mut">${word(s)} · ${w.zahl} ${w.zahl === 1 ? 'Flasche' : 'Flaschen'}${w.ort ? ' · ' + esc(w.ort) : ''}</span>${dueTag(w)}${meter(s)}</span></button></div>`).join('') : `<p class="mut">${mem.some(w => w.zahl) ? 'Von deinen Weinen passt keiner richtig.' : 'Dein Keller ist noch leer.'}</p>`}
<h2>Würde auch passen</h2><p class="mut">Hast du gerade nicht da${sw === 'suess' ? '. Hier am besten eine süße Variante' : sw === 'feinherb' ? '. Hier gern halbtrocken' : ''}.</p>${buy.map(([g, s]) => `<button class="fit" data-g="${esc(g[0])}"><span>${esc(g[0])}</span>${meter(s)}</button>`).join('')}`;
    return;
  }
  const q = $('eq').value.trim(), chip = d => `<button data-d="${d[0]}"${d[0] === 'solo' ? ' class="hot"' : ''}>${esc(d[1])}</button>`;
  if (norm(q).length > 2) {
    const r = findDishes(q);
    if (r.length) { $('food').innerHTML = `<h2>Meinst du das?</h2><div class="chips">${r.slice(0, 8).map(chip).join('')}</div>`; return; }
  }
  const groups = [...new Set(GERICHTE.map(d => d[2]))];
  $('food').innerHTML = (norm(q).length > 2 ? `<p>„${esc(q)}“ kenne ich nicht. Wähle, was am ehesten passt:</p>` : '') + groups.map(g => `<h2>${g}</h2><div class="chips">${GERICHTE.filter(d => d[2] === g).map(chip).join('')}</div>`).join('');
}
function drawLex() {
  const q = norm($('sq').value);
  const alias = Object.keys(ALIAS).filter(a => q.length > 2 && norm(a).includes(q)).map(a => ALIAS[a]);
  const l = SORTEN.filter(s => (!filter || s[1] === filter) && (norm(s[0]).includes(q) || alias.includes(s[0])));
  $('lex').innerHTML = ARTEN.map(([id, n, c]) => { const x = l.filter(s => s[1] === id); return x.length ? `<h2>${n}</h2>` + x.map(s => `<div class="row"><button class="go" data-g="${esc(s[0])}"><i class="dot" style="background:${c}"></i><span><strong>${esc(s[0])}</strong><span class="mut">${esc(s[4])}</span></span></button></div>`).join('') : ''; }).join('') || '<p class="empty mut">Diese Sorte ist nicht im Verzeichnis. Du kannst sie trotzdem aufnehmen.</p>';
}
function draw() {
  drawRack();
  for (const v of ['keller', 'essen', 'sorten']) $('v-' + v).hidden = v !== view;
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('title').textContent = { keller: 'Mein Weinkeller', essen: 'Passt zum Essen', sorten: 'Rebsorten' }[view];
  $('rack').hidden = view === 'essen'; $('menu').hidden = view !== 'keller'; $('add').hidden = view !== 'keller' || !mem.length;
  document.querySelector('header').style.paddingBottom = view === 'essen' ? '18px' : '';
  ({ keller: drawList, essen: drawFood, sorten: drawLex })[view]();
}
let tt;
function toast(msg, undo) {
  const t = $('toast'); clearTimeout(tt); t.textContent = '';
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Rückgängig'; b.onclick = () => { t.hidden = true; undo(); }; t.append(b); }
  t.hidden = false; tt = setTimeout(() => t.hidden = true, 6000);
}
const dlg = $('dlg');
function sheet(name, body) {
  $('db').innerHTML = `<div class="dh"><h2 id="dt">${esc(name)}</h2><button type="button" data-close>Schließen</button></div>${body}`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function pairs(art, g, su) {
  const solo = fit(dishOf.solo, art, g, su), b = best(art, g, su), bad = b.filter(x => x[1] < 1).slice(-3).map(x => x[0][1]);
  return `<h3>Einfach so trinken</h3><div class="fit"><span>${solo >= 4.7 ? 'Ideal auch ohne Essen' : solo >= 3.7 ? 'Sehr gut auch ohne Essen' : solo >= 2.7 ? 'Geht gut auch solo' : 'Besser mit Essen'}</span>${meter(solo)}</div>
<h3>Passt am besten zu</h3>${b.slice(0, 7).map(([d, s]) => `<button class="fit" data-d="${d[0]}"><span>${esc(d[1])}</span>${meter(s)}<small>${esc(d[5])}</small></button>`).join('')}
${bad.length ? `<p class="mut">Weniger geeignet: ${bad.map(esc).join('; ')}.</p>` : ''}<p class="mut">Serviertemperatur etwa ${TEMP[styleOf(art, g)]}.</p>`;
}
function openWine(id) {
  const w = mem.find(x => x.id === id); if (!w) return;
  const g = grape(w.art, w.sorte || w.name);
  const facts = [[w.zahl + (w.zahl === 1 ? ' Flasche' : ' Flaschen')], [artOf[w.art][1]], [w.art !== 'saft' && SUESSE[w.suesse]], [w.ort && 'Lagerort: ' + w.ort], [w.bis && 'Trinken bis ' + w.bis], [w.stern && 'Deine Note: ' + w.stern + ' von 5']].map(x => x[0]).filter(Boolean);
  sheet(title(w), `<p>${esc(sub(w))}</p><p class="mut">${facts.map(esc).join(' · ')}</p>${w.notiz ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(w.notiz)}</p>` : ''}${g ? `<p>${esc(g[4])}</p>` : '<p class="mut">Diese Sorte ist nicht im Verzeichnis. Die Empfehlung richtet sich nach der Weinart.</p>'}${pairs(w.art, g, w.suesse)}<div class="btns"><button class="pri" data-edit="${esc(w.id)}">Bearbeiten</button><button class="sec" data-del="${esc(w.id)}">Löschen</button></div>`);
}
function openGrape(n) {
  const g = SORTEN.find(s => s[0] === n); if (!g) return;
  const own = mem.filter(w => w.zahl && grape(w.art, w.sorte || w.name) === g);
  sheet(n, `<p>${esc(g[4])}</p>${own.length ? `<p class="mut">Im Keller: ${own.map(w => esc(title(w)) + ' (' + w.zahl + ')').join(', ')}</p>` : ''}${pairs(g[1], g, 'trocken')}<div class="btns"><button class="pri" data-newg="${esc(n)}">Diese Sorte aufnehmen</button></div>`);
}
function openForm(w, isNew) {
  const f = (id, l, v, x = '') => `<label>${l}<input id="f-${id}" value="${esc(v)}" autocomplete="off" ${x}></label>`;
  sheet(isNew ? 'Wein aufnehmen' : 'Wein bearbeiten', `<form id="form" data-id="${esc(w.id)}" data-art="${w.art}" novalidate><div class="chips" id="f-art" role="group" aria-label="Art">${ARTEN.map(([id, n]) => `<button type="button" data-a="${id}" aria-pressed="${id === w.art}">${id === 'saft' ? 'Traubensaft' : n}</button>`).join('')}</div>
${f('sorte', 'Rebsorte', w.sorte, 'list="dl" placeholder="z. B. Riesling"')}<datalist id="dl"></datalist>
${f('name', 'Name auf dem Etikett (optional)', w.name)}${f('winzer', 'Winzer oder Weingut', w.winzer)}
<div class="two">${f('zahl', 'Anzahl Flaschen', w.zahl, 'inputmode="numeric"')}${f('jahr', 'Jahrgang', w.jahr, 'inputmode="numeric" maxlength="4"')}</div>
<label id="su">Geschmack<select id="f-suesse">${Object.entries(SUESSE).map(([k, v]) => `<option value="${k}"${k === w.suesse ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<div class="two">${f('ort', 'Lagerort', w.ort, 'placeholder="z. B. Regal 2"')}${f('bis', 'Trinken bis (Jahr)', w.bis, 'inputmode="numeric" maxlength="4"')}</div>
<label>Deine Bewertung<select id="f-stern"><option value="0">Noch keine</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${n === w.stern ? ' selected' : ''}>${n} von 5</option>`).join('')}</select></label>
<label>Notiz<textarea id="f-notiz" rows="3">${esc(w.notiz)}</textarea></label><p id="err" role="alert" style="color:var(--act);font-weight:600"></p>
<div class="btns"><button class="pri">Speichern</button></div></form>`);
  setArt(w.art);
}
function setArt(a) {
  $('form').dataset.art = a; document.querySelectorAll('#f-art button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a));
  $('su').hidden = a === 'saft'; $('dl').innerHTML = SORTEN.filter(s => s[1] === a).map(s => `<option value="${esc(s[0])}">`).join('');
}
const blank = x => ({ id: newId(), art: filter || 'weiss', name: '', sorte: '', winzer: '', jahr: '', suesse: 'trocken', zahl: 1, ort: '', bis: '', stern: 0, notiz: '', ...x });
function openBackup() {
  const framed = self !== top;
  sheet('Sicherung', `<p>Deine Liste liegt nur auf diesem Gerät. Mach ab und zu eine Sicherung, zum Beispiel in die Dateien-App oder in eine Notiz.</p><div class="btns">${framed ? '' : '<button class="pri" data-file>Als Datei sichern</button>'}<button class="sec" data-copy>Als Text kopieren</button></div>
<h3>Sicherung einlesen</h3><p class="mut">Weine aus der Sicherung kommen dazu. Schon vorhandene werden auf den Stand der Sicherung gebracht.</p><label>Datei wählen<input id="imp-f" type="file" accept=".json,application/json,text/plain"></label><label>Oder Text einfügen<textarea id="imp" rows="3"></textarea></label><p id="err" role="alert" style="color:var(--act);font-weight:600"></p><div class="btns"><button class="sec" data-imp>Einlesen</button></div>`);
}
const dump = () => JSON.stringify({ app: 'weinkeller', v: 1, weine: mem });
async function exportFile() {
  const d = new Date(), name = `weinkeller-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const file = new File([dump()], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
function importText(t) {
  let l; try { const j = JSON.parse(t); l = (Array.isArray(j) ? j : j.weine).map(clean).filter(Boolean); } catch { $('err').textContent = 'Das ist keine gültige Sicherung.'; return; }
  if (!l.length) { $('err').textContent = 'In der Sicherung sind keine Weine.'; return; }
  const old = mem, m = new Map(mem.map(w => [w.id, w])); l.forEach(w => m.set(w.id, w)); mem = [...m.values()];
  dlg.close(); save(); if (saveOk) toast(`${l.length} ${l.length === 1 ? 'Wein' : 'Weine'} eingelesen`, () => { mem = old; save(); });
}
function step(id, n) {
  const w = mem.find(x => x.id === id); if (!w) return;
  const z = Math.max(0, Math.min(9999, w.zahl + n)); if (z === w.zahl) return;
  w.zahl = z; save();
  if (!z && saveOk) toast('Letzte Flasche getrunken', () => { w.zahl = 1; save(); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target === dlg) return dlg.close(); if (!b) return;
  const d = b.dataset, go = v => { view = v; draw(); scrollTo(0, 0); };
  if (d.v) { if (d.v === 'essen' && view === 'essen') dish = ''; go(d.v); }
  else if (d.f) { filter = filter === d.f ? '' : d.f; draw(); }
  else if (d.inc) step(d.inc, 1); else if (d.dec) step(d.dec, -1);
  else if (d.open) openWine(d.open); else if (d.g) openGrape(d.g);
  else if (d.d) { dish = d.d; if (dlg.open) dlg.close(); go('essen'); }
  else if ('back' in d) { dish = ''; $('eq').value = ''; go('essen'); }
  else if ('close' in d) dlg.close();
  else if (b.id === 'add' || 'new' in d) openForm(blank(), true);
  else if (d.newg) { const g = SORTEN.find(s => s[0] === d.newg); view = 'keller'; draw(); openForm(blank({ art: g[1], sorte: g[0] }), true); }
  else if (d.edit) openForm(mem.find(w => w.id === d.edit), false);
  else if (d.del) { const old = mem; mem = mem.filter(w => w.id !== d.del); dlg.close(); save(); if (saveOk) toast('Wein gelöscht', () => { mem = old; save(); }); }
  else if (d.a) setArt(d.a);
  else if (b.id === 'menu') openBackup();
  else if ('file' in d) exportFile();
  else if ('copy' in d) (navigator.clipboard?.writeText(dump()) ?? Promise.reject()).then(() => b.textContent = 'Kopiert').catch(() => { $('imp').value = dump(); $('imp').select(); $('err').textContent = 'Bitte den Text unten von Hand kopieren.'; });
  else if ('imp' in d) importText($('imp').value);
  else if ('demo' in d) { mem = [['weiss', 'Riesling', 'trocken', 4, 2024, year + 2, 'Regal 1'], ['weiss', 'Grauburgunder', 'trocken', 2, 2025, '', 'Regal 1'], ['weiss', 'Gewürztraminer', 'suess', 1, 2022, year, 'Regal 1'], ['rot', 'Spätburgunder', 'trocken', 3, 2021, year + 4, 'Regal 2'], ['rot', 'Lemberger', 'trocken', 5, 2022, '', 'Regal 2'], ['rose', 'Trollinger Rosé', 'feinherb', 2, 2025, '', 'Kühlschrank'], ['secco', 'Weißer Secco', 'trocken', 3, '', '', 'Kühlschrank'], ['sekt', 'Riesling-Sekt', 'trocken', 2, 2023, '', 'Regal 3'], ['saft', 'Roter Traubensaft', 'trocken', 6, 2026, year + 1, 'Vorrat']].map(([art, sorte, suesse, zahl, jahr, bis, ort]) => clean({ art, sorte, suesse, zahl, jahr, bis, ort, bsp: true })); save(); }
  else if ('undemo' in d) { mem = mem.filter(w => !w.bsp); save(); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id !== 'form') return;
  const v = id => $('f-' + id).value, F = e.target;
  for (const [id, l] of [['jahr', 'Jahrgang'], ['bis', '„Trinken bis“']]) if (v(id).trim() && !/^(19|20|21)\d\d$/.test(v(id).trim())) { $('err').textContent = `${l} bitte als vierstelliges Jahr eingeben.`; return $('f-' + id).focus(); }
  if (!/^\d{1,4}$/.test(v('zahl').trim())) { $('err').textContent = 'Bitte eine Anzahl eingeben.'; return $('f-zahl').focus(); }
  const w = clean({ id: F.dataset.id, art: F.dataset.art, name: v('name'), sorte: v('sorte'), winzer: v('winzer'), jahr: v('jahr'), suesse: v('suesse'), zahl: v('zahl'), ort: v('ort'), bis: v('bis'), stern: v('stern'), notiz: v('notiz') });
  if (!w) { $('err').textContent = 'Bitte eine Rebsorte oder einen Namen eingeben.'; return $('f-sorte').focus(); }
  const i = mem.findIndex(x => x.id === w.id); if (i < 0) mem.push(w); else mem[i] = w;
  if (filter && filter !== w.art) filter = '';
  dlg.close(); save(); if (saveOk) toast('Gespeichert'); navigator.storage?.persist?.().catch(() => {});
});
document.addEventListener('change', e => { if (e.target.id === 'imp-f') e.target.files[0]?.text().then(importText); if (e.target.id === 'sort') { try { localStorage.setItem(KEY + '.sort', e.target.value); } catch {} drawList(); } });
$('q').oninput = drawList; $('sq').oninput = drawLex; $('eq').oninput = () => { dish = ''; drawFood(); };
$('eq').onkeydown = e => { if (e.key === 'Enter') { const r = findDishes($('eq').value); if (r[0]) { dish = r[0][0]; $('eq').blur(); drawFood(); } } };
try { const s = localStorage.getItem(KEY + '.sort'); if (s && [...$('sort').options].some(o => o.value === s)) $('sort').value = s; } catch {}
draw();
if (self === top && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
