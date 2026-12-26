'use strict';
const $ = s => document.querySelector(s);
const view = $('#view'), player = $('#player'), pMain = $('#pMain'), pFoot = $('#pFoot');
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  slow: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>',
  no: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

/* ---------- Progresso (só neste aparelho) ---------- */
const KEY = 'ingles-v1';
const S = Object.assign({ b: {}, days: {}, sims: {}, pit: {}, gr: {} }, load());
S.set = Object.assign({ mic: true, auto: true, text: false, fresh: 6, asr: false, asrNo: false, pt: true, lvl: 1 }, S.set);
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* sem armazenamento: funciona, mas não guarda */ } }
// Dia local, em número, para não falhar à volta da meia-noite nem com a hora de verão
const day = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/* ---------- Ajuda ----------
   lvl: 1 = lê e repete uma resposta pronta, 2 = tem o início das frases, 3 = responde sem apoio. pt: mostra a tradução. */
const LV = ['Muita', 'Alguma', 'Pouca'];
const showPt = () => { document.body.classList.toggle('nopt', !S.set.pt); document.querySelectorAll('.ptb').forEach(b => b.setAttribute('aria-pressed', S.set.pt)); };
const ptBtn = '<button class="ptb" aria-label="Mostrar a tradução">PT</button>';
const pt = t => t ? `<p class="pt">${t}</p>` : '';
addEventListener('click', e => { const b = e.target.closest && e.target.closest('.ptb'); if (b) { S.set.pt = !S.set.pt; save(); showPt(); const o = $('#s-pt'); if (o) o.checked = S.set.pt; } });
const LVD = ['Vês a tradução e uma resposta simples, pronta a ler em voz alta.', 'Vês o que dizer em português e o início de cada frase em inglês.', 'Respondes por tua conta e só depois vês um modelo.'];
const lvPick = () => `<fieldset class="lvp"><legend>Quanta ajuda queres?</legend><div>${LV.map((t, i) => `<label><input type="radio" name="lvl" value="${i + 1}" ${S.set.lvl === i + 1 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><p class="soft sm">${LVD[S.set.lvl - 1]}</p></fieldset>`;
const lvWire = () => view.querySelectorAll('[name=lvl]').forEach(e => e.onchange = () => { S.set.lvl = +e.value; save(); render(true); const n = view.querySelector('[name=lvl]:checked'); if (n) n.focus({ preventScroll: true }); });
// Início de uma frase: as primeiras palavras, e um espaço para o resto
const start = t => t.split(/(?<=[.?!])\s+/).map(f => { const w = f.split(' '), n = w.length < 4 ? 1 : w.length < 7 ? 2 : 3; return `${w.slice(0, n).join(' ').replace(/[,;]$/, '')} <span class="gap">&nbsp;</span>`; });
const pairs = l => `<div class="pairs">${l.map(x => `<div><p lang="en">${x[0]}</p>${pt(x[1])}</div>`).join('')}</div>`;
const joined = l => l.map(x => x[0]).join(' ');

const GAP = [0, 1, 3, 7, 14, 30];
function rate(id, r) {
  if (!S.b[id] && id[0] !== 'g') { const d = day(); S.fresh = S.fresh && S.fresh[0] === d ? [d, S.fresh[1] + 1] : [d, 1]; } // itens novos já vistos hoje
  const o = S.b[id] || [0, 0];
  // Antes do prazo, repetir com sucesso não faz avançar: só conta quando já passou tempo
  const early = S.b[id] && o[1] > day();
  const box = r === 0 ? 0 : r === 1 ? Math.max(1, o[0] - 1) : early ? o[0] : Math.min(5, o[0] + 1);
  S.b[id] = r === 2 && early ? o : [box, day() + GAP[box]];
  mark();
}
function mark() { S.days[day()] = (S.days[day()] || 0) + 1; save(); }
const lv = id => S.b[id] ? S.b[id][0] : -1;
const dots = id => `<span class="lv" role="img" aria-label="Nível ${Math.max(0, lv(id))} de 5">${[1, 2, 3, 4, 5].map(i => `<i class="${lv(id) >= i ? 'on' : ''}"></i>`).join('')}</span>`;

/* ---------- Itens de treino ---------- */
const IT = {};
C.moments.forEach(m => m.p.forEach((x, i) => { const id = `f-${m.id}-${i}`; IT[id] = { id, k: 'f', g: m.t, cue: x[0], en: x[1], pt: x[2], easy: x.easy, au: id }; }));
C.vocab.forEach(m => m.w.forEach((x, i) => {
  const id = `w-${m.id}-${i}`;
  IT[id] = { id, k: 'w', g: m.t, w: x[0], pt: x[1], ex: x[2], note: x[3], xpt: x[4], en: x[2].replace(/[{}]/g, ''), au: `e-${m.id}-${i}` };
}));
C.grammar.forEach(g => g.s.forEach((x, i) => { const id = `g-${g.id}-${i}`; IT[id] = { id, k: 'g', g: g.t, cue: x[0], en: x[1], au: id }; }));
const shuffle = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Áudio ----------
   Os sons vêm juntos em poucos ficheiros MP3 e AU diz onde começa cada um.
   Usa-se sempre o mesmo elemento <audio>, porque o Safari só deixa tocar sem toque um elemento já usado num toque. */
const au = new Audio(); au.preload = 'auto';
const packs = {}; let playNo = 0, url = '', unlocked = false, settle = null;
const ACACHE = 'ingles-audio';
async function pack(n) {
  if (packs[n]) return packs[n];
  const u = 'audio/' + AU.files[n];
  let r = null, c = null;
  try { c = await caches.open(ACACHE); r = await c.match(u); } catch { /* sem cache: usa a rede */ }
  if (!r) { r = await fetch(u); if (!r.ok) throw Error('audio'); if (c) c.put(u, r.clone()).catch(() => {}); }
  let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 10);
  // O ficheiro pode trazer uma etiqueta ID3 no início (credenciais de conteúdo). Os inícios em AU contam a partir do som, depois dela.
  if (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) b = b.slice(10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9]) + (h[5] & 16 ? 10 : 0));
  // Se o tamanho não bater certo com o índice, as frases sairiam trocadas: mais vale dizer que falhou
  if (b.byteLength !== Math.max(...Object.values(AU.clips).filter(c => c[0] === n).map(c => c[1] + c[2]))) { if (c) c.delete(u).catch(() => {}); throw Error('audio'); }
  return packs[n] = b;
}
function session(t) { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { /* só existe no Safari */ } }
addEventListener('click', () => {
  if (unlocked) return; unlocked = true; session('playback');
  if (au.src) return;
  au.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  au.play().catch(() => {});
}, true);
function hush() { playNo++; if (settle) settle(false); settle = null; au.ontimeupdate = null; au.pause(); document.querySelectorAll('.on[data-au]').forEach(b => b.classList.remove('on')); }
// Devolve true se tocou até ao fim, false se foi interrompido
// Um pouco de silêncio no fim de cada som, para a última sílaba não se perder em auscultadores com atraso (Bluetooth)
const TAIL = .4, SIL = (() => {
  // Uma trama MP3 de silêncio (24 kHz, mono, 40 kbit/s, 24 ms), igual às dos clipes
  const f = new Uint8Array(120).fill(0x55); f.set([0xff, 0xf3, 0x54, 0xc4, 0x94, 0, 0, 3, 0x48, 0, 0, 0, 0]); 
  const n = Math.ceil(TAIL / .024), o = new Uint8Array(120 * n); for (let i = 0; i < n; i++) o.set(f, i * 120); return o;
})();
const wavs = new WeakMap();
// A gravação passa a WAV com silêncio no fim. Se o browser não a conseguir ler, toca-se tal como está.
async function mineWav(b) {
  if (wavs.has(b)) return wavs.get(b);
  let out = b;
  try {
    const a = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await b.arrayBuffer()), x = a.getChannelData(0), n = x.length + Math.round(24000 * TAIL), v = new DataView(new ArrayBuffer(44 + n * 2));
    const tx = (p, t) => [...t].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
    tx(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tx(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
    out = new Blob([v], { type: 'audio/wav' });
  } catch { /* fica a gravação original */ }
  wavs.set(b, out); return out;
}
async function playMine(b) { hush(); const no = playNo, w = await mineWav(b); return no === playNo ? playBlob(w) : false; }
async function playBlob(blob, speed = 1) {
  hush(); const no = playNo;
  if (url) URL.revokeObjectURL(url);
  au.src = url = URL.createObjectURL(blob); au.playbackRate = speed; au.preservesPitch = true;
  const end = new Promise(res => { settle = res; au.onended = () => res(true); au.onpause = () => { if (au.paused && !au.ended) res(false); }; au.onerror = () => res(false); });
  // O botão deixa de estar aceso quando a fala acaba, sem esperar pelo silêncio
  au.ontimeupdate = () => { if (au.duration - au.currentTime < TAIL) document.querySelectorAll('.on[data-au], .ph.on').forEach(b => b.classList.remove('on')); };
  await au.play(); au.playbackRate = speed;
  return await end && no === playNo;
}
async function playId(id, speed) {
  hush(); const no = playNo, [n, s, l] = AU.clips[id];
  const buf = await pack(n);
  if (no !== playNo) return false;
  return playBlob(new Blob([buf.slice(s, s + l), SIL], { type: 'audio/mpeg' }), speed);
}
let pressNo = 0; // um toque novo no mesmo botão não é apagado pelo fim do anterior
async function press(btn, fn) {
  hush(); const no = ++pressNo; if (btn) btn.classList.add('on');
  try { return await playKeep(btn, fn); }
  catch (e) { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') toast('Não consegui carregar o áudio. Verifica a ligação à internet.'); return false; }
  finally { if (btn && no === pressNo) btn.classList.remove('on'); }
}
function playKeep(btn, fn) { const p = fn(); if (btn) btn.classList.add('on'); return p; }
function toast(t) {
  let e = $('#toast'); if (e) e.remove();
  e = document.createElement('div'); e.id = 'toast'; e.className = 'note'; e.setAttribute('role', 'status'); e.textContent = t;
  e.style.cssText = 'position:fixed;left:16px;right:16px;bottom:calc(120px + var(--b));z-index:9;max-width:520px;margin:auto;background:var(--ink);color:var(--bg)';
  document.body.append(e); setTimeout(() => e.remove(), 5000);
}

/* ---------- Gravação ----------
   O microfone pode falhar, sobretudo em apps instaladas no iPhone. Se falhar, o treino continua sem gravar. */
let rec = null, micBad = '';
const canRec = () => S.set.mic && !micBad && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
async function startRec() {
  hush(); session('play-and-record');
  const ask = navigator.mediaDevices.getUserMedia({ audio: true });
  let late = false;
  const st = await Promise.race([ask, new Promise((_, no) => setTimeout(() => { late = true; no(Error('tempo')); }, 20000))])
    .catch(e => { ask.then(s => late && s.getTracks().forEach(t => t.stop()), () => {}); session('playback'); throw e; });
  try {
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(st, type ? { mimeType: type } : {}), ch = [];
    mr.ondataavailable = e => e.data.size && ch.push(e.data);
    const r = { st, mr, ch, t0: Date.now() };
    mr.start(); return rec = r;
  } catch (e) { st.getTracks().forEach(t => t.stop()); session('playback'); throw e; }
}
async function stopRec() {
  const r = rec; rec = null; if (!r) return null;
  await new Promise(res => setTimeout(res, 300)); // o microfone também tem atraso: não corta a última sílaba
  if (r.mr.state !== 'inactive') await new Promise(res => { r.mr.onstop = res; setTimeout(res, 2000); try { r.mr.stop(); } catch { res(); } });
  r.st.getTracks().forEach(t => t.stop()); session('playback');
  const b = new Blob(r.ch, { type: r.mr.mimeType || 'audio/mp4' });
  return b.size > 800 ? b : null;
}
const mmss = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

// Zona do microfone: grava (ou só conta o tempo) e chama done(gravação ou null)
function micZone(done, o = {}) {
  let on = false, busy = false, tick = 0, t0 = 0; const alive = P;
  const ui = (cls, ic, b, s, lab) => {
    pFoot.innerHTML = `${micBad && S.set.mic ? '<p class="warn">O microfone não respondeu. Continua em voz alta, sem gravar.</p>' : ''}<div class="mic ${cls}"><button id="mic" aria-label="${lab}">${ic}</button><div><b class="time" id="mTx">${b}</b><span class="soft">${s}</span></div>${on || o.noSkip ? '' : `<button class="lnk" id="skip">${o.skip || 'Mostrar'}</button>`}</div>`;
    $('#mic').onclick = go; if ($('#skip')) $('#skip').onclick = () => { if (!busy) { hush(); done(null); } };
  };
  const idle = () => ui('', I.mic, o.label || 'Responde em voz alta', canRec() ? 'Toca para gravar' : 'Toca quando começares a falar', 'Começar a falar');
  const live = () => {
    on = true; t0 = Date.now(); ui('rec', I.stop, '0:00', 'Toca quando acabares', 'Parar');
    const f = () => { const s = (Date.now() - t0) / 1000 | 0; if ($('#mTx')) $('#mTx').textContent = mmss(s); if (o.tick) o.tick(s); if (s >= 300) go(); };
    f(); tick = setInterval(f, 250); cleanup = () => clearInterval(tick);
  };
  const go = async () => {
    if (busy) return; busy = true;
    if (!on) {
      hush();
      if (canRec()) {
        $('#mTx').textContent = 'A ligar o microfone…';
        try { await startRec(); } catch (e) {
          if (alive !== P) return;
          micBad = e.name || 'erro';
          if (e.name === 'NotAllowedError') toast('Sem acesso ao microfone. Podes permiti-lo nas definições do Safari. Entretanto, continua em voz alta.');
        }
        if (alive !== P) { stopRec(); return; }
      }
      live(); busy = false;
    } else {
      clearInterval(tick); const b = await stopRec(); if (alive !== P) return;
      done(b, (Date.now() - t0) / 1000 | 0);
    }
  };
  idle();
}

/* ---------- O que a app percebeu ----------
   Transcreve a gravação neste aparelho (ouvido/ouvido.js). É uma pista, não uma nota: o modelo também se engana
   e às vezes adivinha palavras pelo contexto. */
const ASR_MB = 59, BUSY = 'ingles-ouvido';
const asrCan = !!(window.Worker && window.WebAssembly && window.OfflineAudioContext);
let wk = null, wkNo = 0, wkP = null, onLoad = null; const wait = {};
const flag = v => { try { v ? localStorage.setItem(BUSY, v) : localStorage.removeItem(BUSY); } catch { /* sem armazenamento */ } };
let asrFell = false;
try { if (localStorage.getItem(BUSY)) { asrFell = true; S.set.asr = false; flag(''); save(); } } catch { /* sem armazenamento */ }
addEventListener('pagehide', () => flag('')); // sair a meio não é uma falha; se a app cair, este aviso não chega a correr
function ask(t, x) {
  if (!wk) {
    wk = new Worker('ouvido/ouvido.js', { type: 'module' });
    wk.onmessage = ({ data: d }) => { if (d.t === 'load') { if (onLoad) onLoad(d.p); return; } const w = wait[d.id]; delete wait[d.id]; if (w) d.t === 'ok' ? w[0](d) : w[1](Error(d.m)); };
    wk.onerror = () => { for (const k in wait) { wait[k][1](Error('worker')); delete wait[k]; } asrStop(); };
  }
  return new Promise((ok, no) => { const id = ++wkNo; wait[id] = [ok, no]; wk.postMessage({ t, id, x }, x ? [x.buffer] : []); });
}
function asrStop() { if (wk) wk.terminate(); wk = wkP = null; for (const k in wait) { wait[k][1](Error('parado')); delete wait[k]; } flag(''); }
const asrLoad = () => wkP || (wkP = (flag('1'), ask('load')).finally(() => flag('')).catch(e => { wkP = null; throw e; }));
async function hearBlob(b) {
  await asrLoad();
  const a = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await b.arrayBuffer());
  const x = a.getChannelData(0).slice(); flag('1');
  try { return (await ask('hear', x)).w; } finally { flag(''); }
}
// Comparação com a frase certa: ignora pontuação, maiúsculas e formas diferentes de escrever o mesmo som
const N1 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), N10 = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const num = n => n < 20 ? N1[n] : n < 100 ? N10[n / 10 | 0] + (n % 10 ? ' ' + N1[n % 10] : '') : String(n);
const ORD = { '1st': 'first', '2nd': 'second', '3rd': 'third' };
const SAME = {}; [['to', 'too', 'two'], ['for', 'four'], ['by', 'buy', 'bye'], ['their', 'there', 'theyre'], ['your', 'youre'], ['were', 'weare'], ['its', 'itis'], ['right', 'write'], ['one', 'won'], ['ok', 'okay'], ['here', 'hear'], ['know', 'no'], ['site', 'sight'], ['root', 'route'], ['stock', 'stocks'], ['cancelled', 'canceled'], ['centre', 'center'], ['programme', 'program']].forEach(g => { if (g[0] !== 'stock') g.forEach(w => { SAME[w] = g[0]; }); });
const plain = w => { w = w.replace(/isation/g, 'ization').replace(/([^aeiou]|al|ar)ise(d|s|r)?$/, '$1ize$2').replace(/ising$/, 'izing'); return SAME[w] || w; };
function toks(t) {
  return t.toLowerCase().replace(/[’‘]/g, "'").replace(/€\s?([\d.,]+)( million)?/g, '$1$2 euros').replace(/%/g, ' per cent ').replace(/\bpercent\b/g, 'per cent')
    .replace(/(\d)\.(\d)/g, '$1 point $2').replace(/\b(1st|2nd|3rd)\b/g, m => ORD[m]).replace(/\b(\d+)th\b/g, (m, n) => num(+n).replace(/y$/, 'ie').replace(/ve$/, 'f').replace(/t$/, '').replace(/nine$/, 'nin') + 'th').replace(/\b\d{1,2}\b/g, n => num(+n))
    .replace(/\balright\b/g, 'all right').replace(/\bcannot\b/g, "can't").replace(/\bcan not\b/g, "can't").replace(/[-–—/]/g, ' ').replace(/'/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
}
// Devolve as palavras da frase certa com true (percebida) ou false
function match(want, got) {
  const ws = want.split(/\s+/).filter(Boolean), A = [], G = toks(got).map(plain);
  ws.forEach((w, i) => toks(w).forEach(t => A.push([plain(t), i])));
  const n = A.length, m = G.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i][0] === G[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = Array(n).fill(false); let i = 0, j = 0, i0 = 0, j0 = 0;
  // Entre duas palavras iguais, «road map» e «roadmap» contam como o mesmo
  const gap = (i1, j1) => { const a = A.slice(i0, i1).map(x => x[0]).join(''), g = G.slice(j0, j1).join(''); if (a && plain(a) === plain(g)) for (let k = i0; k < i1; k++) ok[k] = true; };
  while (i < n && j < m) { if (A[i][0] === G[j]) { gap(i, j); ok[i] = true; i0 = ++i; j0 = ++j; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  gap(n, m);
  const W = ws.map(w => [w, true]); A.forEach((a, k) => { if (!ok[k]) W[a[1]][1] = false; });
  return { W, share: n ? ok.filter(Boolean).length / n : 0 };
}
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Acrescenta a caixa ao ecrã. want = frase certa, ou null nas respostas livres; keys = expressões sugeridas
function heardBox(b, want, keys, after) {
  if (!b || !asrCan) return;
  const box = document.createElement('section'), me = P, step0 = P.i; box.className = 'heard'; box.setAttribute('aria-live', 'polite');
  (after || pMain.querySelector('.play')).after(box);
  const live = () => P === me && P.i === step0 && box.isConnected;
  if (!S.set.asr) {
    if (asrFell) { box.innerHTML = '<p class="soft">A transcrição foi desligada, porque a app fechou enquanto a usava. Podes voltar a ligá-la nas opções.</p>'; return; }
    if (S.set.asrNo) { box.remove(); return; }
    box.innerHTML = `<h3>Queres ver se te percebem?</h3><p class="soft">A app escreve o que percebeu da tua gravação, sem a enviar para lado nenhum. Precisa de descarregar ${ASR_MB} MB, uma só vez.</p><div class="two"><button class="btn alt" id="hNo">Agora não</button><button class="btn alt" id="hYes">Descarregar</button></div>`;
    box.querySelector('#hNo').onclick = () => { S.set.asrNo = true; save(); box.remove(); };
    box.querySelector('#hYes').onclick = () => { S.set.asr = true; save(); run(); };
    return;
  }
  run();
  async function run() {
    box.innerHTML = '<h3>O que a app percebeu</h3><p class="soft" id="hSt">A ouvir a tua gravação…</p>';
    onLoad = p => { const e = box.querySelector('#hSt'); if (e && p < 1) e.textContent = `A preparar, ${Math.round(p * 100)} %…`; else if (e) e.textContent = 'A ouvir a tua gravação…'; };
    let w; try { w = await hearBlob(b); } catch (e) {
      if (live()) { box.innerHTML = `<h3>O que a app percebeu</h3><p class="soft">${e.message === 'rede' || e.message === 'Failed to fetch' || e.message === 'Load failed' ? 'Não consegui descarregar o que falta. Verifica a ligação à internet.' : 'Não consegui transcrever esta gravação.'}</p><button class="lnk">Tentar outra vez</button>`; box.querySelector('button').onclick = run; } return;
    }
    if (!live()) return;
    const said = w.map(x => x[0]).join(' ');
    if (!said) { box.innerHTML = '<h3>O que a app percebeu</h3><p>Não ouvi nenhuma palavra. Fala mais perto do microfone.</p>'; return; }
    let v = '', t = `<p lang="en" class="said">${w.map(([x, q]) => q < .4 ? `<span class="q">${esc(x)}</span>` : esc(x)).join(' ')}</p>`;
    if (want) {
      const { W, share } = match(want, said), miss = W.filter(x => !x[1]).length;
      if (!miss) v = '<p class="v ok">Percebeu todas as palavras.</p>';
      else if (share < .5) v = '<p class="v">Percebeu outra coisa. Se disseste a frase por outras palavras, vê se o texto bate certo com o que disseste.</p>';
      else { v = `<p class="v">${miss === 1 ? 'Não percebeu uma palavra' : `Não percebeu ${miss} palavras`} da frase:</p>`; t = `<p lang="en" class="said">${W.map(([x, ok]) => ok ? esc(x) : `<span class="x">${esc(x)}</span>`).join(' ')}</p><p class="soft">Percebeu: <span lang="en">${esc(said)}</span></p>`; }
      if (!miss) t = '';
    } else {
      if (keys) { const g = ' ' + toks(said).map(plain).join(' ') + ' ', u = keys.filter(k => g.includes(' ' + toks(k).map(plain).join(' ') + ' ')); if (u.length) v = `<div class="chips" lang="en">${u.map(k => `<span class="hit">${I.ok}${k}</span>`).join('')}</div>`; }
      if (w.some(x => x[1] < .4)) t += '<p class="soft sm">A tracejado, as palavras de que teve menos certeza.</p>';
    }
    box.innerHTML = `<h3>O que a app percebeu</h3>${want ? v + t : t + v}<p class="soft sm">É uma pista, não uma nota: a app também se engana.</p>`;
  }
}

/* ---------- Sessão de treino ---------- */
let P = null, cleanup = null, lastFocus = null;
function open(items, end) {
  if (micBad !== 'NotAllowedError') micBad = ''; // uma falha passageira não desliga a gravação para sempre
  lastFocus = document.activeElement; P = { q: items, i: 0, n: items.length, ok: 0, end };
  player.hidden = false; $('#app').inert = true; step(); lock();
  if (S.set.asr && canRec()) asrLoad().catch(() => {}); // fica pronto enquanto a pessoa pensa
}
function close() {
  if (cleanup) cleanup(); cleanup = null; P = null; stopRec(); hush();
  player.hidden = true; $('#app').inert = false; pMain.innerHTML = pFoot.innerHTML = ''; if (wl) { wl.release().catch(() => {}); wl = null; }
  render(true); if (lastFocus && lastFocus.isConnected) lastFocus.focus();
}
let wl = null;
async function lock() { try { wl = await navigator.wakeLock.request('screen'); if (!P) { wl.release(); wl = null; } } catch { /* opcional */ } }
$('#pClose').onclick = close;
function step() {
  if (cleanup) cleanup(); cleanup = null; hush();
  $('#pBar i').style.width = P.i / P.q.length * 100 + '%';
  $('#pNum').textContent = P.i < P.q.length && P.q.length > 1 ? `${P.i + 1} de ${P.q.length}` : '';
  pMain.scrollTop = 0;
  if (P.i >= P.q.length) return P.end();
  const it = P.q[P.i]; ({ say: doSay, rep: doRep, ask: doAsk, turn: doTurn, talk: doTalk })[it.m](it);
}
function next() { P.i++; step(); }
function finish(big, tx, extra = '') {
  pMain.innerHTML = `<h1>${big}</h1><p class="sub">${tx}</p>${extra}`;
  pFoot.innerHTML = '<button class="btn" id="fim" style="width:100%">Concluir</button>'; $('#fim').onclick = close;
}
const auBtns = (id, mine, speedy = true) => `<div class="play"><button class="btn alt" data-au="m">${I.play}Modelo</button>${speedy ? `<button class="btn alt" data-au="s">${I.slow}Devagar</button>` : ''}${mine ? `<button class="btn alt" data-au="v">${I.me}A tua voz</button>` : ''}</div>`;
function wire(id, mine) {
  const on = (k, f) => { const b = pMain.querySelector(`[data-au=${k}]`); if (b) b.onclick = () => b.classList.contains('on') ? hush() : press(b, f); return b; };
  on('s', () => playId(id, .78)); on('v', () => playMine(mine));
  return on('m', () => playId(id));
}
const mark1 = x => x.ex.replace(/\{(.+?)\}/, '<u>$1</u>');

// Dizer de memória
function doSay(it) {
  const w = it.k === 'w', L = S.set.lvl;
  pMain.innerHTML = w
    ? `<div><p class="lab">Diz a frase completa</p><p class="big" lang="en">${it.ex.replace(/\{.+?\}/, '<span class="gap">&nbsp;</span>')}</p><p class="sub">O que falta: <b>${it.pt}</b></p>${pt(it.xpt)}</div>`
    : `<div><p class="lab">${it.k === 'g' ? 'Diz em inglês' : it.g}</p>${it.pt && L < 3 ? `<p class="soft">${it.cue}</p><p class="big" style="margin-top:10px">${it.pt}</p>` : `<p class="big">${it.cue}</p>${pt(it.pt)}`}${L === 1 ? `<div class="starts" lang="en"><p>${start(it.en).join('</p><p>')}</p></div>` : L === 2 ? '<button class="lnk" id="ini">Ver o início</button>' : ''}</div>`;
  if ($('#ini')) $('#ini').onclick = e => { e.currentTarget.outerHTML = `<div class="starts" lang="en"><p>${start(it.en).join('</p><p>')}</p></div>`; };
  micZone(b => {
    pMain.innerHTML = `<div><p class="soft">${w ? it.pt : it.cue}</p><p class="big" lang="en" style="margin-top:12px">${w ? mark1(it) : it.en}</p>${pt(w ? it.xpt : it.pt)}${it.note ? `<p class="sub">${it.note}</p>` : ''}${auBtns(it.au, b)}</div>`;
    const m = wire(it.au, b); heardBox(b, it.en);
    if (S.set.auto) press(m, () => playId(it.au));
    pFoot.innerHTML = `<div class="rate"><button class="btn alt">Não saiu<small>repete já</small></button><button class="btn alt">Com esforço<small>amanhã</small></button><button class="btn">Saiu bem<small>mais tarde</small></button></div>`;
    pFoot.querySelectorAll('.btn').forEach((e, r) => e.onclick = () => {
      if (it.id && !it.again) rate(it.id, r); else mark();
      if (r === 2 && !it.again) P.ok++;
      if (r === 0) { const at = Math.min(P.q.length, P.i + 4); if ((it.again || 0) < 2) P.q.splice(at, 0, { ...it, again: (it.again || 0) + 1 }); }
      next();
    });
  });
}
// Ouvir e repetir
function doRep(it) {
  const w = it.k === 'w'; let mine = null;
  const draw = () => {
    pMain.innerHTML = `<div><p class="lab">${it.first ? 'Novo: ouve e repete' : 'Ouve e repete'}</p><p class="big" lang="en">${w ? mark1(it) : it.en}</p>${pt(w ? it.xpt : it.pt)}<p class="sub">${w ? `<b lang="en">${it.w}</b>: ${it.pt}` : it.cue}</p>${it.note ? `<p class="sub">${it.note}</p>` : ''}${auBtns(it.au, mine)}</div>`;
    return wire(it.au, mine);
  };
  const m = draw(); if (S.set.auto) press(m, () => playId(it.au));
  const zone = () => micZone(b => {
    if (b) {
      mine = b; draw(); heardBox(b, it.en); const v = pMain.querySelector('[data-au=v]'), me = P, i = P.i;
      // Compara logo: primeiro a voz da pessoa, depois o modelo
      press(v, () => playMine(b)).then(ok => { if (ok && P === me && P.i === i) press(pMain.querySelector('[data-au=m]'), () => playId(it.au)); });
    }
    mark();
    pFoot.innerHTML = `<div class="two"><button class="btn alt" id="ag">Repetir</button><button class="btn" id="nx">Seguinte</button></div>`;
    $('#ag').onclick = zone; $('#nx').onclick = () => { P.ok++; next(); };
  }, { label: 'Repete em voz alta', noSkip: true });
  zone();
}
// Escolher (gramática)
function doAsk(it) {
  const [q, op, r, why, qpt] = it.c, full = q.includes('___');
  pMain.innerHTML = `<div><p class="lab">${it.g}</p><p class="big" ${full ? 'lang="en"' : ''}>${q.replace(/___/g, '<span class="gap">&nbsp;</span>')}</p><div class="opts" lang="en">${op.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><p class="sub" id="why"></p></div>`;
  pFoot.innerHTML = '<p class="soft">Escolhe a opção certa e lê a frase em voz alta.</p>';
  pMain.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, ok = i === r;
    pMain.querySelectorAll('.opts button').forEach((e, j) => { e.disabled = true; if (j === r) e.className = 'ok'; });
    if (!ok) b.className = 'no'; else P.ok++;
    const gs = pMain.querySelectorAll('.gap'), w = gs.length > 1 ? op[r].split(' / ') : [op[r]];
    gs.forEach((e, j) => { e.textContent = w[j]; e.style.minWidth = 0; });
    const g = S.gr[it.t] || (S.gr[it.t] = {}); g[it.n] = ok ? 1 : 0; mark();
    $('#why').innerHTML = `<b>${ok ? 'Certo.' : 'Ainda não.'}</b> ${why}${qpt ? `<span class="pt">${qpt}</span>` : ''}`;
    pFoot.innerHTML = '<button class="btn" id="nx" style="width:100%">Seguinte</button>'; $('#nx').onclick = next; $('#why').scrollIntoView({ block: 'nearest' });
  });
}
// Uma vez na conversa
function doTurn(it) {
  const { s, u, i } = it, q = `q-${s.id}-${i}`, a = `a-${s.id}-${i}`, sm = s.e ? a : `s-${s.id}-${i}`, L = it.lv || S.set.lvl, simple = joined(u.s), slow = L === 1 && !s.e ? .85 : 1;
  const seen = S.set.text || L < 3;
  it.lv = L; it.mine = null;
  const goals = `<h3>Na tua resposta</h3><ul class="goals">${u.g.map(g => `<li><span>${g}</span></li>`).join('')}</ul>`;
  pMain.innerHTML = `<div><div class="bub"><span class="soft">${s.who}</span><div id="qt" ${seen ? '' : 'hidden'}><p lang="en">${u.q}</p>${pt(u.qp)}</div><div class="play"><button class="btn alt" data-au="q">${I.play}Ouvir</button>${L < 3 ? `<button class="btn alt" data-au="d">${I.slow}Devagar</button>` : ''}${seen ? '' : '<button class="btn alt" id="see">Ver o texto</button>'}</div></div>
    ${L === 1 ? `<h3>A tua resposta</h3>${pairs(u.s)}<div class="play"><button class="btn alt" data-au="m">${I.play}Modelo</button><button class="btn alt" data-au="s">${I.slow}Devagar</button></div>`
    : L === 2 ? `<h3>Diz isto em inglês</h3><div class="pairs">${u.s.map(x => `<div><p>${x[1]}</p><p class="st" lang="en">${start(x[0]).join(' ')}</p></div>`).join('')}</div>`
    : `${goals}<button class="lnk" id="hint">Preciso de expressões</button><div class="chips" id="ch" lang="en" hidden>${u.k.map(k => `<span>${k}</span>`).join('')}</div>`}
    ${L > 1 ? '<button class="lnk" id="more">Mais ajuda</button>' : ''}</div>`;
  if (L === 1) wire(sm);
  const qb = pMain.querySelector('[data-au=q]'), qd = pMain.querySelector('[data-au=d]'); qb.onclick = () => qb.classList.contains('on') ? hush() : press(qb, () => playId(q, slow));
  if (qd) qd.onclick = () => qd.classList.contains('on') ? hush() : press(qd, () => playId(q, .72));
  if ($('#see')) $('#see').onclick = e => { $('#qt').hidden = false; e.currentTarget.remove(); };
  if ($('#hint')) $('#hint').onclick = e => { $('#ch').hidden = false; e.currentTarget.remove(); };
  if ($('#more')) $('#more').onclick = () => { hush(); it.lv = L - 1; it.quiet = true; doTurn(it); };
  if (!it.quiet) press(qb, () => playId(q, slow));
  it.quiet = false;
  micZone(b => {
    it.mine = b;
    const full = `<p class="big long" lang="en">${u.a}</p>${pt(u.ap)}`;
    pMain.innerHTML = `<div><p class="soft" lang="en">${u.q}</p>${L < 3 ? `<h3 style="margin:16px 0 0">${L === 1 ? 'A tua resposta' : 'Uma resposta simples'}</h3>${pairs(u.s)}${auBtns(sm, b)}` : `<h3 style="margin:16px 0 6px">Uma resposta possível</h3>${s.e ? pairs(u.s) : full}${auBtns(a, b)}`}
      ${L > 1 ? `<h3 style="margin-top:26px">O que conseguiste dizer?</h3><ul class="goals">${u.g.map(g => `<li><label><input type="checkbox">${g}</label></li>`).join('')}</ul>` : ''}
      ${L < 3 && !s.e ? `<details class="full"><summary>Uma resposta mais completa</summary>${full}<div class="play"><button class="btn alt" data-au="f">${I.play}Ouvir</button></div></details>` : ''}</div>`;
    const m = wire(L < 3 ? sm : a, b), f = pMain.querySelector('[data-au=f]'); if (f) f.onclick = () => f.classList.contains('on') ? hush() : press(f, () => playId(a));
    heardBox(b, L === 1 ? simple : null, L === 3 ? u.k : null);
    if (S.set.auto) press(m, () => playId(L < 3 ? sm : a));
    pFoot.innerHTML = `<div class="two"><button class="btn alt" id="ag">${L === 1 ? 'Repetir' : 'Tentar outra vez'}</button><button class="btn" id="nx">Seguinte</button></div>`;
    $('#ag').onclick = () => { hush(); it.quiet = L === 1; doTurn(it); };
    $('#nx').onclick = () => { it.got = pMain.querySelectorAll('.goals input:checked').length; mark(); next(); };
  }, L === 1 ? { label: 'Lê a tua resposta', skip: 'Saltar' } : L === 2 ? { label: 'Completa as frases' } : {});
}
// Apresentação com tempo
function doTalk(it) {
  const p = it.p, L = it.lv || S.set.lvl, ref = L < 3 ? p.n : p.s, simple = joined(p.sm), id = (L < 3 ? 't-' : 'p-') + p.id;
  pMain.innerHTML = `<div><p class="lab">${p.t}</p><p class="clock ${L < 3 ? 'min' : ''}" id="ck">${mmss(ref)}</p><p style="font-size:18px">${p.b}</p>${L === 1 ? pairs(p.sm) + `<div class="play"><button class="btn alt" data-au="m">${I.play}Modelo</button><button class="btn alt" data-au="s">${I.slow}Devagar</button></div>`
    : L === 2 ? `<div class="pairs">${p.sm.map(x => `<div><p>${x[1]}</p><p class="st" lang="en">${start(x[0]).join(' ')}</p></div>`).join('')}</div>`
    : `<ul class="goals">${p.pts.map(g => `<li><span>${g}</span></li>`).join('')}</ul>`}${L > 1 ? '<button class="lnk" id="more">Mais ajuda</button>' : ''}</div>`;
  if (L === 1) wire(id);
  if ($('#more')) $('#more').onclick = () => { hush(); it.lv = L - 1; doTalk(it); };
  micZone((b, sec) => {
    const chk = `<h2>O que conseguiste incluir?</h2><ul class="goals">${p.pts.map(g => `<li><label><input type="checkbox">${g}</label></li>`).join('')}</ul>`, full = `<p class="big long" lang="en">${p.a}</p>${pt(p.ap)}`;
    pMain.innerHTML = `<div>${sec ? `<p class="lab">Falaste ${mmss(sec)}, com ${mmss(ref)} de referência</p>` : ''}<div id="mv"></div>${L > 1 ? chk : ''}<h2 style="margin:28px 0 8px">${L < 3 ? 'Versão simples' : 'Um modelo'}</h2>${L < 3 ? pairs(p.sm) : full}${auBtns(id, b)}${L < 3 ? `<details class="full"><summary>Uma versão mais completa</summary>${full}<div class="play"><button class="btn alt" data-au="f">${I.play}Ouvir</button></div></details>` : ''}</div>`;
    wire(id, b); const v = pMain.querySelector('[data-au=v]'), f = pMain.querySelector('[data-au=f]');
    if (f) f.onclick = () => f.classList.contains('on') ? hush() : press(f, () => playId('p-' + p.id));
    pFoot.innerHTML = `<div class="two"><button class="btn alt" id="ag">Falar outra vez</button><button class="btn" id="nx">Concluir</button></div>`;
    if (v) { const c = v.cloneNode(true); c.style.width = '100%'; c.style.margin = '12px 0'; $('#mv').append(c); c.onclick = () => c.classList.contains('on') ? hush() : press(c, () => playMine(b)); }
    heardBox(b, L === 1 ? simple : null, null, pMain.querySelector('.goals') || $('#mv'));
    $('#ag').onclick = () => { hush(); doTalk(it); };
    $('#nx').onclick = () => { const o = S.pit[p.id] || { n: 0 }; if (sec) { o.n++; o.last = day(); S.pit[p.id] = o; mark(); } close(); };
  }, { label: L === 1 ? 'Lê a apresentação' : 'Começar a apresentação', skip: L === 1 ? 'Saltar' : 'Mostrar', tick: s => { const e = $('#ck'), l = ref - s; if (e) { e.textContent = l < 0 ? '+' + mmss(-l) : mmss(l); e.classList.toggle('over', l < 0); } } });
}

/* ---------- Montar treinos ---------- */
const say = id => ({ ...IT[id], m: 'say' }), rep = (id, first) => ({ ...IT[id], m: 'rep', first });
const score = () => { const n = P.n; finish('Feito.', `${P.ok} de ${n} saíram bem à primeira. O que custou mais volta mais cedo.`); };
function today() {
  const due = shuffle(Object.keys(S.b).filter(id => IT[id] && S.b[id][1] <= day())).sort((a, b) => S.b[a][0] - S.b[b][0]).slice(0, 14);
  const D = S.set.fresh, done = S.fresh && S.fresh[0] === day() ? S.fresh[1] : 0, left = Math.max(0, D - done);
  const un = (l, n) => l.filter(id => !S.b[id]).slice(0, n);
  // Mistura os momentos e os temas em vez de os esgotar um a um
  const mix = (sets, p) => { const o = []; for (let i = 0; i < 50; i++) sets.forEach(m => { const id = `${p}-${m.id}-${i}`; if (IT[id]) o.push(id); }); return o; };
  // Com muita ajuda começa pelas frases mais fáceis e pelos termos mais usados
  const A1 = S.set.lvl === 1, M = mix(C.moments, 'f'), W = mix(C.vocab, 'w');
  const fo = A1 ? [...M.filter(id => id.startsWith('f-base-')), ...M.filter(id => !id.startsWith('f-base-') && IT[id].easy), ...M.filter(id => !IT[id].easy)] : M;
  const wo = A1 ? [...H.core.map(w => W.find(id => IT[id].w === w)), ...W.filter(id => !H.core.includes(IT[id].w))] : W;
  const nf = un(fo, Math.ceil(left / 2)), nw = un(wo, left - nf.length);
  const g = C.grammar[day() % C.grammar.length];
  return { due, fresh: [...nf, ...nw], g, sim: C.sims.filter(s => S.set.lvl < 3 || !s.e).sort((a, b) => A1 ? H.sims.indexOf(a.id) - H.sims.indexOf(b.id) : 0).sort((a, b) => ((S.sims[a.id] || {}).last || 0) - ((S.sims[b.id] || {}).last || 0))[0], n: due.length + nf.length + nw.length };
}
function startToday() {
  const t = today(), q = [], a = t.due.map(say);
  // Cada item novo: primeiro ouve e repete, depois diz de memória, uns passos à frente
  const nw = t.fresh.map(id => rep(id, true)), later = t.fresh.map(say);
  for (let i = 0; i < nw.length; i += 3) q.push(...a.splice(0, 3), ...nw.slice(i, i + 3), ...a.splice(0, 2), ...later.slice(i, i + 3));
  q.push(...a, ...t.g.c.map((c, n) => ({ m: 'ask', c, g: t.g.t, t: t.g.id, n })).slice(0, 2), (S.set.lvl === 1 ? rep : say)(`g-${t.g.id}-${day() % 4}`));
  open(q, () => {
    const s = t.sim;
    finish('Feito por hoje.', `${P.ok} de ${P.n} exercícios saíram bem à primeira.`, `<div class="note"><b>Ainda tens cinco minutos?</b><p>Faz a simulação «${s.t}».</p><button class="btn" id="goSim">Começar a simulação</button></div>`);
    $('#goSim').onclick = () => { close(); startSim(s); };
  });
}
function startSim(s, lv) {
  const q = s.turns.map((u, i) => ({ m: 'turn', s, u, i, lv }));
  open(q, () => {
    // As respostas lidas não contam para os objetivos: só as que a pessoa construiu
    const own = q.filter(x => x.lv > 1), got = own.reduce((n, x) => n + (x.got || 0), 0), all = own.reduce((n, x) => n + x.u.g.length, 0), whole = own.length === q.length, pc = whole ? Math.round(got / all * 100) : 0, o = S.sims[s.id] || { best: 0 }, L = Math.max(...q.map(x => x.lv));
    S.sims[s.id] = { best: Math.max(o.best, pc), last: day() }; save();
    finish('Conversa concluída.', whole ? `Cumpriste ${got} de ${all} objetivos.` : own.length ? `Nas respostas que deste por tua conta, cumpriste ${got} de ${all} objetivos.` : 'Fizeste a conversa toda em inglês.', `${L < 3 ? `<div class="note"><b>Pronto para o passo seguinte?</b><p>${L === 1 ? 'Repete a conversa só com o início de cada frase.' : 'Repete a conversa sem apoio.'}</p><button class="btn" id="less">Repetir com menos ajuda</button></div>` : ''}<div class="note"><b>Ouve a conversa seguida</b><p>${q.some(x => x.mine) ? 'Com a tua voz nas respostas que gravaste.' : 'Com as respostas do modelo.'}</p><button class="btn" id="all">${I.play}Ouvir tudo</button></div>`);
    if ($('#less')) $('#less').onclick = () => { close(); startSim(s, L + 1); };
    let run = false;
    $('#all').onclick = async e => {
      const b = e.currentTarget; if (run) { run = false; hush(); return; }
      run = true; b.innerHTML = I.stop + 'Parar';
      for (const x of q) {
        if (!run || !await press(null, () => playId(`q-${s.id}-${x.i}`))) break;
        if (!run || !await press(null, () => x.mine ? playMine(x.mine) : playId(`${x.lv < 3 && !s.e ? 's' : 'a'}-${s.id}-${x.i}`))) break;
      }
      run = false; if (b.isConnected) b.innerHTML = I.play + 'Ouvir tudo';
    };
  });
}

/* ---------- Ecrãs ---------- */
const top1 = (t, back) => `<div class="top">${back ? `<a class="ic" href="#${back}" aria-label="Voltar">${I.back}</a>` : `<span></span>`}<span class="tr">${ptBtn}<a class="ic" href="#opcoes" aria-label="Opções">${I.gear}</a></span></div><h1>${t}</h1>`;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const V = {
  hoje() {
    const t = today(), d0 = day(), wd = (new Date().getDay() + 6) % 7, mins = Math.max(3, Math.round((t.due.length * 25 + t.fresh.length * 60 + 60) / 60));
    const sims = t.sim, pt = C.pitch.slice().sort((a, b) => ((S.pit[a.id] || {}).last || 0) - ((S.pit[b.id] || {}).last || 0))[0];
    view.innerHTML = `<div class="top"><b style="font-size:18px;font-stretch:112%;font-weight:800">English at Work</b><span class="tr">${ptBtn}<a class="ic" href="#opcoes" aria-label="Opções">${I.gear}</a></span></div>
    <section class="hero"><div class="hd"><span class="n">${mins}</span><b>minutos<br>a falar inglês</b></div>
    <ul><li><span>Frases e termos novos</span><b>${t.fresh.length}</b></li><li><span>A rever</span><b>${t.due.length}</b></li><li><span>Gramática</span><b>${t.g.t}</b></li></ul><button class="btn" id="go">${S.days[d0] ? 'Treinar mais um pouco' : 'Começar o treino de hoje'}</button></section>${lvPick()}
    <section class="sec"><h2>Simulação sugerida</h2><button class="row" id="sim"><div><b>${sims.t}</b><span>${sims.d}</span></div><span class="m">${sims.turns.length} respostas</span></button><button class="row" id="pit"><div><b>${pt.t}</b><span>${pt.b}</span></div><span class="m">${S.set.lvl < 3 ? pt.n : pt.s} s</span></button></section>
    <section class="sec"><h2>Esta semana</h2><div class="week">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => `<div><i class="${S.days[d0 - wd + i] ? 'on' : ''} ${i === wd ? 'now' : ''}"></i>${l}</div>`).join('')}</div></section>
    ${ios && !inst ? '<div class="note"><b>Instalar no iPhone ou iPad</b><p>No Safari, toca em Partilhar e depois em «Adicionar ao ecrã principal». Usa sempre a app instalada, porque o progresso não passa do Safari para ela.</p></div>' : ''}`;
    lvWire(); $('#go').onclick = startToday; $('#sim').onclick = () => startSim(sims); $('#pit').onclick = () => open([{ m: 'talk', p: pt }], close);
  },
  falar() {
    view.innerHTML = top1('Falar') + lvPick() + `${[['Para começar', 1], ['Reuniões com clientes', 0]].map(([h, e]) => `<section class="sec"><h2>${h}</h2><div class="cols">${C.sims.map((s, i) => { if (!!s.e !== !!e) return ''; const o = S.sims[s.id]; return `<button class="row" data-s="${i}"><div><b>${s.t}</b><span>${s.d}</span></div><span class="m ${o ? 'ok' : ''}">${o ? o.best ? o.best + ' %' : 'feita' : s.turns.length + ' respostas'}</span></button>`; }).join('')}</div></section>`).join('')}
    <section class="sec"><h2>Apresentar com tempo</h2><div class="cols">${C.pitch.map((s, i) => { const o = S.pit[s.id]; return `<button class="row" data-p="${i}"><div><b>${s.t}</b><span>${s.b}</span></div><span class="m ${o ? 'ok' : ''}">${o ? o.n + (o.n > 1 ? ' vezes' : ' vez') : (S.set.lvl < 3 ? s.n : s.s) + ' s'}</span></button>`; }).join('')}</div></section>`;
    lvWire(); view.querySelectorAll('[data-s]').forEach(b => b.onclick = () => startSim(C.sims[b.dataset.s]));
    view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => open([{ m: 'talk', p: C.pitch[b.dataset.p] }], close));
  },
  frases(id) {
    const m = C.moments.find(x => x.id === id);
    if (m) return group(m, 'f', 'frases', m.p.map((x, i) => ({ id: `f-${m.id}-${i}`, b: x[1], s: x[0], pt: x[2], easy: x.easy })));
    view.innerHTML = top1('Frases') + `<p class="sub">Para cada momento de uma reunião ou demonstração. O número mostra quantas já dizes bem.</p><section class="sec"><div class="cols">${C.moments.map(m => link('frases-' + m.id, m, m.p.map((x, i) => `f-${m.id}-${i}`))).join('')}</div></section>`;
  },
  termos(id) {
    const m = C.vocab.find(x => x.id === id), row = (m, x, i) => ({ id: `w-${m.id}-${i}`, b: x[0], s: `<em>${x[1]}</em><br><span lang="en">${x[2].replace(/[{}]/g, '')}</span><span class="pt">${x[4]}</span>${x[3] ? x[3] : ''}` });
    if (m) return group(m, 'w', 'termos', m.w.map((x, i) => row(m, x, i)));
    view.innerHTML = top1('Termos') + `<input type="search" id="busca" placeholder="Procurar em inglês ou português" aria-label="Procurar termo" autocapitalize="none" autocorrect="off"><div id="res"></div><section class="sec" id="gr"><div class="cols">${C.vocab.map(m => link('termos-' + m.id, m, m.w.map((x, i) => `w-${m.id}-${i}`))).join('')}</div></section>`;
    const nz = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    $('#busca').oninput = e => {
      const q = nz(e.target.value.trim()), r = q.length < 2 ? [] : C.vocab.flatMap(m => m.w.map((x, i) => [m, x, i])).filter(([, x]) => nz(x[0] + ' ' + x[1] + ' ' + (x[3] || '')).includes(q));
      $('#gr').hidden = q.length > 1; $('#res').innerHTML = q.length < 2 ? '' : r.length ? r.map(([m, x, i]) => phr(row(m, x, i))).join('') : '<p class="sub">Nenhum termo encontrado.</p>'; hear($('#res'));
    };
  },
  gramatica(id) {
    const g = C.grammar.find(x => x.id === id);
    if (!g) {
      view.innerHTML = top1('Gramática') + `<p class="sub">Dez temas onde os portugueses mais tropeçam ao falar.</p><section class="sec"><div class="cols">${C.grammar.map(g => { const o = Object.values(S.gr[g.id] || {}), k = o.reduce((a, b) => a + b, 0); return `<a class="row" style="text-decoration:none" href="#gramatica-${g.id}"><div><b>${g.t}</b><span lang="en">${g.x[0][1]}</span></div><span class="m ${k === g.c.length ? 'ok' : ''}">${o.length ? k + ' de ' + g.c.length : ''}</span></a>`; }).join('')}</div></section>`;
      return;
    }
    view.innerHTML = top1(g.t, 'gramatica') + `<ul class="rule">${g.r.map(r => `<li>${r}</li>`).join('')}</ul><section class="sec"><h2>Erros típicos</h2><div class="wr" lang="en">${g.x.map(x => `<p class="no">${I.no}<span>${x[0]}</span></p><p class="yes">${I.ok}${x[1]}<span class="pt" lang="pt-PT">${x[2]}</span></p>`).join('')}</div></section><div class="stick"><button class="btn red" id="go" style="width:100%">Praticar</button></div>`;
    $('#go').onclick = () => open([...g.c.map((c, n) => ({ m: 'ask', c, g: g.t, t: g.id, n })), ...g.s.map((x, i) => say(`g-${g.id}-${i}`))], score);
  },
  opcoes() {
    const sw = (k, t, d) => `<label class="set"><span><b>${t}</b><span class="soft sm">${d}</span></span><input type="checkbox" class="sw" id="s-${k}" ${S.set[k] ? 'checked' : ''}></label>`;
    view.innerHTML = top1('Opções', 'hoje') + `${lvPick()}<section class="sec">${sw('pt', 'Mostrar a tradução', 'Também podes tocar em PT, no cimo de cada ecrã.')}${sw('mic', 'Gravar a minha voz', 'Para te ouvires e comparares com o modelo. As gravações não saem do aparelho e apagam-se quando fechas o treino.')}${sw('auto', 'Tocar o modelo automaticamente', 'Logo depois de responderes.')}${sw('text', 'Mostrar o texto das perguntas', 'Nas simulações com pouca ajuda. Sem texto treinas também o ouvido.')}
    <label class="set"><span><b>Novos por dia</b><span class="soft sm">Frases e termos</span></span><select id="s-fresh">${[4, 6, 10, 16].map(n => `<option ${n === S.set.fresh ? 'selected' : ''}>${n}</option>`).join('')}</select></label></section>
    ${asrCan ? `<section class="sec"><h2>Ver se te percebem</h2>${sw('asr', 'Escrever o que a app percebeu', `Em teste. Transcreve a tua gravação neste aparelho, sem a enviar. Descarrega ${ASR_MB} MB, uma só vez; ao desligar, apaga-os.`)}<p class="soft" id="asrT"></p></section>` : ''}
    <section class="sec"><h2>Usar sem internet</h2><p class="soft" id="offT">O áudio ocupa ${(AU.size / 1e6).toFixed(0)} MB. Cada parte fica guardada quando a usas pela primeira vez.</p><div class="note" style="padding:0;background:none"><button class="btn alt" id="off" style="width:100%;background:var(--fill)">Guardar todo o áudio agora</button></div></section>
    <section class="sec"><h2>Privacidade</h2><p class="soft">Sem conta e sem recolha de dados. O progresso fica só neste aparelho. A voz do modelo é sintética.</p><button class="lnk" id="zero">Apagar o meu progresso</button></section>`;
    lvWire(); ['pt', 'mic', 'auto', 'text'].forEach(k => $('#s-' + k).onchange = e => { S.set[k] = e.target.checked; if (k === 'mic') micBad = ''; if (k === 'pt') showPt(); save(); });
    $('#s-fresh').onchange = e => { S.set.fresh = +e.target.value; save(); };
    if ($('#s-asr')) $('#s-asr').onchange = async e => {
      S.set.asr = e.target.checked; S.set.asrNo = !S.set.asr; asrFell = false; save(); const t = $('#asrT');
      if (!S.set.asr) { asrStop(); t.textContent = ''; if (window.caches) caches.delete('ingles-modelo').catch(() => {}); return; }
      onLoad = p => { t.textContent = `A descarregar, ${Math.round(p * 100)} %…`; };
      try { await asrLoad(); t.textContent = 'Pronto a usar, também sem internet.'; } catch (x) { if (S.set.asr) t.textContent = 'Não consegui descarregar. Verifica a ligação e volta a ligar a opção.'; }
    };
    const cnt = async () => { try { const c = await caches.open(ACACHE); let n = 0; for (const f of AU.files) if (await c.match('audio/' + f)) n++; return n; } catch { return -1; } };
    const show = async () => { const n = await cnt(), b = $('#off'); if (!b) return; if (n < 0) { b.hidden = true; $('#offT').textContent = 'Este browser não permite guardar o áudio aqui.'; } else if (n === AU.files.length) { b.hidden = true; $('#offT').textContent = 'Todo o áudio está guardado neste aparelho.'; } };
    show();
    $('#off').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { for (let i = 0; i < AU.files.length; i++) { b.textContent = `A guardar, parte ${i + 1} de ${AU.files.length}…`; await pack(i); } await new Promise(r => setTimeout(r, 400)); } catch { b.textContent = 'Falhou. Tentar outra vez'; b.disabled = false; return; } b.disabled = false; b.textContent = 'Guardar todo o áudio agora'; show(); };
    let sure = false; $('#zero').onclick = e => { if (!sure) { sure = true; e.currentTarget.textContent = 'Toca outra vez para apagar tudo'; return; } const set = S.set; for (const k in S) delete S[k]; Object.assign(S, { b: {}, days: {}, sims: {}, pit: {}, gr: {}, set }); save(); e.currentTarget.textContent = 'Progresso apagado'; sure = false; };
  }
};
const known = ids => ids.filter(i => lv(i) >= 2).length;
const link = (h, m, ids) => `<a class="row" style="text-decoration:none" href="#${h}"><div><b>${m.t}</b><span>${m.d}</span></div><span class="m ${known(ids) === ids.length ? 'ok' : ''}">${known(ids)} de ${ids.length}</span></a>`;
const phr = o => `<button class="ph" data-id="${o.id}">${I.play}<div><b lang="en">${o.b}</b>${o.pt ? `<span class="pt">${o.pt}</span>` : ''}<span>${o.s}</span>${S.b[o.id] ? dots(o.id) : ''}</div></button>`;
function hear(root) {
  root.querySelectorAll('.ph').forEach(b => b.onclick = async () => {
    const was = b.classList.contains('on'), id = b.dataset.id; document.querySelectorAll('.ph.on').forEach(x => x.classList.remove('on')); hush(); if (was) return;
    const no = ++pressNo; b.classList.add('on');
    try { if (id[0] === 'w') { if (!await playId(id)) return; } await playId(IT[id].au); } catch (e) { if (e.name !== 'AbortError') toast('Não consegui carregar o áudio. Verifica a ligação à internet.'); } finally { if (no === pressNo) b.classList.remove('on'); }
  });
}
function group(m, k, back, rows) {
  const easy = rows.filter(r => r.easy), split = S.set.lvl === 1 && easy.length && easy.length < rows.length;
  view.innerHTML = top1(m.t, back) + `<p class="sub">${m.d}. Toca numa linha para ouvir.</p>${split ? `<section class="sec"><h2>As mais fáceis</h2>${easy.map(phr).join('')}</section><section class="sec"><h2>As restantes</h2>${rows.filter(r => !r.easy).map(phr).join('')}</section>` : `<section class="sec">${rows.map(phr).join('')}</section>`}<div class="stick"><div class="two"><button class="btn alt" id="rp">Ouvir e repetir</button><button class="btn red" id="sy">De memória</button></div></div>`;
  hear(view);
  // Rondas de 12, ou de 6 com muita ajuda: primeiro o que está mais fraco. Com muita ajuda, as difíceis só entram depois de as fáceis estarem no nível 2
  const pick = () => { const l = split && easy.some(r => lv(r.id) < 2) ? easy : rows; return shuffle(l.map(r => r.id)).sort((a, b) => lv(a) - lv(b)).slice(0, S.set.lvl === 1 ? 6 : 12); };
  $('#rp').onclick = () => open(pick().map(id => rep(id)), () => finish('Feito.', `Repetiste ${P.n} ${k === 'f' ? 'frases' : 'termos'}. Experimenta agora ${k === 'f' ? 'dizê-las' : 'dizê-los'} de memória.`));
  $('#sy').onclick = () => open(pick().map(say), score);
}
let cur = '';
function render(keep) {
  const h = location.hash.slice(1) || 'hoje', [v, id] = h.split('-'), fn = V[v] || V.hoje, y = view.scrollTop;
  if (!keep) hush();
  fn(id); showPt(); view.scrollTop = keep && cur === h ? y : 0;
  document.querySelectorAll('#tabs a').forEach(a => a.hash === '#' + (V[v] ? v : 'hoje') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!keep && cur) view.focus({ preventScroll: true }); cur = h;
}
addEventListener('hashchange', () => { if (P) close(); else render(); });
// Teclado (PC): espaço fala ou avança, 1 a 3 avaliam, Esc sai
addEventListener('keydown', e => {
  if (!P || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') return close();
  const r = pFoot.querySelectorAll('.rate .btn'), o = pMain.querySelectorAll('.opts button:not(:disabled)');
  if (/^[1-3]$/.test(e.key)) { const b = r[e.key - 1] || o[e.key - 1]; if (b) b.click(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && !(e.target.closest && e.target.closest('button,input,a'))) { const b = $('#mic') || $('#nx') || $('#fim'); if (b) { e.preventDefault(); b.click(); } }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!P) asrStop(); hush(); if (rec && $('#mic')) $('#mic').click(); }
  else if (P) lock(); else if (!location.hash || location.hash === '#hoje') render(true);
});
render();
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => {});
// Apaga áudio de versões antigas
if (window.caches) caches.open(ACACHE).then(async c => { for (const r of await c.keys()) if (!AU.files.some(f => r.url.endsWith('/audio/' + f))) c.delete(r); }).catch(() => {});
