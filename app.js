// TopScreen v1.2 — Wizard + live preview + favorites (keeps user's dataset & assets)
const state = {
  movies: [],
  results: [],
  favs: loadFavs(),
  prefs: { genre:'', epoch:'', mood:'', lang:'', minRating:'0', qty:'3', sortBy:'score' },
  step: 1,
  totalSteps: 5,
};

function loadFavs(){ try{ return JSON.parse(localStorage.getItem('topscreen:favs')||'[]'); }catch{ return []; } }
function saveFavs(){ localStorage.setItem('topscreen:favs', JSON.stringify(state.favs)); }

async function loadMovies(){
  const res = await fetch('films_seed.json');
  if(!res.ok) throw new Error('Não consegui ler films_seed.json');
  state.movies = await res.json();
}

const norm = s => String(s||'').toLowerCase();
function yearToEpoch(y){
  if (y >= 2018) return 'recentes';
  if (y >= 2010) return '2010s';
  if (y >= 2000) return '2000s';
  if (y >= 1990) return 'anos 90';
  if (y >= 1980) return 'anos 80';
  if (y >= 1970) return 'anos 70';
  return 'classicos';
}
function scoreMovie(m, prefs){
  const g = norm(m.Genres), k = norm(m.Keywords), y = Number(m.Year||0), r = Number(m.Rating||0), l = norm(m.Language);
  let s = 0;
  if (prefs.genre && g.includes(prefs.genre)) s += 3;
  if (prefs.epoch && yearToEpoch(y).includes(prefs.epoch)) s += 2;
  if (prefs.mood && k.includes(prefs.mood)) s += 2;
  if (prefs.lang && l.includes(prefs.lang)) s += 1.5;
  s += r*0.25;
  return s;
}
function computeResults(prefs, limit=3){
  const minR = Number(prefs.minRating||0);
  let arr = state.movies.filter(m => Number(m.Rating||0) >= minR)
    .map(m => ({score:scoreMovie(m,prefs), m}));
  if (prefs.sortBy === 'year_desc') arr.sort((a,b)=> (b.m.Year||0) - (a.m.Year||0));
  else if (prefs.sortBy === 'rating_desc') arr.sort((a,b)=> (b.m.Rating||0) - (a.m.Rating||0));
  else if (prefs.sortBy === 'title_asc') arr.sort((a,b)=> (a.m.Title||'').localeCompare(b.m.Title||''));
  else arr.sort((a,b)=> b.score - a.score);
  return arr.slice(0, limit);
}
function ytTrailerURL(title){
  const q = encodeURIComponent(`${title} trailer official`);
  return `https://www.youtube.com/results?search_query=${q}`;
}
function renderCards(list){
  return list.map(({m})=>{
    const tags = (String(m.Keywords||'').split(',').slice(0,3)||[]).map(t=>`<span class="tag">${t.trim()}</span>`).join('');
    const fav = state.favs.some(f=>f.Title===m.Title) ? '★ Favorito' : '☆ Favorito';
    return `<article class="card" data-title="${m.Title}">
      <div class="card-poster">🎬</div>
      <div class="card-body">
        <h3 class="card-title">${m.Title}</h3>
        <div class="meta">${m.Genres} • ${m.Year} • ${m.Language} • ★${m.Rating}</div>
        <div class="tags">${tags}</div>
        <div class="card-actions">
          <a class="action" href="${ytTrailerURL(m.Title)}" target="_blank" rel="noopener">Ver trailer</a>
          <button class="action fav" data-act="fav">${fav}</button>
          <button class="action action-danger" data-act="remove">Remover</button>
        </div>
      </div>
    </article>`;
  }).join('');
}

function renderPreview(){
  const preview = document.getElementById('preview');
  preview.innerHTML = renderCards(computeResults(state.prefs, 3));
}
function renderResults(){
  const qty = Math.max(1, Math.min(Number(state.prefs.qty||3), 5));
  state.results = computeResults(state.prefs, qty);
  document.getElementById('results').innerHTML = renderCards(state.results);
}
function renderFavs(){
  const favsEl = document.getElementById('favs');
  favsEl.innerHTML = state.favs.length
    ? state.favs.map(m=>`<article class="card"><div class="card-body"><h3 class="card-title">${m.Title}</h3><div class="meta">${m.Genres} • ${m.Year} • ${m.Language} • ★${m.Rating}</div><div class="card-actions"><a class="action" href="${ytTrailerURL(m.Title)}" target="_blank" rel="noopener">Ver trailer</a><button class="action action-danger" data-title="${m.Title}" data-act="remove-fav">Remover</button></div></div></article>`).join('')
    : '<p class="muted">Ainda não tens favoritos.</p>';
}

function setStep(n){
  state.step = Math.min(Math.max(n,1), state.totalSteps);
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  const active = document.querySelector(`.step[data-step="${state.step}"]`);
  if (active) active.classList.add('active');
  const bar = document.getElementById('progress-bar');
  bar.style.width = ((state.step-1)/(state.totalSteps))*100 + '%';
  // toggle buttons
  document.getElementById('prev').disabled = state.step === 1;
  document.getElementById('next').classList.toggle('hidden', state.step === state.totalSteps);
  document.getElementById('finish').classList.toggle('hidden', state.step !== state.totalSteps);
  renderPreview();
  saveProgress();
}
function saveProgress(){ localStorage.setItem('topscreen:prefs', JSON.stringify(state.prefs)); localStorage.setItem('topscreen:step', String(state.step)); }
function loadProgress(){
  try{
    const p = JSON.parse(localStorage.getItem('topscreen:prefs')||'null'); if (p) state.prefs = {...state.prefs, ...p};
    const s = Number(localStorage.getItem('topscreen:step')||1); state.step = s;
  }catch{}
}

function attachWizard(){
  const form = document.getElementById('wizard-form');
  // chips selection
  document.querySelectorAll('.chips').forEach(group=>{
    group.addEventListener('click', (e)=>{
      const btn = e.target.closest('.chip'); if(!btn) return;
      const name = group.dataset.name;
      group.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
      btn.classList.add('active');
      const value = btn.dataset.value !== undefined ? btn.dataset.value : btn.textContent.trim();
      state.prefs[name] = value ? value.toLowerCase() : '';
      renderPreview(); saveProgress();
    });
  });
  // selects
  form.addEventListener('change', (e)=>{
    const t = e.target;
    if (t.name) state.prefs[t.name] = t.value;
    renderPreview(); saveProgress();
  });
  // controls
  document.getElementById('next').addEventListener('click', ()=> setStep(state.step+1));
  document.getElementById('prev').addEventListener('click', ()=> setStep(state.step-1));
  document.getElementById('surprise').addEventListener('click', ()=>{
    const pick = arr => arr[Math.floor(Math.random()*arr.length)];
    const genres = ['ação','comédia','terror','drama','sci-fi','romance','animação','crime','aventura',''];
    const epochs = ['anos 70','anos 80','anos 90','2000s','2010s','recentes',''];
    const moods = ['leve','intenso','reflexivo',''];
    const langs = ['english','portuguese','spanish','french','german','japanese','korean','italian','danish','telugu',''];
    state.prefs.genre = pick(genres);
    state.prefs.epoch = pick(epochs);
    state.prefs.mood  = pick(moods);
    state.prefs.lang  = pick(langs);
    state.prefs.minRating = String([0,7,8,9][Math.floor(Math.random()*4)]);
    state.prefs.qty = String([3,5][Math.floor(Math.random()*2)]);
    // reflect on UI
    document.querySelectorAll('.chips').forEach(group=>{
      const name = group.dataset.name; group.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
      const target = Array.from(group.querySelectorAll('.chip')).find(c => (c.dataset.value||c.textContent.trim().toLowerCase()) === state.prefs[name]);
      if (target) target.classList.add('active');
    });
    form.querySelector('[name="minRating"]').value = state.prefs.minRating;
    form.querySelector('[name="qty"]').value = state.prefs.qty;
    renderPreview(); saveProgress();
  });
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    renderResults();
    document.getElementById('results-panel').scrollIntoView({behavior:'smooth'});
  });
}

function attachResults(){
  const resultsEl = document.getElementById('results');

  document.getElementById('save-all').addEventListener('click', ()=>{
    state.results.forEach(({m})=>{ if(!state.favs.some(f=>f.Title===m.Title)) state.favs.push(m); });
    saveFavs(); renderFavs();
  });
  document.getElementById('clear-all').addEventListener('click', ()=>{ state.results=[]; resultsEl.innerHTML=''; });

  resultsEl.addEventListener('click', (e)=>{
    const card = e.target.closest('.card'); if(!card) return;
    const title = card.dataset.title;
    const item = state.results.find(x=>x.m.Title===title);
    const act = e.target.closest('[data-act]')?.dataset.act;

    if (act === 'fav' && item){
      if (!state.favs.some(f=>f.Title===item.m.Title)) state.favs.push(item.m);
      saveFavs(); renderFavs();
      const btn = card.querySelector('[data-act="fav"]'); if (btn) btn.textContent = '★ Favorito';
    }
    if (act === 'remove'){
      card.remove();
      state.results = state.results.filter(x=>x.m.Title!==title);
    }
  });

  const favsEl = document.getElementById('favs');
  favsEl.addEventListener('click', (e)=>{
    const btn = e.target.closest('[data-act="remove-fav"]'); if(!btn) return;
    const title = btn.dataset.title;
    state.favs = state.favs.filter(f=>f.Title!==title);
    saveFavs(); renderFavs();
  });
}

(function init(){
  loadMovies().then(()=>{
    // init UI
    attachWizard();
    attachResults();
    renderFavs();
    renderPreview();
    // step state (after initial render to avoid flashing)
    const savedStep = Number(localStorage.getItem('topscreen:step')||1);
    setStep(savedStep);
  }).catch(err=>{
    console.error(err);
    document.getElementById('preview').innerHTML = '<p>Erro a carregar dados.</p>';
  });
})();