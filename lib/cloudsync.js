/* クラウド保存（Claudeアカウントの非公開領域 data/users/<id>/ に保存。ほかの人からは見えない） */
window.__cs = (() => {
  'use strict';
  const CH = 60000;
  const S = { key: null, app: null, base: null, on: false, ro: false, cloud: null, booted: false, hadLocal: false, bootAt: 0,
    sent: [], sentN: 0, lastAt: 0, dirty: null, timer: null, busy: false, reload: null, remoteAt: 0, msgTimer: null, label: '' };
  const C = () => (window.claude && typeof window.claude.use === 'function') ? window.claude : null;
  let badge = null;
  function el(){
    if (badge) return badge;
    badge = document.createElement('div');
    badge.id = 'cs-badge'; badge.setAttribute('role', 'status'); badge.setAttribute('aria-live', 'polite');
    badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:8;font:13px/1.35 system-ui,-apple-system,"Hiragino Sans",sans-serif;padding:4px 11px;border-radius:99px;background:rgba(20,18,16,.8);color:#fff;pointer-events:none;max-width:min(78vw,420px)';
    document.body.appendChild(badge); return badge;
  }
  let fold = null;
  function show(t){ S.label = t; clearTimeout(fold); if (!S.msgTimer) el().textContent = t;
    const short = t.startsWith('☁') ? '☁' : t.startsWith('この端末にだけ保存') ? '端末に保存' : '';
    if (short) fold = setTimeout(() => { if (!S.msgTimer && S.label === t){ el().textContent = short; el().title = t; } }, 3500); }
  function tip(t){ clearTimeout(S.msgTimer); el().textContent = t; S.msgTimer = setTimeout(() => { S.msgTimer = null; show(S.label); }, 4000); }
  const pad = n => String(n).padStart(2, '0');
  const hhmm = d => { const x = new Date(d); return pad(x.getHours()) + ':' + pad(x.getMinutes()); };
  const ymd = () => { const x = new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function lget(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(str, at){ try { localStorage.setItem(S.key, str); localStorage.setItem(S.key + '::at', String(at)); return true; } catch (e) { return false; } }

  /* ページの load() から呼ばれる */
  function read(k){
    S.key = S.key || k;
    if (!S.booted){ S.booted = true; const v = lget(k); S.hadLocal = v != null; S.bootAt = +lget(k + '::at') || 0; }
    if (S.cloud != null){ const c = S.cloud; S.cloud = null; return c; }
    return lget(k);
  }
  /* ページの save() から呼ばれる */
  function write(k, obj){
    S.key = S.key || k;
    const str = JSON.stringify(obj), at = Date.now();
    const ok = lset(str, at);
    if (!S.ro){ S.dirty = { str, at }; if (S.on){ clearTimeout(S.timer); S.timer = setTimeout(flush, 1200); show('保存中…'); } }
    if (!ok && !S.on) throw new Error('local-unavailable');
  }
  function stop(msg){ S.on = false; clearTimeout(S.timer); show(msg); }
  function fail(e, retry){
    const c = e && e.code;
    if (c === 'invalid_argument'){ S.ro = true; S.dirty = null; stop('この端末にだけ保存（このアカウントはクラウド保存できません）'); return; }
    if (c === 'quota_exceeded'){ stop('クラウドの容量がいっぱいです。古い記録を消すか書き出してください'); return; }
    if (c === 'unavailable' || c === 'resource_exhausted' || !c){ if (retry){ show('通信待ち…（この端末には保存済み）'); clearTimeout(S.timer); S.timer = setTimeout(flush, 8000); } else show('クラウドに接続できません（この端末に保存中）'); return; }
    stop('この端末にだけ保存（クラウド停止中）');
  }
  async function flush(){
    S.timer = null;
    if (S.busy || !S.on || !S.dirty) return;
    S.busy = true; const { str, at } = S.dirty; S.dirty = null;
    try {
      const parts = []; for (let i = 0; i < str.length; i += CH) parts.push(str.slice(i, i + CH));
      for (let i = 0; i < parts.length; i++){ if (S.sent[i] !== parts[i]){ await S.base.doc(S.app + '-p' + i).set({ s: parts[i] }); S.sent[i] = parts[i]; } }
      for (let i = parts.length; i < S.sentN; i++){ await S.base.doc(S.app + '-p' + i).delete(); S.sent[i] = undefined; }
      S.sentN = parts.length; S.lastAt = at;
      await S.base.doc(S.app + '-meta').set({ n: parts.length, len: str.length, at, v: 1 });
      show('☁ 保存済み ' + hhmm(at));
    } catch (e){ if (!S.dirty) S.dirty = { str, at }; fail(e, true); }
    finally { S.busy = false; if (S.dirty && S.on && !S.timer){ S.timer = setTimeout(flush, 1500); } }
  }
  async function pull(m, again){
    const n = m.n | 0; const docs = await Promise.all(Array.from({ length: n }, (_, i) => S.base.doc(S.app + '-p' + i).get()));
    const parts = docs.map(d => (d.exists && typeof d.data().s === 'string') ? d.data().s : null);
    const str = parts.includes(null) ? null : parts.join('');
    if (str != null && str.length === m.len){ S.sent = parts.slice(); S.sentN = n; return str; }
    if (again) return null;
    await new Promise(r => setTimeout(r, 1500));
    const m2 = await S.base.doc(S.app + '-meta').get();
    return m2.exists ? pull(m2.data(), true) : null;
  }
  function apply(str, at){
    try { JSON.parse(str); } catch (e){ return false; }
    S.cloud = str; lset(str, at); S.lastAt = at; S.dirty = null;
    try { S.reload && S.reload(); } catch (e){ console.error(e); }
    S.cloud = null; return true;
  }
  async function checkRemote(){
    if (!S.on || S.busy || S.dirty || document.visibilityState !== 'visible' || S.remoteAt <= S.lastAt) return;
    try {
      const m = await S.base.doc(S.app + '-meta').get();
      if (!m.exists || !(m.data().at > S.lastAt) || S.dirty) return;
      const str = await pull(m.data());
      if (str != null && apply(str, m.data().at)) tip('ほかの端末の変更を読み込みました ' + hhmm(m.data().at));
    } catch (e){ /* 次回に再確認 */ }
  }
  async function start(k, reload){
    S.key = k; S.reload = reload; S.app = k.replace(/[^A-Za-z0-9_-]/g, '-');
    if (!S.booted) read(k);
    const c = C(); if (!c){ show('この端末にだけ保存'); return; }
    show('クラウドに接続中…');
    const to = setTimeout(() => { if (!S.on && !S.ro) show('クラウドに接続できません（この端末に保存中）'); }, 10000);
    let db = null, user = null, id = null;
    try { [db, user] = await Promise.all([c.use('db'), c.use('user')]); c.use('downloads'); } catch (e){}
    try { id = user ? await user.id() : null; } catch (e){}
    if (!db || !id){ clearTimeout(to); S.ro = true; S.dirty = null; show('この端末にだけ保存（サインインするとクラウド保存）'); return; }
    S.base = db.collection('data/users/' + id);
    try {
      const m = await S.base.doc(S.app + '-meta').get(); clearTimeout(to);
      const cat = m.exists ? (+m.data().at || 0) : 0;
      if (m.exists && !(S.hadLocal && S.bootAt > cat)){
        const str = await pull(m.data());
        if (str != null){
          const mine = lget(k);
          if (S.hadLocal && mine != null && mine !== str){ try { localStorage.setItem(k + '::prev', mine); } catch (e){} }
          S.on = true; apply(str, cat); show('☁ クラウド保存 ON（' + hhmm(cat) + 'の状態）');
        } else { stop('クラウドのデータを読めませんでした（この端末に保存中）'); return; }
      } else {
        S.on = true; S.lastAt = cat; S.sentN = m.exists ? (m.data().n | 0) : 0;
        const latest = S.dirty || (S.hadLocal ? { str: lget(k), at: S.bootAt || Date.now() } : null);
        if (latest && latest.str != null){ S.dirty = latest; show('この端末のデータをクラウドへ移しています…'); await flush(); }
        else show('☁ クラウド保存 ON');
      }
      S.base.doc(S.app + '-meta').onSnapshot(snap => {
        if (!snap.exists || snap.metadata.hasPendingWrites) return;
        S.remoteAt = +snap.data().at || 0; checkRemote();
      }, () => {});
    } catch (e){ clearTimeout(to); fail(e, false); }
  }
  async function save(name, data, okMsg){
    const c = C(); let d = null;
    try { d = c ? await c.use('downloads') : null; } catch (e){}
    if (!d){ tip('この画面ではファイルを保存できません。Claudeでページを開き直してください'); return; }
    try { await d.save({ filename: name, data }); tip(okMsg || '保存しました'); }
    catch (e){
      const code = e && e.code;
      if (code === 'declined') return;
      if (code === 'host_unavailable') tip('このアプリでは保存できません。ブラウザかパソコンで開いてください');
      else if (code === 'rate_limited') tip('少し待ってから、もう一度押してください');
      else tip('保存できませんでした');
    }
  }
  function print(){
    const p = document.getElementById('print'); if (!p) return;
    const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');
    const links = [...document.querySelectorAll('link[rel=stylesheet],link[rel=preconnect]')].map(l => l.outerHTML).join('');
    const html = '<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(document.title) + '</title>' + links +
      '<style>' + css + '\n#print{display:block!important}body>*:not(#print){display:none!important}body{background:#fff!important;color:#000!important}</style></head><body>' + p.outerHTML +
      '<script>addEventListener("load",function(){setTimeout(function(){try{print()}catch(e){}},500)})<\/script></body></html>';
    const name = (document.title.split(/[｜|]/)[0].trim() || '印刷') + '_' + ymd() + '.html';
    return save(name, html, '印刷用ファイルを保存しました。開くと印刷画面が出ます（PDF保存もできます）');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden'){ if (S.dirty && S.on){ clearTimeout(S.timer); S.timer = null; flush(); } }
    else checkRemote();
  });
  return { read, write, start, save, print };
})();
