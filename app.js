
const DATA = window.GM2_DATA;
const app = document.getElementById('app');
const FAV_KEY = 'gm2_favorites_v1';
let state = { levelTab: 'ondate', waveIdx: 0 };

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
}

function favs(){ return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); }
function saveFavs(v){ localStorage.setItem(FAV_KEY, JSON.stringify(v)); }
function key(f,l){ return `${f}-${l}`; }
function isFav(f,l){ return favs().includes(key(f,l)); }
function toggleFav(f,l){
  let list = favs(); const k = key(f,l);
  if(list.includes(k)) list = list.filter(x=>x!==k);
  else {
    if(list.length >= 5){ toast('Massimo 5 preferiti'); return; }
    list.push(k);
  }
  saveFavs(list); render();
}
function toast(msg){
  const t=document.createElement('div'); t.textContent=msg; t.style.cssText='position:fixed;left:50%;bottom:88px;transform:translateX(-50%);background:#1e293b;color:white;padding:10px 14px;border:1px solid #334155;border-radius:16px;z-index:99;box-shadow:0 10px 30px rgba(0,0,0,.35)';
  document.body.appendChild(t); setTimeout(()=>t.remove(),1500);
}
function fase(n){ return DATA.fasi.find(f=>f.fase===Number(n)); }
function livello(f,l){ const ph=fase(f); return ph?.livelli.find(x=>x.livello===Number(l)); }
function escapeHtml(s=''){ return String(s).replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function header({eyebrow,title,subtitle,back,star}){
  return `<div class="topbar">${back?`<a class="back" href="${back}">‹</a>`:'<div></div>'}<div class="title-block"><div class="eyebrow">${eyebrow}</div><div class="title">${title}</div>${subtitle?`<div class="subtitle">${subtitle}</div>`:''}</div>${star||'<div></div>'}</div>`;
}
function setNav(){
  const h = location.hash || '#/fasi';
  document.querySelectorAll('.nav-item').forEach(b=>{
    b.classList.toggle('active', h.startsWith(b.dataset.nav));
    b.onclick=()=>{ location.hash=b.dataset.nav; };
  });
}
function renderHome(){
  const totLiv = DATA.fasi.reduce((a,f)=>a+f.livelli.length,0);
  const totEroi = DATA.fasi.reduce((a,f)=>a+f.livelli.reduce((b,l)=>b+l.ondate.reduce((c,o)=>c+o.eroi.length,0),0),0);
  app.innerHTML = header({eyebrow:DATA.modalita,title:'GUIDA GM2',subtitle:'Gran Maestro II, mobile-first'}) +
  `<section class="hero-card"><h1>Fasi</h1><p>Scegli la fase, entra nel livello, passa da una ondata all’altra. Il grimorio ora ha le rotelle.</p><div class="stats"><div class="stat"><b>${DATA.fasi.length}</b><span>fasi</span></div><div class="stat"><b>${totLiv}</b><span>livelli</span></div><div class="stat"><b>${totEroi}</b><span>eroi</span></div></div></section>`+
  `<div class="phase-grid">${DATA.fasi.map(f=>`<a class="phase-card" href="#/fase/${f.fase}"><h2>Fase ${f.fase}</h2><p>${f.livelli.length} scontri • boss ogni 5 livelli</p><span class="go">→</span></a>`).join('')}</div>`;
}
function renderFase(n){
  const ph=fase(n); if(!ph) return renderHome();
  app.innerHTML = header({eyebrow:'GUIDA GM2',title:`Fase ${ph.fase}`,subtitle:'Livelli 1-20',back:'#/fasi'})+
  `<div class="card"><h2>Scontri</h2><p>I livelli marcati con ★ sono multipli di 5: boss/checkpoint, quindi più importanti.</p><div class="level-grid">${ph.livelli.map(l=>`<a class="level-tile ${l.boss?'boss':''} ${l.ondate.every(o=>o.eroi.length===0)?'empty':''}" href="#/livello/${ph.fase}/${l.livello}">${l.livello}</a>`).join('')}</div></div>`;
}
function renderLivello(f,l){
  const lv=livello(f,l); if(!lv) return renderHome();
  const fav = isFav(f,l);
  const star = `<button class="icon-btn ${fav?'active':''}" onclick="toggleFav(${f},${l})">★</button>`;
  let html = header({eyebrow:`Fase ${f}`,title:`Livello ${l}`,subtitle:`${lv.ondate.length} ondata${lv.ondate.length>1?'e':''}${lv.boss?' • boss':''}`,back:`#/fase/${f}`,star});
  html += `<div class="tabs"><button class="tab ${state.levelTab==='ondate'?'active':''}" onclick="state.levelTab='ondate';render()">Ondate</button><button class="tab ${state.levelTab==='video'?'active':''}" onclick="state.levelTab='video';render()">Video</button></div>`;
  if(state.levelTab==='video'){
    html += `<div class="card"><h2>Raccolta video</h2><div class="video-card"><div class="video-thumb">▶ Video da inserire</div><b>Gameplay livello ${l}</b><p class="subtitle">Qui metteremo Marco, Stefano o altri giocatori quando collegheremo YouTube.</p><div class="pill-row"><span class="pill">Marco</span><span class="pill">Stefano</span></div></div></div>`;
  } else {
    if(state.waveIdx >= lv.ondate.length) state.waveIdx=0;
    const o = lv.ondate[state.waveIdx];
    html += `<div class="wave-tabs">${lv.ondate.map((w,i)=>`<button class="tab ${i===state.waveIdx?'active':''}" onclick="state.waveIdx=${i};render()">Ondata ${w.numero}</button>`).join('')}</div>`;
    html += `<div class="card"><h2>Disposizione</h2><div class="layout-shot"><div><b>Screenshot disposizione</b><br><span>Slot pronto: qui collegheremo l’immagine dell’ondata ${escapeHtml(o.numero)}</span></div></div><div class="pill-row"><span class="pill">Potenza ${o.potenza ?? 'n.d.'}</span><span class="pill">${o.eroi.length} eroi</span></div></div>`;
    html += `<div class="card"><h2>Eroi nemici</h2>${o.eroi.length?`<div class="enemy-list">${o.eroi.map((e,idx)=>enemyCard(e,idx)).join('')}</div>`:`<div class="empty-state">Nessun eroe con abilità in questa ondata.</div>`}</div>`;
    html += `<div class="card"><h2>Strategia / consigli</h2><p>Testo guida da inserire. Base consigliata: identifica l’eroe con abilità più alta, evita di sprecare abilità sui bersagli secondari, e conserva burst o controllo per il picco centrale dello scontro.</p></div>`;
  }
  app.innerHTML = html;
}
function enemyCard(e,idx){
  const name = escapeHtml(e.nome_it || e.nome_en || e.nome_key);
  const img = escapeHtml(e.img || '');
  const missing = e.img_presente===false ? 'missing' : '';
  return `<div class="enemy-card ${missing}"><img src="${img}" alt="${name}" onerror="this.style.visibility='hidden'"><div><div class="name">${idx+1}. ${name}</div><div class="meta">Liv. ${e.livello} • Abilità ${e.abilita}${e.nome_key?` • ${escapeHtml(e.nome_key)}`:''}</div></div><div class="badge">Hero</div></div>`;
}
function renderPreferiti(){
  const list=favs().map(k=>{ const [f,l]=k.split('-').map(Number); return {f,l,lv:livello(f,l)}; }).filter(x=>x.lv);
  app.innerHTML = header({eyebrow:'GUIDA GM2',title:'Preferiti',subtitle:`${list.length}/5 salvati`,back:'#/fasi'})+
  `<div class="card"><h2>Livelli salvati</h2>${list.length?`<div class="result-list">${list.map(x=>`<a class="result-item" href="#/livello/${x.f}/${x.l}"><div><b>Fase ${x.f} • Livello ${x.l}</b><br><small>${x.lv.ondate.length} ondata${x.lv.ondate.length>1?'e':''}</small></div><span>→</span></a>`).join('')}</div>`:`<div class="empty-state">Nessun preferito. Entra in un livello e premi ★.</div>`}</div>`;
}
function resolveSearch(q){
  q = String(q||'').trim().toLowerCase().replace(/fase|livello|l|f/g,'').replace(/\s+/g,'');
  if(!q) return null;
  const m = q.match(/^(\d+)[-./:](\d+)$/); if(m) return {f:+m[1],l:+m[2]};
  const n = Number(q); if(Number.isInteger(n) && n>=1 && n<=80) return {f:Math.ceil(n/20),l:((n-1)%20)+1};
  if(Number.isInteger(n) && n>=1 && n<=20) return {f:1,l:n};
  return null;
}
function renderCerca(){
  app.innerHTML = header({eyebrow:'GUIDA GM2',title:'Cerca',subtitle:'Numero globale 1-80 o formato Fase-Livello',back:'#/fasi'})+
  `<div class="card"><h2>Vai direttamente al livello</h2><div class="search-box"><input id="searchInput" inputmode="numeric" placeholder="es. 25 oppure 2-5"><button class="primary-btn" onclick="doSearch()">Vai</button></div><p style="margin-top:12px">Esempio: <b>25</b> apre Fase 2, Livello 5. <b>3-10</b> apre Fase 3, Livello 10.</p></div><div class="card"><h2>Scorciatoie boss</h2><div class="result-list">${DATA.fasi.flatMap(f=>[5,10,15,20].map(l=>`<a class="result-item" href="#/livello/${f.fase}/${l}"><b>Fase ${f.fase} • Livello ${l}</b><span>★</span></a>`)).join('')}</div></div>`;
  setTimeout(()=>document.getElementById('searchInput')?.focus(),50);
}
function doSearch(){
  const r=resolveSearch(document.getElementById('searchInput').value);
  if(r && livello(r.f,r.l)) location.hash = `#/livello/${r.f}/${r.l}`;
  else toast('Livello non trovato');
}
window.doSearch=doSearch; window.toggleFav=toggleFav;
function render(){
  setNav();
  const parts = (location.hash || '#/fasi').replace(/^#\/?/,'').split('/').filter(Boolean);
  if(parts[0]==='fase') return renderFase(parts[1]);
  if(parts[0]==='livello') return renderLivello(parts[1],parts[2]);
  if(parts[0]==='preferiti') return renderPreferiti();
  if(parts[0]==='cerca') return renderCerca();
  return renderHome();
}
window.addEventListener('hashchange',()=>{ state.waveIdx=0; state.levelTab='ondate'; render(); });
render();
