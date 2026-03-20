// relatorio.js — StockFlow Pro v10.1
// Relatório Mensal P&L: cruza Estoque com Ficha Técnica.
// Exports: iniciarRelatorio

import { carregarDados } from './storage.js';
import { mostrarToast }  from './toast.js';
import { darFeedback }   from './utils.js';

const LS_RECEITAS = 'ft_receitas';
const LS_GASTOS   = 'ft_gastos';
const LS_HIST     = 'sf_rel_hist_v1';

function _esc(s){ return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function _R(v){ return (v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function _P(v){ return ((v||0).toFixed(1)).replace('.',',')+' %'; }
function _ft(key){ try{ return Object.values(JSON.parse(localStorage.getItem(key)||'{}')??{}); }catch{ return []; } }

function _calcular(ano,mes){
    const recs  = _ft(LS_RECEITAS).filter(r=>r.ativo!==false);
    const gastos= _ft(LS_GASTOS);
    const itens = carregarDados()||[];

    let recEst=0;
    const recDet=recs.map(r=>{
        const preco =(parseFloat(r.preco_venda)||parseFloat(r.custo_total||0)*3);
        const prod  = parseFloat(r.producao_estimada)||0;
        const rec   = preco*prod;
        const cmv   = (parseFloat(r.custo_total)||0)*prod;
        recEst+=rec;
        return{nome:r.nome||'Sem nome',preco,prod,rec,cmv};
    });
    const cmvTotal= recDet.reduce((s,r)=>s+r.cmv,0);
    const cmvPct  = recEst>0?(cmvTotal/recEst)*100:0;
    const cf      = gastos.filter(g=>g.tipo==='fixo'||!g.tipo)
                          .reduce((s,g)=>s+(parseFloat(g.valor)||0)*(g.recorrencia==='anual'?1/12:1),0);
    const lucro   = recEst-cmvTotal-cf;
    const margem  = recEst>0?(lucro/recEst)*100:0;
    const valEst  = itens.reduce((s,it)=>s+(parseFloat(it.q??it.quantidade)||0)*(parseFloat(it.preco)||0),0);
    return{recEst,cmvTotal,cmvPct,cf,lucro,margem,valEst,recDet,gastos};
}

function _salvarHist(ano,mes,d){
    try{const h=JSON.parse(localStorage.getItem(LS_HIST)||'{}');h[`${ano}-${String(mes).padStart(2,'0')}`]={recEst:d.recEst,cmvTotal:d.cmvTotal,cf:d.cf,lucro:d.lucro,margem:d.margem};localStorage.setItem(LS_HIST,JSON.stringify(h));}catch{}
}
function _lerHist(ano,mes){
    try{const h=JSON.parse(localStorage.getItem(LS_HIST)||'{}');const d=new Date(ano,mes-2,1);return h[`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`]||null;}catch{return null;}
}

function _sem(pct){ return pct>=30?{cor:'#30D158',label:'Saudável',ico:'🟢'}:pct>=15?{cor:'#FF9F0A',label:'Atenção',ico:'🟡'}:{cor:'#FF453A',label:'Crítico',ico:'🔴'}; }

function _donut(cmv,cf,lucro){
    const tot=cmv+cf+Math.max(0,lucro); if(tot<=0) return '<p style="text-align:center;color:var(--text-muted,#555570);font-size:.82rem">Sem dados</p>';
    const R=58,CX=78,CY=78,SW=20,circ=2*Math.PI*R;
    const segs=[{v:cmv,c:'#FF453A',l:'CMV'},{v:cf,c:'#FF9F0A',l:'Fixos'},{v:Math.max(0,lucro),c:'#30D158',l:'Lucro'}].filter(s=>s.v>0);
    let off=0;
    const arcos=segs.map(s=>{const da=(s.v/tot)*circ,arc=`<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${s.c}" stroke-width="${SW}" stroke-dasharray="${da.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-off+circ/4).toFixed(2)}" transform="rotate(-90 ${CX} ${CY})"/>`;off+=da;return arc;}).join('');
    const pL=lucro>0?((lucro/tot)*100).toFixed(0):'0';
    const leg=segs.map(s=>`<div class="rel-leg-r"><span class="rel-leg-d" style="background:${s.c}"></span><span class="rel-leg-l">${_esc(s.l)}</span><span class="rel-leg-v">${_R(s.v)}</span></div>`).join('');
    return`<div class="rel-donut"><svg width="156" height="156" viewBox="0 0 156 156" role="img" aria-label="Distribuição resultado">
        <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--surface-2,#1e1e30)" stroke-width="${SW}"/>
        ${arcos}
        <text x="${CX}" y="${CY-7}" text-anchor="middle" fill="var(--text,#f0f0f7)" font-size="14" font-weight="700" font-family="-apple-system,sans-serif">${pL}%</text>
        <text x="${CX}" y="${CY+9}" text-anchor="middle" fill="var(--text-soft,#8e8ea0)" font-size="10" font-family="-apple-system,sans-serif">lucro</text>
    </svg><div class="rel-leg">${leg}</div></div>`;
}

function _comp(cur,prev){
    if(!prev) return '';
    const dl=(campo,inv=false)=>{const d=(cur[campo]||0)-(prev[campo]||0);const s=d>=0?'+':'';const c=inv?(d<=0?'#30D158':'#FF453A'):(d>=0?'#30D158':'#FF453A');const v=campo==='margem'?s+d.toFixed(1)+'pp':s+_R(d);return`<span style="color:${c};font-size:.78rem;font-weight:600">${v}</span>`;};
    return`<div class="rel-card"><h3 class="rel-card-t">📅 vs. mês anterior</h3>
    ${[['recEst','Receita'],['cmvTotal','CMV',true],['cf','Fixos',true],['lucro','Lucro'],['margem','Margem']].map(([k,l,inv])=>`<div class="rel-comp-r"><span>${l}</span>${dl(k,inv)}</div>`).join('')}</div>`;
}

function _exportPDF(ano,mes,d){
    const nm=new Date(ano,mes-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    const sem=_sem(d.margem);
    const html=`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>P&L — ${_esc(nm)}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif;font-size:13px;color:#1a1a2e;padding:32px}h1{font-size:20px;font-weight:700;margin-bottom:4px}.sub{color:#888;font-size:12px;margin-bottom:22px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:22px}.kpi{border:1px solid #e0e0e8;border-radius:9px;padding:12px}.kpi-v{font-size:16px;font-weight:700;margin-bottom:2px}.kpi-l{font-size:11px;color:#888;text-transform:uppercase}.t{font-size:13px;font-weight:600;margin:18px 0 8px}table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px}th{background:#f0f4fa;padding:7px 9px;text-align:left;font-size:11px;text-transform:uppercase}td{padding:7px 9px;border-bottom:1px solid #eee}.foot{margin-top:28px;color:#aaa;font-size:11px;text-align:center}</style>
</head><body>
<h1>Relatório P&L — ${_esc(nm)}</h1>
<p class="sub">Gerado ${new Date().toLocaleDateString('pt-BR')} · StockFlow Pro v10.1</p>
<div class="kpis">
<div class="kpi"><div class="kpi-v">${_R(d.recEst)}</div><div class="kpi-l">Receita est.</div></div>
<div class="kpi"><div class="kpi-v" style="color:#FF453A">${_P(d.cmvPct)}</div><div class="kpi-l">CMV %</div></div>
<div class="kpi"><div class="kpi-v" style="color:${sem.cor}">${_P(d.margem)}</div><div class="kpi-l">Margem ${sem.ico}</div></div>
<div class="kpi"><div class="kpi-v" style="color:${d.lucro>=0?'#30D158':'#FF453A'}">${_R(d.lucro)}</div><div class="kpi-l">Lucro</div></div>
</div>
<p class="t">Receitas</p>
<table><thead><tr><th>Nome</th><th>Preço</th><th>Produção</th><th>Receita</th><th>CMV</th></tr></thead><tbody>
${d.recDet.map(r=>`<tr><td>${_esc(r.nome)}</td><td>${_R(r.preco)}</td><td>${r.prod||'—'}</td><td>${_R(r.rec)}</td><td>${_R(r.cmv)}</td></tr>`).join('')||'<tr><td colspan="5" style="color:#aaa">Sem receitas cadastradas</td></tr>'}
<tr style="font-weight:700"><td colspan="3">Total</td><td>${_R(d.recEst)}</td><td>${_R(d.cmvTotal)}</td></tr>
</tbody></table>
<p class="t">Resultado</p>
<table><tbody>
<tr><td>Receita estimada</td><td>${_R(d.recEst)}</td></tr>
<tr><td>(−) CMV</td><td style="color:#FF453A">${_R(d.cmvTotal)}</td></tr>
<tr><td>(−) Custos fixos</td><td style="color:#FF9F0A">${_R(d.cf)}</td></tr>
<tr style="font-weight:700"><td>= Lucro</td><td style="color:${d.lucro>=0?'#30D158':'#FF453A'}">${_R(d.lucro)}</td></tr>
<tr><td>Margem</td><td>${_P(d.margem)}</td></tr>
</tbody></table>
<p class="foot">StockFlow Pro v10.1</p></body></html>`;
    const b=new Blob([html],{type:'text/html;charset=utf-8'});
    const u=URL.createObjectURL(b);
    const w=window.open(u,'_blank');
    if(w){w.onload=()=>{w.print();URL.revokeObjectURL(u);};}
    else{const a=document.createElement('a');a.href=u;a.download=`pl-${ano}-${String(mes).padStart(2,'0')}.html`;a.click();URL.revokeObjectURL(u);}
    mostrarToast('Relatório aberto para impressão/PDF','sucesso');
}

function _css(){
    if(document.getElementById('rel-css')) return;
    const s=document.createElement('style');s.id='rel-css';
    s.textContent=`
#relatorio-section{padding:.875rem .75rem 2rem;}
.rel-wrap{display:flex;flex-direction:column;gap:.875rem;max-width:720px;margin:0 auto;}
.rel-hdr{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;}
.rel-ttl{font-size:1rem;font-weight:700;color:var(--text,#f0f0f7);margin:0;}
.rel-nav{display:flex;align-items:center;gap:.4rem;}
.rel-nav-btn{width:32px;height:32px;border-radius:8px;background:var(--surface-2,#1e1e30);border:none;color:var(--text,#f0f0f7);font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;touch-action:manipulation;font-family:inherit;transition:background 130ms;}
.rel-nav-btn:hover{background:var(--surface-3,#2a2a3e);}
.rel-nav-lbl{font-size:.88rem;font-weight:600;color:var(--text,#f0f0f7);min-width:110px;text-align:center;}
.rel-pdf{display:flex;align-items:center;gap:.35rem;background:var(--surface-2,#1e1e30);border:none;border-radius:9px;padding:.45rem .8rem;color:var(--accent-primary,#0A84FF);font-size:.8rem;font-weight:600;cursor:pointer;touch-action:manipulation;font-family:inherit;transition:opacity 130ms;}
.rel-pdf:active{opacity:.75;}
.rel-kgrid{display:grid;grid-template-columns:1fr 1fr;gap:.625rem;}
@media(min-width:520px){.rel-kgrid{grid-template-columns:repeat(4,1fr);}}
.rel-kpi{background:var(--surface,#16162a);border-radius:13px;padding:.8rem;border:1.5px solid transparent;}
.rel-kpi-v{font-size:clamp(1.05rem,3.5vw,1.4rem);font-weight:700;color:var(--text,#f0f0f7);letter-spacing:-.02em;margin-bottom:.2rem;}
.rel-kpi-l{font-size:.68rem;color:var(--text-soft,#8e8ea0);font-weight:600;text-transform:uppercase;letter-spacing:.05em;}
.rel-kpi-sem{display:inline-flex;align-items:center;gap:.2rem;font-size:.65rem;font-weight:700;border-radius:99px;padding:.1rem .4rem;margin-top:.2rem;}
.rel-card{background:var(--surface,#16162a);border-radius:13px;padding:.875rem;}
.rel-card-t{font-size:.76rem;font-weight:600;color:var(--text-soft,#8e8ea0);text-transform:uppercase;letter-spacing:.06em;margin:0 0 .75rem;}
.rel-pl-r{display:flex;justify-content:space-between;align-items:center;padding:.45rem 0;border-bottom:1px solid var(--border,rgba(255,255,255,.06));font-size:.83rem;}
.rel-pl-r:last-child{border:none;}
.rel-pl-r.tot{font-weight:700;padding-top:.65rem;margin-top:.2rem;border-top:2px solid var(--border,rgba(255,255,255,.1));}
.rel-pl-l{color:var(--text-soft,#8e8ea0);}
.rel-pl-v{font-weight:600;color:var(--text,#f0f0f7);}
.rel-donut{display:flex;align-items:center;gap:1rem;flex-wrap:wrap;justify-content:center;}
.rel-leg{display:flex;flex-direction:column;gap:.4rem;}
.rel-leg-r{display:flex;align-items:center;gap:.4rem;font-size:.8rem;}
.rel-leg-d{width:10px;height:10px;border-radius:99px;flex-shrink:0;}
.rel-leg-l{color:var(--text-soft,#8e8ea0);flex:1;}
.rel-leg-v{font-weight:600;color:var(--text,#f0f0f7);}
.rel-comp-r{display:flex;justify-content:space-between;align-items:center;padding:.38rem 0;border-bottom:1px solid var(--border,rgba(255,255,255,.06));font-size:.82rem;}
.rel-comp-r:last-child{border:none;}
.rel-comp-r span:first-child{color:var(--text-soft,#8e8ea0);}
.rel-tscroll{overflow-x:auto;-webkit-overflow-scrolling:touch;}
.rel-tbl{width:100%;min-width:340px;border-collapse:collapse;font-size:.78rem;}
.rel-th{background:var(--surface-2,#1e1e30);color:var(--text-soft,#8e8ea0);padding:.45rem .55rem;text-align:left;font-size:.68rem;font-weight:600;text-transform:uppercase;white-space:nowrap;}
.rel-td{padding:.45rem .55rem;color:var(--text,#f0f0f7);border-bottom:1px solid var(--border,rgba(255,255,255,.06));}
.rel-empty{text-align:center;padding:2rem 1rem;color:var(--text-soft,#8e8ea0);font-size:.88rem;display:flex;flex-direction:column;align-items:center;gap:.5rem;}
.rel-empty strong{color:var(--text,#f0f0f7);}
body.theme-arctic .rel-kpi,body.light-mode .rel-kpi,
body.theme-arctic .rel-card,body.light-mode .rel-card{background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.07);}
body.theme-arctic .rel-nav-btn,body.light-mode .rel-nav-btn{background:#e8ecf4;color:#1a1a2e;}
body.theme-arctic .rel-pdf,body.light-mode .rel-pdf{background:#e8ecf4;}
body.theme-arctic .rel-th,body.light-mode .rel-th{background:#e8ecf4;}
body.theme-arctic .rel-td,body.light-mode .rel-td{background:#fff;color:#1a1a2e;border-color:#dde3f0;}
body.theme-forest .rel-kpi,body.theme-forest .rel-card{background:#152b1e;}
body.theme-forest .rel-th{background:#0e1f16;}
body.theme-forest .rel-td{background:#152b1e;}
`;
    document.head.appendChild(s);
}

let _ano=new Date().getFullYear(), _mes=new Date().getMonth()+1;

function _nomeMes(a,m){ return new Date(a,m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}); }

function _renderRel(){
    const cont=document.getElementById('rel-container'); if(!cont) return;
    const d=_calcular(_ano,_mes);
    const prev=_lerHist(_ano,_mes);
    const sem=_sem(d.margem);
    _salvarHist(_ano,_mes,d);
    const temDados=d.recDet.length||d.gastos.length||(carregarDados()||[]).length;
    if(!temDados){cont.innerHTML=`<div class="rel-empty"><span style="font-size:2.5rem">📊</span><strong>Nenhum dado</strong><span>Cadastre produtos e receitas na Ficha Técnica.</span></div>`;return;}
    cont.innerHTML=`
    <div class="rel-kgrid">
        <div class="rel-kpi"><div class="rel-kpi-v">${_R(d.recEst)}</div><div class="rel-kpi-l">Receita est.</div></div>
        <div class="rel-kpi" style="border-color:rgba(255,69,58,.3)"><div class="rel-kpi-v" style="color:#FF453A">${_P(d.cmvPct)}</div><div class="rel-kpi-l">CMV %</div></div>
        <div class="rel-kpi"><div class="rel-kpi-v" style="color:${sem.cor}">${_P(d.margem)}</div><div class="rel-kpi-l">Margem</div><div class="rel-kpi-sem" style="background:${sem.cor}20;color:${sem.cor}">${sem.ico} ${sem.label}</div></div>
        <div class="rel-kpi" style="border-color:${d.lucro>=0?'rgba(48,209,88,.3)':'rgba(255,69,58,.3)'}"><div class="rel-kpi-v" style="color:${d.lucro>=0?'#30D158':'#FF453A'}">${_R(d.lucro)}</div><div class="rel-kpi-l">Lucro</div></div>
    </div>
    <div class="rel-card">
        <h3 class="rel-card-t">💰 Resultado</h3>
        <div class="rel-pl-r"><span class="rel-pl-l">Receita estimada</span><span class="rel-pl-v">${_R(d.recEst)}</span></div>
        <div class="rel-pl-r"><span class="rel-pl-l">(−) CMV</span><span class="rel-pl-v" style="color:#FF453A">${_R(d.cmvTotal)}</span></div>
        <div class="rel-pl-r"><span class="rel-pl-l">(−) Custos fixos</span><span class="rel-pl-v" style="color:#FF9F0A">${_R(d.cf)}</span></div>
        <div class="rel-pl-r tot"><span class="rel-pl-l">= Lucro</span><span class="rel-pl-v" style="color:${d.lucro>=0?'#30D158':'#FF453A'}">${_R(d.lucro)}</span></div>
    </div>
    <div class="rel-card"><h3 class="rel-card-t">🍩 Distribuição</h3>${_donut(d.cmvTotal,d.cf,d.lucro)}</div>
    ${d.recDet.length?`<div class="rel-card"><h3 class="rel-card-t">🍕 Receitas</h3><div class="rel-tscroll"><table class="rel-tbl"><thead><tr>
        <th class="rel-th">Nome</th><th class="rel-th">Preço</th><th class="rel-th">Prod.</th><th class="rel-th">Receita</th><th class="rel-th">CMV</th>
    </tr></thead><tbody>${d.recDet.map(r=>`<tr><td class="rel-td">${_esc(r.nome)}</td><td class="rel-td">${_R(r.preco)}</td><td class="rel-td">${r.prod||'—'}</td><td class="rel-td">${_R(r.rec)}</td><td class="rel-td" style="color:#FF453A">${_R(r.cmv)}</td></tr>`).join('')}</tbody></table></div></div>`:''}
    ${_comp(d,prev)}`;
}

function _atualizarLbl(){
    const el=document.getElementById('rel-nav-lbl'); if(!el) return;
    el.textContent=_nomeMes(_ano,_mes).replace(/^\w/,c=>c.toUpperCase());
}

export function iniciarRelatorio(){
    _css();
    document.addEventListener('tabChanged',e=>{ if(e.detail?.tab==='relatorio'){_atualizarLbl();_renderRel();} });
    document.addEventListener('sf:dados-recarregados',()=>{ if(document.getElementById('relatorio-section')?.classList.contains('active')) _renderRel(); });
    document.addEventListener('click',e=>{
        if(e.target.closest('#rel-prev')){ darFeedback('light');_mes--;if(_mes<1){_mes=12;_ano--;}_atualizarLbl();_renderRel(); }
        if(e.target.closest('#rel-next')){ darFeedback('light');_mes++;if(_mes>12){_mes=1;_ano++;}_atualizarLbl();_renderRel(); }
        if(e.target.closest('#rel-pdf')){ darFeedback('medium');_exportPDF(_ano,_mes,_calcular(_ano,_mes)); }
        // Sidebar click
        if(e.target.closest('[data-sidebar-id="relatorios"]')){
            setTimeout(()=>document.querySelector('.nav-tab[data-tab="relatorio"]')?.click(),80);
        }
    });
}
