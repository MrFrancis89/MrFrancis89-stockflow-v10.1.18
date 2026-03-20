// comparador.js — StockFlow Pro v10.1
// Comparador de preços entre fornecedores para ingredientes do estoque.
// Exports: iniciarComparador

import { carregarDados, salvarDados } from './storage.js';
import { mostrarToast }               from './toast.js';
import { darFeedback }                from './utils.js';

const COMP_KEY = 'sf_comparador_v1';
const MAX_F    = 4;
const UND = { g:{b:'g',f:1}, kg:{b:'g',f:1000}, ml:{b:'ml',f:1}, L:{b:'ml',f:1000}, un:{b:'un',f:1}, uni:{b:'un',f:1}, pct:{b:'un',f:1}, cx:{b:'un',f:1}, bld:{b:'un',f:1}, crt:{b:'un',f:1}, frd:{b:'un',f:1}, rl:{b:'un',f:1} };

function _esc(s){ return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function _R(v){ return (v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function _debounce(fn,ms){ let t; return(...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; }

function _loadComp(){ try{ return JSON.parse(localStorage.getItem(COMP_KEY)||'{}'); }catch{ return {}; } }
function _saveComp(d){ try{ localStorage.setItem(COMP_KEY,JSON.stringify(d)); }catch{} }

function _custo(preco,qtd,und){
    const p=parseFloat(String(preco).replace(',','.'))||0;
    const q=parseFloat(String(qtd).replace(',','.'))||0;
    if(!q) return null;
    const u=UND[und]||UND.un;
    return { custo:p/(q*u.f), base:u.b };
}

let _item=null, _fornec=[];

function _novo(){ return {nome:'',preco:'',qtd:'',und:'g'}; }

function _css(){
    if(document.getElementById('comp-css')) return;
    const s=document.createElement('style'); s.id='comp-css';
    s.textContent=`
#comp-root{padding:.875rem .875rem 1.5rem;max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:1rem;}
.comp-title{font-size:1.05rem;font-weight:700;color:var(--text,#f0f0f7);margin:0;}
.comp-sub{font-size:.83rem;color:var(--text-soft,#8e8ea0);margin:-.5rem 0 0;}
.comp-lbl{display:block;font-size:.72rem;font-weight:600;color:var(--text-soft,#8e8ea0);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.35rem;}
.comp-row{display:flex;gap:.4rem;}
.comp-inp{background:var(--surface,#16162a);border:1.5px solid var(--border,rgba(255,255,255,.1));border-radius:10px;padding:.65rem .875rem;font-size:16px;color:var(--text,#f0f0f7);outline:none;width:100%;box-sizing:border-box;font-family:inherit;-webkit-appearance:none;transition:border-color 150ms;}
.comp-inp:focus{border-color:var(--accent-primary,#0A84FF);}
.comp-inp::placeholder{color:var(--text-muted,#555570);}
.comp-sel{background:var(--surface,#16162a);border:1.5px solid var(--border,rgba(255,255,255,.1));border-radius:10px;padding:.65rem .4rem;font-size:16px;color:var(--text,#f0f0f7);outline:none;font-family:inherit;min-width:58px;flex-shrink:0;}
.comp-btn-p{background:var(--accent-primary,#0A84FF);color:#fff;border:none;border-radius:10px;padding:.65rem 1rem;font-size:.88rem;font-weight:600;cursor:pointer;white-space:nowrap;touch-action:manipulation;font-family:inherit;flex-shrink:0;transition:opacity 130ms;}
.comp-btn-p:active{opacity:.8;}
.comp-btn-g{background:var(--surface-2,#1e1e30);color:var(--accent-primary,#0A84FF);border:none;border-radius:10px;padding:.5rem .875rem;font-size:.82rem;font-weight:600;cursor:pointer;touch-action:manipulation;font-family:inherit;transition:opacity 130ms;}
.comp-btn-g:active{opacity:.8;}
.comp-chip{display:inline-flex;align-items:center;gap:.4rem;background:rgba(10,132,255,.1);border:1.5px solid rgba(10,132,255,.28);border-radius:99px;padding:.3rem .65rem .3rem .45rem;margin-top:.4rem;}
.comp-chip-n{font-size:.84rem;font-weight:600;color:var(--accent-primary,#0A84FF);}
.comp-chip-x{background:none;border:none;color:var(--text-muted,#555570);cursor:pointer;font-size:.72rem;padding:0;font-family:inherit;}
.comp-fhdr{display:flex;justify-content:space-between;align-items:center;}
.comp-fnum{font-size:.72rem;font-weight:600;color:var(--text-soft,#8e8ea0);text-transform:uppercase;letter-spacing:.05em;}
.comp-frem{background:none;border:none;color:var(--text-muted,#555570);cursor:pointer;font-size:.85rem;padding:.1rem .3rem;border-radius:5px;font-family:inherit;transition:color 130ms,background 130ms;}
.comp-frem:hover{color:#FF453A;background:rgba(255,69,58,.1);}
.comp-fcard{background:var(--surface,#16162a);border-radius:13px;padding:.75rem .875rem;display:flex;flex-direction:column;gap:.5rem;}
.comp-fgrid{display:grid;grid-template-columns:1fr 1fr;gap:.4rem;}
.comp-finp-nome{grid-column:1/-1;}
.comp-femb{display:flex;gap:.35rem;grid-column:1/-1;}
.comp-femb .comp-inp{flex:1;}
.comp-fhrow{display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem;}
.comp-fhrow-t{font-size:.87rem;font-weight:600;color:var(--text,#f0f0f7);margin:0;}
.comp-tscroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:11px;}
.comp-table{width:100%;min-width:360px;border-collapse:collapse;font-size:.8rem;}
.comp-th{background:var(--surface-2,#1e1e30);color:var(--text-soft,#8e8ea0);padding:.5rem .6rem;text-align:left;font-size:.7rem;font-weight:600;text-transform:uppercase;white-space:nowrap;}
.comp-td{padding:.55rem .6rem;color:var(--text,#f0f0f7);border-bottom:1px solid var(--border,rgba(255,255,255,.06));background:var(--surface,#16162a);}
tr.comp-best .comp-td{background:rgba(48,209,88,.07);}
tr.comp-best .comp-td-base{color:#30D158;font-weight:700;}
.comp-badge{background:rgba(48,209,88,.14);color:#30D158;border-radius:99px;padding:.1rem .4rem;font-size:.68rem;font-weight:700;margin-left:.3rem;white-space:nowrap;}
.comp-usar{background:rgba(10,132,255,.11);color:var(--accent-primary,#0A84FF);border:none;border-radius:7px;padding:.28rem .6rem;font-size:.75rem;font-weight:600;cursor:pointer;touch-action:manipulation;font-family:inherit;transition:opacity 130ms;}
.comp-usar:active{opacity:.7;}
body.theme-arctic .comp-inp,body.light-mode .comp-inp{background:#f0f4fa;border-color:#c8d0e4;color:#1a1a2e;}
body.theme-arctic .comp-sel,body.light-mode .comp-sel{background:#f0f4fa;border-color:#c8d0e4;color:#1a1a2e;}
body.theme-arctic .comp-fcard,body.light-mode .comp-fcard{background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.07);}
body.theme-arctic .comp-btn-g,body.light-mode .comp-btn-g{background:#e8ecf4;}
body.theme-arctic .comp-th,body.light-mode .comp-th{background:#e8ecf4;}
body.theme-arctic .comp-td,body.light-mode .comp-td{background:#fff;border-color:#dde3f0;color:#1a1a2e;}
body.theme-forest .comp-fcard{background:#152b1e;}
body.theme-forest .comp-inp,.theme-forest .comp-sel{background:#0e1f16;}
body.theme-forest .comp-th{background:#0e1f16;}
body.theme-forest .comp-td{background:#152b1e;}
`;
    document.head.appendChild(s);
}

function _renderResultado(){
    const el=document.getElementById('comp-res'); if(!el) return;
    const vals=_fornec.map((f,i)=>{
        const c=_custo(f.preco,f.qtd,f.und);
        return c&&f.nome?.trim()?{i,f,...c}:null;
    }).filter(Boolean);
    if(vals.length<2){el.innerHTML='';return;}
    const best=vals.reduce((m,r)=>r.custo<m.custo?r:m,vals[0]);
    const rows=vals.map(r=>`<tr class="${r.i===best.i?'comp-best':''}">
        <td class="comp-td">${_esc(r.f.nome)}</td>
        <td class="comp-td">${_R(parseFloat(String(r.f.preco).replace(',','.'))||0)}</td>
        <td class="comp-td">${_esc(String(r.f.qtd))} ${_esc(r.f.und)}</td>
        <td class="comp-td comp-td-base">${_R(r.custo)}/${r.base}${r.i===best.i?'<span class="comp-badge">✓ Melhor</span>':''}</td>
        ${_item?`<td class="comp-td"><button class="comp-usar" data-fi="${r.i}" type="button">Usar</button></td>`:'<td></td>'}
    </tr>`).join('');
    el.innerHTML=`<div class="comp-fhrow"><h3 class="comp-fhrow-t">Comparação</h3></div>
    <div class="comp-tscroll"><table class="comp-table"><thead><tr>
        <th class="comp-th">Fornecedor</th><th class="comp-th">Preço</th>
        <th class="comp-th">Embalagem</th><th class="comp-th">Custo/base</th>
        ${_item?'<th class="comp-th"></th>':''}
    </tr></thead><tbody>${rows}</tbody></table></div>`;
    el.querySelectorAll('.comp-usar').forEach(btn=>btn.addEventListener('click',()=>{
        const f=_fornec[+btn.dataset.fi]; if(!f) return;
        const p=parseFloat(String(f.preco).replace(',','.'))||0; if(!p){mostrarToast('Preço inválido.','aviso');return;}
        const d=carregarDados()||[];
        const it=d.find(x=>(x.n||x.nome||'').toLowerCase()===_item.toLowerCase());
        if(!it){mostrarToast('Item não encontrado.','erro');return;}
        it.preco=p;
        salvarDados(d);
        document.dispatchEvent(new CustomEvent('sf:dados-recarregados'));
        darFeedback('medium');
        mostrarToast(`Preço de ${_item} atualizado para ${_R(p)}`,'sucesso');
    }));
}

const _dbHandleInput = _debounce(e=>{
    const el=e.target, idx=+el.dataset.idx; if(isNaN(idx)) return;
    _fornec[idx]={..._fornec[idx],[el.dataset.f]:el.value};
    try{ const al=_loadComp(); al[_item]=_fornec; _saveComp(al); }catch{}
    _renderResultado();
},300);

function _renderFornec(){
    const g=document.getElementById('comp-fg'); if(!g) return;
    g.innerHTML=_fornec.map((f,i)=>`
    <div class="comp-fcard">
        <div class="comp-fhdr">
            <span class="comp-fnum">Fornecedor ${i+1}</span>
            ${i>0?`<button class="comp-frem" data-rem="${i}" type="button" aria-label="Remover">✕</button>`:''}
        </div>
        <input class="comp-inp comp-finp-nome" type="text" placeholder="Nome do fornecedor"
               value="${_esc(f.nome)}" maxlength="40" data-f="nome" data-idx="${i}">
        <div class="comp-fgrid">
            <input class="comp-inp" type="text" inputmode="decimal" placeholder="Preço R$"
                   value="${_esc(f.preco)}" data-f="preco" data-idx="${i}">
            <div class="comp-femb">
                <input class="comp-inp" type="text" inputmode="decimal" placeholder="Qtd"
                       value="${_esc(f.qtd)}" data-f="qtd" data-idx="${i}">
                <select class="comp-sel" data-f="und" data-idx="${i}">
                    ${Object.keys(UND).filter(k=>k!=='uni').map(k=>`<option value="${k}"${f.und===k?' selected':''}>${k}</option>`).join('')}
                </select>
            </div>
        </div>
    </div>`).join('');
    g.addEventListener('input',_dbHandleInput);
    g.addEventListener('change',e=>{
        const el=e.target,idx=+el.dataset.idx;if(isNaN(idx))return;
        _fornec[idx]={..._fornec[idx],[el.dataset.f]:el.value};
        try{const al=_loadComp();al[_item]=_fornec;_saveComp(al);}catch{}
        _renderResultado();
    });
    g.addEventListener('click',e=>{
        const b=e.target.closest('.comp-frem'); if(!b) return;
        darFeedback('light');
        _fornec.splice(+b.dataset.rem,1);
        try{const al=_loadComp();al[_item]=_fornec;_saveComp(al);}catch{}
        _renderFornec();_renderResultado();
    });
}

function _selecionar(){
    const inp=document.getElementById('comp-busca');
    const nome=inp?.value.trim(); if(!nome){mostrarToast('Digite um ingrediente.','aviso');return;}
    const d=carregarDados()||[];
    const it=d.find(x=>(x.n||x.nome||'').toLowerCase()===nome.toLowerCase());
    if(!it){mostrarToast('Ingrediente não encontrado no estoque.','erro');return;}
    darFeedback('light');
    _item=it.n||it.nome;
    const chip=document.getElementById('comp-chip');
    if(chip){chip.innerHTML=`<div class="comp-chip"><span class="comp-chip-n">📦 ${_esc(_item)}</span><button class="comp-chip-x" type="button" aria-label="Remover seleção">✕</button></div>`;
    chip.querySelector('.comp-chip-x').addEventListener('click',()=>{
        _item=null;chip.innerHTML='';
        document.getElementById('comp-fs').style.display='none';
        document.getElementById('comp-res').innerHTML='';
        inp.value='';
    });}
    const al=_loadComp();
    _fornec=al[_item]||[_novo(),_novo()];
    if(_fornec.length<2)_fornec.push(_novo());
    document.getElementById('comp-fs').style.display='block';
    _renderFornec();_renderResultado();
}

function _build(){
    const root=document.getElementById('comp-root'); if(!root) return;
    const d=carregarDados()||[];
    const nomes=[...new Set(d.map(x=>x.n||x.nome||'').filter(Boolean))].sort();
    root.innerHTML=`
    <h2 class="comp-title">🔍 Comparador de Preços</h2>
    <p class="comp-sub">Compare até ${MAX_F} fornecedores por ingrediente do estoque.</p>
    <div>
        <label class="comp-lbl">Ingrediente</label>
        <div class="comp-row">
            <input id="comp-busca" class="comp-inp" type="text" list="comp-dl"
                   placeholder="Digite para buscar…" autocomplete="off" autocorrect="off">
            <datalist id="comp-dl">${nomes.map(n=>`<option value="${_esc(n)}">`).join('')}</datalist>
            <button id="comp-sel-btn" class="comp-btn-p" type="button">Selecionar</button>
        </div>
        <div id="comp-chip"></div>
    </div>
    <div id="comp-fs" style="display:none">
        <div class="comp-fhrow">
            <h3 class="comp-fhrow-t">Fornecedores</h3>
            <button id="comp-add" class="comp-btn-g" type="button">+ Adicionar</button>
        </div>
        <div id="comp-fg" style="display:flex;flex-direction:column;gap:.625rem"></div>
    </div>
    <div id="comp-res"></div>`;

    document.getElementById('comp-sel-btn').addEventListener('click',_selecionar);
    document.getElementById('comp-busca').addEventListener('keydown',e=>{ if(e.key==='Enter')_selecionar(); });
    root.addEventListener('click',e=>{
        if(!e.target.closest('#comp-add')) return;
        if(_fornec.length>=MAX_F){mostrarToast(`Máx. ${MAX_F} fornecedores.`,'aviso');return;}
        darFeedback('light');_fornec.push(_novo());_renderFornec();_renderResultado();
    });
}

export function iniciarComparador(){
    _css();
    const sub=document.getElementById('lf-tab-comparador');
    if(!sub) return;
    sub.innerHTML='<div id="comp-root"></div>';
    _build();
    document.addEventListener('sf:dados-recarregados',()=>{ if(sub.classList.contains('active')) _build(); });
    document.querySelector('.lf-tab-btn[data-lf-tab="comparador"]')?.addEventListener('click',()=>requestAnimationFrame(_build));
}
