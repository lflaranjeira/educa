// Transcreve a gravação dentro do próprio aparelho, sem a enviar para lado nenhum.
// Modelo: Moonshine tiny (inglês, licença MIT), a correr em WebAssembly com o ONNX Runtime (licença MIT).
// Corre num worker, para não prender o ecrã. Só com um fio de execução: o GitHub Pages não permite os cabeçalhos que dariam mais.
import * as ort from './ort.mjs';
const CACHE = 'ingles-modelo';
const FILES = [['encoder-1.ort', 13281600], ['decoder-1.ort', 30412256], ['ort-1.31.1.wasm', 14848852], ['fichas-1.txt', 0]];
const LAYERS = 6, HEADS = 8, DIM = 36, SR = 16000, EOS = 2;
let enc, dec, tok, ready;

async function get(name, on) {
  const u = new URL(name, self.location.href).href; let c = null, r = null;
  try { c = await caches.open(CACHE); r = await c.match(u); } catch { /* sem cache */ }
  if (r) { const b = await r.arrayBuffer(); on(b.byteLength); return b; }
  r = await fetch(u); if (!r.ok) throw Error('rede');
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; on(value.length); }
  const b = new Uint8Array(n); let p = 0; for (const x of parts) { b.set(x, p); p += x.length; }
  if (c) try { await c.put(u, new Response(b)); } catch { /* sem espaço: volta a descarregar da próxima vez */ }
  return b.buffer;
}
async function load() {
  const all = FILES.reduce((a, f) => a + f[1], 0); let got = 0;
  const on = n => { got += n; postMessage({ t: 'load', p: Math.min(1, got / all) }); };
  // Um de cada vez, para não juntar tudo em memória ao mesmo tempo
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = await get(FILES[2][0], on);
  const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'disabled', enableCpuMemArena: false };
  enc = await ort.InferenceSession.create(new Uint8Array(await get(FILES[0][0], on)), o);
  dec = await ort.InferenceSession.create(new Uint8Array(await get(FILES[1][0], on)), o);
  tok = new TextDecoder().decode(await get(FILES[3][0], on)).split('\n').map(b => Uint8Array.from(atob(b), c => c.charCodeAt(0)));
}
const i64 = (a, d) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), d);

async function piece(x) {
  const n = x.length, mask = new BigInt64Array(n).fill(1n);
  const eo = await enc.run({ input_values: new ort.Tensor('float32', x, [1, n]), attention_mask: new ort.Tensor('int64', mask, [1, n]) });
  const h = eo.last_hidden_state, em = new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n]); // a máscara é a do som, não a do codificador
  const past = {}; for (let l = 0; l < LAYERS; l++) for (const w of ['decoder', 'encoder']) for (const k of ['key', 'value']) past[`past_key_values.${l}.${w}.${k}`] = new ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, DIM]);
  let id = 1; const out = [], max = Math.ceil(n / SR * 6.5) + 6;
  for (let s = 0; s < max; s++) {
    const r = await dec.run({ encoder_attention_mask: em, input_ids: i64([id], [1, 1]), encoder_hidden_states: h, use_cache_branch: new ort.Tensor('bool', [s > 0], [1]), ...past });
    const g = r.logits.data; let b = 0; for (let i = 1; i < g.length; i++) if (g[i] > g[b]) b = i;
    let z = 0; for (let i = 0; i < g.length; i++) z += Math.exp(g[i] - g[b]);
    for (const k in r) if (k !== 'logits') { const q = k.replace('present', 'past_key_values'); if (s === 0 || q.includes('.decoder.')) past[q] = r[k]; }
    if (b === EOS) break;
    id = b; out.push([b, 1 / z]);
    // Se começar a repetir-se, está a inventar: pára
    const m = out.length; if (m > 12 && [1, 2, 3, 4].some(k => { for (let i = 1; i <= k * 3; i++) if (out[m - i][0] !== out[m - i - k][0]) return false; return true; })) { out.length = m - 9; break; }
  }
  return out;
}
// Junta as fichas em palavras, com a certeza da ficha mais fraca de cada uma
function words(o) {
  const W = []; let b = [], p = 1; const td = new TextDecoder(), end = () => { const t = td.decode(Uint8Array.from(b)).trim(); if (t) W.push([t, +p.toFixed(2)]); b = []; p = 1; };
  for (const [i, q] of o) {
    const t = tok[i]; if (i < 3 || (t[0] === 60 && t[1] === 60)) continue;
    // «▁» (e2 96 81) marca o início de uma palavra
    if ((t[0] === 0xe2 && t[1] === 0x96 && t[2] === 0x81) || t[0] === 32) { end(); b.push(...t.slice(t[0] === 32 ? 1 : 3)); } else b.push(...t);
    if (t.some(c => c > 64)) p = Math.min(p, q); // a pontuação não conta para a certeza
  }
  end(); return W;
}
// Corta o silêncio das pontas. Devolve null se não houver voz.
function trim(x) {
  const F = 320, E = []; for (let i = 0; i + F <= x.length; i += F) { let s = 0; for (let j = 0; j < F; j++) s += x[i + j] ** 2; E.push(Math.sqrt(s / F)); }
  if (!E.length) return null;
  const o = E.slice().sort((a, b) => a - b), floor = o[o.length * .1 | 0], top = o[o.length * .95 | 0], th = Math.max(.003, floor * 2.5, top * .08);
  if (top < .004 || top < floor * 3 && top < .02) return null;
  const v = E.map(e => e > th), a = v.indexOf(true), z = v.lastIndexOf(true);
  if (a < 0 || v.filter(Boolean).length < 8) return null;
  return { x: x.subarray(Math.max(0, (a - 10) * F), Math.min(x.length, (z + 15) * F)), E: E.slice(Math.max(0, a - 10), z + 15), F };
}
async function hear(x) {
  const t = trim(x); if (!t) return [];
  const N = t.x.length, cuts = [0]; const W = [];
  // Partes de 10 a 20 segundos, cortadas no ponto mais calado
  while (N - cuts.at(-1) > 22 * SR) {
    const a = (cuts.at(-1) + 10 * SR) / t.F | 0, b = (cuts.at(-1) + 20 * SR) / t.F | 0; let k = a, m = 1e9;
    for (let i = a; i < b; i++) { const e = t.E.slice(i - 5, i + 6).reduce((p, c) => p + c, 0); if (e < m) { m = e; k = i; } }
    cuts.push(k * t.F);
  }
  cuts.push(N);
  for (let i = 0; i + 1 < cuts.length; i++) {
    let p = t.x.slice(cuts[i], cuts[i + 1]); let mx = 0; for (const v of p) mx = Math.max(mx, Math.abs(v)); if (mx > 0) p = p.map(v => v / mx * .7);
    if (p.length < SR) { const q = new Float32Array(SR); q.set(p); p = q; }
    W.push(...words(await piece(p)));
  }
  return W;
}
onmessage = async e => {
  const { t, id, x } = e.data;
  try {
    await (ready || (ready = load()));
    if (t === 'load') return postMessage({ t: 'ok', id });
    const t0 = performance.now(), w = await hear(x); postMessage({ t: 'ok', id, w, ms: performance.now() - t0 });
  } catch (err) { if (!dec || !tok) ready = null; postMessage({ t: 'err', id, m: String(err && err.message || err) }); }
};
