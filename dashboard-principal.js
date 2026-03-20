// dashboard-principal.js — StockFlow Pro v10.1
// Aba "Resumo": KPI cards, gráfico SVG top-5 categorias, lista atenção imediata.
// Exports: iniciarDashboard

import { carregarDados } from './storage.js';
import { mostrarToast }  from './toast.js';

// ── Helpers ──────────────────────────────────────────────────────
function _esc(s) {
    return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function _R(v) { return (v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }

function _counter(el, to, isMoeda) {
    const dur = 600, start = performance.now();
    (function step(now) {
        const t = Math.min((now-start)/dur, 1);
        const e = 1 - Math.pow(1-t, 3);
        el.textContent = isMoeda ? _R(to*e) : Math.round(to*e).toLocaleString('pt-BR');
        if (t < 1) requestAnimationFrame(step);
    })(performance.now());
}

function _kpis(itens) {
    const total    = itens.length;
    const alertas  = itens.filter(it => { const m=parseFloat(it.min??it.minimo)??0, q=parseFloat(it.q??it.quantidade)??0; return m>0&&q<m; }).length;
    const criticos = itens.filter(it => { const q=parseFloat(it.q??it.quantidade)??0, m=parseFloat(it.min??it.minimo)??0; return q<=0||(m>0&&q<=m*.1); }).length;
    const valor    = itens.reduce((s,it)=>{
        const q=parseFloat(it.q??it.quantidade)??0, p=parseFloat(it.preco??it.p)??0;
        return s+q*p;
    }, 0);
    return { total, alertas, criticos, valor };
}

function _categorias(itens) {
    const map = new Map();
    itens.forEach(it => {
        const cat = it.categoria || 'Geral';
        const v   = (parseFloat(it.q??it.quantidade)??0) * (parseFloat(it.preco??it.p)??0);
        map.set(cat, (map.get(cat)||0) + v);
    });
    return [...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
}

function _criticosLista(itens) {
    return itens.filter(it => {
        const q=parseFloat(it.q??it.quantidade)??0, m=parseFloat(it.min??it.minimo)??0;
        return q<=0||(m>0&&q<m);
    }).sort((a,b)=>{
        const qa=parseFloat(a.q??a.quantidade)??0, qb=parseFloat(b.q??b.quantidade)??0;
        const ma=parseFloat(a.min??a.minimo)??1,   mb=parseFloat(b.min??b.minimo)??1;
        return (qa/ma)-(qb/mb);
    }).slice(0,3);
}

function _svgBarras(cats) {
    if (!cats.length) return '<p style="color:var(--text-muted,#555570);text-align:center;font-size:.85rem;padding:1rem">Sem dados de valor</p>';
    const max = cats[0][1]||1;
    const H   = cats.length*38+16;
    const COR = ['#0A84FF','#30D158','#FF9F0A','#FF453A','#BF5AF2'];
    const bars = cats.map(([cat,val],i)=>{
        const pct = (val/max)*100;
        const y   = 8+i*38;
        const lbl = cat.length>16 ? cat.slice(0,14)+'…' : cat;
        return `<g>
          <text x="0" y="${y+13}" fill="var(--text-soft,#8e8ea0)" font-size="11" font-family="-apple-system,sans-serif">${_esc(lbl)}</text>
          <rect x="108" y="${y}" width="0" height="18" rx="4" fill="${COR[i%5]}">
            <animate attributeName="width" from="0" to="${pct}%" dur=".6s" fill="freeze" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0 1"/>
          </rect>
          <text x="${108+pct*1.32+4}" y="${y+13}" fill="${COR[i%5]}" font-size="10" font-weight="600" font-family="-apple-system,sans-serif">${_R(val)}</text>
        </g>`;
    }).join('');
    return `<svg viewBox="0 0 340 ${H}" style="width:100%;min-width:260px;overflow:visible" role="img" aria-label="Top categorias">${bars}</svg>`;
}

function _htmlAtencao(lista) {
    if (!lista.length) return `<div class="dash-av"><span>✅</span> Todos os itens dentro dos limites!</div>`;
    return lista.map(it=>{
        const q=parseFloat(it.q??it.quantidade)??0, m=parseFloat(it.min??it.minimo)??0;
        const st=q<=0?'Zerado':`${q} ${it.u||it.unidade||'un'} (mín: ${m})`;
        const id=_esc(it.id||it.n||it.nome||'');
        return `<div class="dash-ai${q<=0?' dash-ai--crit':''}">
            <div class="dash-ai-inf"><span class="dash-ai-nome">${_esc(it.n||it.nome||'')}</span><span class="dash-ai-st">${_esc(st)}</span></div>
            <button class="dash-ai-btn" data-nom="${_esc(it.n||it.nome||'')}" type="button">Repor</button>
        </div>`;
    }).join('');
}

function _render() {
    const el = document.getElementById('dash-container');
    if (!el) return;
    const itens = carregarDados() || [];
    const { total, alertas, criticos, valor } = _kpis(itens);
    const cats   = _categorias(itens);
    const lista  = _criticosLista(itens);

    el.innerHTML = `
    <div class="dash-grid">
        <div class="dash-kpi"><span class="dash-kpi-ico">📦</span><span class="dash-kpi-v" id="dk-tot">0</span><span class="dash-kpi-l">Itens</span></div>
        <div class="dash-kpi${alertas>0?' dash-kpi--red':''}"><span class="dash-kpi-ico">⚠️</span><span class="dash-kpi-v${alertas>0?' dash-kpi-v--red':''}" id="dk-al">0</span><span class="dash-kpi-l">Alertas</span></div>
        <div class="dash-kpi${criticos>0?' dash-kpi--red':''}"><span class="dash-kpi-ico">🚨</span><span class="dash-kpi-v${criticos>0?' dash-kpi-v--red':''}" id="dk-cr">0</span><span class="dash-kpi-l">Críticos</span></div>
        <div class="dash-kpi"><span class="dash-kpi-ico">💰</span><span class="dash-kpi-v" id="dk-vl">${_R(0)}</span><span class="dash-kpi-l">Valor est.</span></div>
    </div>
    <div class="dash-card">
        <h3 class="dash-card-t">📊 Top categorias por valor</h3>
        <div style="overflow-x:auto;-webkit-overflow-scrolling:touch">${_svgBarras(cats)}</div>
    </div>
    <div class="dash-card">
        <h3 class="dash-card-t">🔴 Atenção imediata</h3>
        <div id="dash-at">${_htmlAtencao(lista)}</div>
    </div>`;

    // Animate counters
    requestAnimationFrame(() => {
        _counter(document.getElementById('dk-tot'), total,    false);
        _counter(document.getElementById('dk-al'),  alertas,  false);
        _counter(document.getElementById('dk-cr'),  criticos, false);
        _counter(document.getElementById('dk-vl'),  valor,    true);
    });

    // Repor button
    el.querySelector('#dash-at')?.addEventListener('click', e => {
        const btn = e.target.closest('.dash-ai-btn');
        if (!btn) return;
        const nom = btn.dataset.nom;
        document.querySelector('.nav-tab[data-tab="estoque"]')?.click();
        mostrarToast(`Repondo: ${nom}`, 'info');
        setTimeout(() => {
            const tr = [...document.querySelectorAll('#lista-itens-container .nome-prod')]
                .find(s => s.textContent.trim() === nom)?.closest('tr');
            if (tr) { tr.scrollIntoView({ behavior:'smooth', block:'center' }); tr.classList.add('dash-hl'); setTimeout(()=>tr.classList.remove('dash-hl'),2000); }
        }, 350);
    });
}

function _css() {
    if (document.getElementById('dash-css')) return;
    const s = document.createElement('style');
    s.id = 'dash-css';
    s.textContent = `
#resumo-section { padding: 1rem .75rem 2rem; }
#dash-container { display:flex; flex-direction:column; gap:.875rem; max-width:800px; margin:0 auto; }
.dash-grid { display:grid; grid-template-columns:1fr 1fr; gap:.625rem; }
@media(min-width:600px){ .dash-grid{ grid-template-columns:repeat(4,1fr); } }
.dash-kpi { background:var(--surface,#16162a); border-radius:14px; padding:.875rem; display:flex; flex-direction:column; gap:.2rem; border:1.5px solid transparent; transition:transform 150ms,box-shadow 150ms; }
.dash-kpi:hover { transform:translateY(-2px); box-shadow:var(--shadow-md,0 6px 20px rgba(0,0,0,.3)); }
.dash-kpi--red { border-color:rgba(255,69,58,.35); background:rgba(255,69,58,.07); }
.dash-kpi-ico { font-size:1.3rem; }
.dash-kpi-v { font-size:clamp(1.1rem,4vw,1.55rem); font-weight:700; color:var(--text,#f0f0f7); letter-spacing:-.02em; line-height:1; }
.dash-kpi-v--red { color:#FF453A; }
.dash-kpi-l { font-size:.68rem; color:var(--text-soft,#8e8ea0); font-weight:600; text-transform:uppercase; letter-spacing:.05em; }
.dash-card { background:var(--surface,#16162a); border-radius:14px; padding:.875rem; }
.dash-card-t { font-size:.78rem; font-weight:600; color:var(--text-soft,#8e8ea0); text-transform:uppercase; letter-spacing:.06em; margin:0 0 .875rem; }
.dash-ai { display:flex; align-items:center; justify-content:space-between; gap:.625rem; padding:.625rem .75rem; background:var(--surface-2,#1e1e30); border-radius:10px; border-left:3px solid #FF9F0A; margin-bottom:.5rem; }
.dash-ai:last-child { margin-bottom:0; }
.dash-ai--crit { border-left-color:#FF453A; }
.dash-ai-inf { display:flex; flex-direction:column; gap:.1rem; min-width:0; }
.dash-ai-nome { font-size:.87rem; font-weight:600; color:var(--text,#f0f0f7); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.dash-ai-st { font-size:.74rem; color:var(--text-soft,#8e8ea0); }
.dash-ai-btn { flex-shrink:0; padding:.4rem .8rem; border-radius:7px; border:none; background:var(--accent-primary,#0A84FF); color:#fff; font-size:.77rem; font-weight:600; cursor:pointer; touch-action:manipulation; font-family:inherit; transition:opacity 130ms; }
.dash-ai-btn:active { opacity:.75; }
.dash-av { display:flex; align-items:center; gap:.625rem; color:var(--text-soft,#8e8ea0); font-size:.85rem; justify-content:center; padding:.75rem; }
.dash-hl { animation:dashHL 2s ease forwards; }
@keyframes dashHL { 0%,20%{background:rgba(10,132,255,.18)} 100%{background:transparent} }
body.theme-arctic .dash-kpi,body.light-mode .dash-kpi,
body.theme-arctic .dash-card,body.light-mode .dash-card { background:#fff; box-shadow:0 2px 10px rgba(0,0,0,.07); }
body.theme-arctic .dash-ai,body.light-mode .dash-ai { background:#f0f4fa; }
body.theme-forest .dash-kpi,body.theme-forest .dash-card { background:#152b1e; }
body.theme-forest .dash-ai { background:#0e1f16; }
`;
    document.head.appendChild(s);
}

export function iniciarDashboard() {
    _css();
    _render();
    document.addEventListener('tabChanged', e => { if (e.detail?.tab==='resumo') _render(); });
    document.addEventListener('sf:dados-recarregados', () => {
        if (document.getElementById('resumo-section')?.classList.contains('active')) _render();
    });
}
