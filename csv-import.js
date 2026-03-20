// csv-import.js — StockFlow Pro v10.1
// Importação de estoque via CSV com drag-and-drop, preview, validação e progresso.
// Exports: iniciarImportacaoCSV

import { carregarDados, salvarDados } from './storage.js';
import { mostrarToast }               from './toast.js';
import { darFeedback }                from './utils.js';
import { recarregarDados }            from './reload.js';

const UNDS = new Set(['kg','g','ml','L','uni','un','pct','cx','bld','crt','frd','rl']);
const NORM = { un:'uni' };

function _esc(s){ return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function _css(){
    if(document.getElementById('csvimp-css')) return;
    const s=document.createElement('style'); s.id='csvimp-css';
    s.textContent=`
#csvimp-ov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:flex-end;padding-bottom:env(safe-area-inset-bottom);animation:csvFadeIn 200ms ease both;}
@keyframes csvFadeIn{from{opacity:0}}
#csvimp-sh{width:100%;max-width:680px;margin:0 auto;background:var(--surface,#16162a);border-radius:20px 20px 0 0;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;animation:csvSlideUp 280ms cubic-bezier(.4,0,.2,1) both;}
@keyframes csvSlideUp{from{transform:translateY(100%);opacity:0}}
.csvimp-hnd{width:36px;height:4px;border-radius:99px;background:var(--border,rgba(255,255,255,.15));margin:10px auto 0;display:block;}
.csvimp-hdr{display:flex;align-items:center;justify-content:space-between;padding:1rem 1.25rem .5rem;}
.csvimp-ttl{font-size:1rem;font-weight:700;color:var(--text,#f0f0f7);margin:0;}
.csvimp-cls{background:var(--surface-2,#1e1e30);border:none;border-radius:99px;width:28px;height:28px;font-size:.82rem;color:var(--text-soft,#8e8ea0);cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:inherit;}
.csvimp-body{padding:.625rem 1.25rem 1.5rem;display:flex;flex-direction:column;gap:.875rem;}
.csvimp-drop{border:2px dashed var(--border,rgba(255,255,255,.15));border-radius:13px;padding:1.5rem 1rem;text-align:center;cursor:pointer;transition:border-color 150ms,background 150ms;display:flex;flex-direction:column;align-items:center;gap:.4rem;}
.csvimp-drop.drag-ov{border-color:var(--accent-primary,#0A84FF);background:rgba(10,132,255,.06);}
.csvimp-drop-ico{font-size:1.8rem;}
.csvimp-drop-lbl{font-size:.88rem;font-weight:600;color:var(--text,#f0f0f7);}
.csvimp-drop-sub{font-size:.75rem;color:var(--text-soft,#8e8ea0);}
.csvimp-drop-btn{margin-top:.2rem;background:var(--accent-primary,#0A84FF);color:#fff;border:none;border-radius:8px;padding:.45rem 1rem;font-size:.82rem;font-weight:600;cursor:pointer;font-family:inherit;}
.csvimp-tpl{display:flex;align-items:center;justify-content:center;gap:.35rem;font-size:.78rem;color:var(--accent-primary,#0A84FF);cursor:pointer;text-decoration:underline;text-underline-offset:2px;background:none;border:none;font-family:inherit;}
.csvimp-opts{display:flex;gap:.5rem;}
.csvimp-opt{flex:1;padding:.6rem .4rem;border-radius:9px;border:1.5px solid var(--border,rgba(255,255,255,.1));background:var(--surface-2,#1e1e30);color:var(--text-soft,#8e8ea0);font-size:.8rem;font-weight:600;cursor:pointer;font-family:inherit;transition:border-color 150ms,color 150ms,background 150ms;text-align:center;}
.csvimp-opt.on{border-color:var(--accent-primary,#0A84FF);color:var(--accent-primary,#0A84FF);background:rgba(10,132,255,.08);}
.csvimp-prev-ttl{font-size:.72rem;font-weight:600;color:var(--text-soft,#8e8ea0);text-transform:uppercase;letter-spacing:.05em;margin:0 0 .35rem;}
.csvimp-tscroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:9px;}
.csvimp-tbl{width:100%;min-width:320px;border-collapse:collapse;font-size:.78rem;}
.csvimp-th{background:var(--surface-2,#1e1e30);color:var(--text-soft,#8e8ea0);padding:.45rem .55rem;text-align:left;font-size:.68rem;font-weight:600;text-transform:uppercase;white-space:nowrap;}
.csvimp-td{padding:.4rem .55rem;color:var(--text,#f0f0f7);border-bottom:1px solid var(--border,rgba(255,255,255,.06));background:var(--surface,#16162a);max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
tr.csvimp-err .csvimp-td{background:rgba(255,69,58,.08);}
.csvimp-ebdg{background:rgba(255,69,58,.14);color:#FF453A;border-radius:5px;padding:.1rem .35rem;font-size:.65rem;font-weight:600;white-space:nowrap;}
.csvimp-more{font-size:.72rem;color:var(--text-muted,#555570);text-align:center;padding:.35rem;}
.csvimp-prog{display:none;flex-direction:column;gap:.35rem;}
.csvimp-prog.on{display:flex;}
.csvimp-prog-lbl{font-size:.78rem;color:var(--text-soft,#8e8ea0);}
.csvimp-prog-bar{width:100%;height:6px;border-radius:99px;background:var(--surface-2,#1e1e30);overflow:hidden;}
.csvimp-prog-fill{height:100%;border-radius:99px;width:0%;background:var(--accent-primary,#0A84FF);transition:width 60ms linear;}
.csvimp-imp{width:100%;padding:.875rem;border-radius:11px;border:none;background:var(--accent-primary,#0A84FF);color:#fff;font-size:.97rem;font-weight:700;cursor:pointer;font-family:inherit;transition:opacity 130ms;}
.csvimp-imp:disabled{opacity:.38;cursor:not-allowed;}
body.theme-arctic #csvimp-sh,body.light-mode #csvimp-sh{background:#fff;}
body.theme-arctic .csvimp-drop,body.light-mode .csvimp-drop{border-color:#c8d0e4;}
body.theme-arctic .csvimp-th,body.light-mode .csvimp-th{background:#e8ecf4;}
body.theme-arctic .csvimp-td,body.light-mode .csvimp-td{background:#fff;border-color:#dde3f0;color:#1a1a2e;}
body.theme-arctic .csvimp-opt,body.light-mode .csvimp-opt{background:#f0f4fa;border-color:#c8d0e4;color:#5a6480;}
body.theme-arctic .csvimp-prog-bar,body.light-mode .csvimp-prog-bar{background:#dde3f0;}
body.theme-forest #csvimp-sh{background:#0e1f16;}
body.theme-forest .csvimp-td{background:#0e1f16;}
body.theme-forest .csvimp-th{background:#152b1e;}
`;
    document.head.appendChild(s);
}

let _rows=[], _hdrs=[], _mesclar=true;

function _parseCSV(txt){
    const lines=txt.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n');
    return lines.map(l=>{
        const t=l.trim(); if(!t||t.startsWith('#')) return null;
        const cols=[]; let fld='', qa=false;
        for(let i=0;i<t.length;i++){
            const c=t[i];
            if(c==='"'){if(qa&&t[i+1]==='"'){fld+='"';i++;}else qa=!qa;}
            else if((c===','||c===';')&&!qa){cols.push(fld.trim());fld='';}
            else fld+=c;
        }
        cols.push(fld.trim()); return cols;
    }).filter(Boolean);
}

function _validar(o){
    const e=[];
    if(!(o.nome||'').trim()) e.push('Nome vazio');
    const q=parseFloat(String(o.quantidade||'').replace(',','.'));
    if(isNaN(q)||q<0) e.push('Quantidade inválida');
    const u=NORM[o.unidade]||o.unidade;
    if(!UNDS.has(u)) e.push(`Unidade inválida: ${o.unidade}`);
    if(o.preco_unitario&&isNaN(parseFloat(String(o.preco_unitario).replace(',','.')))) e.push('Preço inválido');
    return e;
}

function _toItem(o){
    const n =o.nome.trim();
    const q =String(parseFloat(String(o.quantidade||'0').replace(',','.'))||0);
    const u =NORM[o.unidade]||o.unidade;
    const p =parseFloat(String(o.preco_unitario||'0').replace(',','.'))||0;
    const mn=o.minimo!==undefined&&o.minimo!==''?parseFloat(String(o.minimo).replace(',','.'))||0:null;
    const mx=o.maximo!==undefined&&o.maximo!==''?parseFloat(String(o.maximo).replace(',','.'))||0:null;
    return {n,q,u,c:String(o.favorito||'').toLowerCase()==='true',min:mn,max:mx,minUnit:mn!=null?u:null,maxUnit:mx!=null?u:null,preco:p,categoria:o.categoria?.trim()||'Geral'};
}

function _processarArq(arq){
    if(!arq) return;
    if(!arq.name.toLowerCase().endsWith('.csv')&&arq.type!=='text/csv'&&arq.type!=='text/plain'){mostrarToast('Selecione um arquivo .csv','aviso');return;}
    const rd=new FileReader();
    rd.onload=e=>{
        const linhas=_parseCSV(e.target.result);
        if(!linhas.length){mostrarToast('Arquivo vazio ou inválido.','erro');return;}
        _hdrs=linhas[0].map(h=>h.toLowerCase().replace(/\s+/g,'_').trim());
        const obr=['nome','quantidade','unidade'];
        const falt=obr.filter(c=>!_hdrs.includes(c));
        if(falt.length){mostrarToast(`Colunas faltando: ${falt.join(', ')}`,'erro');return;}
        _rows=linhas.slice(1).map(cols=>{
            const o={};_hdrs.forEach((h,i)=>{o[h]=cols[i]??'';});
            const er=_validar(o);
            return{o,er,ok:er.length===0};
        }).filter(r=>Object.values(r.o).some(v=>String(v).trim()));
        _renderPrev();
    };
    rd.readAsText(arq,'utf-8');
}

function _renderPrev(){
    const pe=document.getElementById('csvimp-prev');
    const bi=document.getElementById('csvimp-imp');
    if(!pe) return;
    if(!_rows.length){pe.innerHTML='';return;}
    const vld=_rows.filter(r=>r.ok).length;
    const inv=_rows.length-vld;
    const cols=['nome','quantidade','unidade','preco_unitario','minimo','maximo','categoria','favorito'].filter(c=>_hdrs.includes(c));
    const ths=cols.map(c=>`<th class="csvimp-th">${_esc(c)}</th>`).join('')+'<th class="csvimp-th">Status</th>';
    const trs=_rows.slice(0,5).map(({o,er,ok})=>{
        const cls=ok?'':'csvimp-err';
        const tds=cols.map(c=>`<td class="csvimp-td" title="${_esc(o[c]??'')}">${_esc(o[c]??'—')}</td>`).join('');
        const st=ok?`<td class="csvimp-td" style="color:#30D158">✓</td>`:
                    `<td class="csvimp-td"><span class="csvimp-ebdg">${_esc(er[0])}</span></td>`;
        return`<tr class="${cls}">${tds}${st}</tr>`;
    }).join('');
    const more=_rows.length>5?`<tr><td colspan="${cols.length+1}" class="csvimp-more">+${_rows.length-5} linha(s)</td></tr>`:'';
    pe.innerHTML=`<p class="csvimp-prev-ttl">${_rows.length} linha(s) — ${vld} válida(s)${inv?` · ${inv} com erro`:''}</p>
    <div class="csvimp-tscroll"><table class="csvimp-tbl"><thead><tr>${ths}</tr></thead><tbody>${trs}${more}</tbody></table></div>`;
    if(bi){bi.disabled=vld===0;bi.textContent=`Importar ${vld} item${vld!==1?'s':''}${inv?` (${inv} ignorado${inv!==1?'s':''})`:''}`;}
}

function _template(){
    const txt=['nome,quantidade,unidade,preco_unitario,minimo,maximo,categoria,favorito',
        'Farinha de Trigo,25,kg,4.50,5,50,Farináceos,false',
        'Molho de Tomate,10,L,8.90,2,20,Molhos,false',
        'Mussarela,5,kg,45.00,1,10,Laticínios,true',
        '# Unidades aceitas: kg g ml L uni pct cx bld crt frd rl'].join('\n');
    const b=new Blob(['\uFEFF'+txt],{type:'text/csv;charset=utf-8'});
    const u=URL.createObjectURL(b);
    const a=document.createElement('a');a.href=u;a.download='template-stockflow.csv';a.click();URL.revokeObjectURL(u);
    mostrarToast('Template baixado!','sucesso');
}

async function _importar(){
    const vlds=_rows.filter(r=>r.ok);
    if(!vlds.length) return;
    const pw=document.getElementById('csvimp-pw');
    const pf=document.getElementById('csvimp-pf');
    const pl=document.getElementById('csvimp-pl');
    const bi=document.getElementById('csvimp-imp');
    if(pw) pw.classList.add('on');
    if(bi) bi.disabled=true;
    const atual=_mesclar?(carregarDados()||[]):[];
    const nomes=new Set(atual.map(d=>(d.n||'').toLowerCase()));
    let imp=0,ign=0;
    const novos=[];
    for(let i=0;i<vlds.length;i++){
        const it=_toItem(vlds[i].o);
        if(_mesclar&&nomes.has(it.n.toLowerCase())) ign++;
        else{novos.push(it);imp++;}
        const pct=Math.round(((i+1)/vlds.length)*100);
        if(pf) pf.style.width=pct+'%';
        if(pl) pl.textContent=`Importando… ${pct}%`;
        if(i%20===0) await new Promise(r=>requestAnimationFrame(r));
    }
    salvarDados([...atual,...novos]);
    await new Promise(r=>setTimeout(r,320));
    _fechar();
    recarregarDados();
    document.dispatchEvent(new CustomEvent('sf:dados-recarregados'));
    darFeedback('medium');
    mostrarToast(`${imp} item${imp!==1?'s':''} importado${imp!==1?'s':''}${ign?`, ${ign} ignorado${ign!==1?'s':''}`:''}`,'sucesso');
}

function _fechar(){
    const ov=document.getElementById('csvimp-ov');
    if(!ov) return;
    ov.style.animation='csvFadeIn 150ms ease reverse forwards';
    setTimeout(()=>ov.remove(),160);
    _rows=[];_hdrs=[];
}

function _abrir(){
    if(document.getElementById('csvimp-ov')) return;
    _rows=[];_hdrs=[];_mesclar=true;
    const ov=document.createElement('div');
    ov.id='csvimp-ov';
    ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Importar CSV');
    ov.innerHTML=`<div id="csvimp-sh">
    <span class="csvimp-hnd" aria-hidden="true"></span>
    <div class="csvimp-hdr">
        <h2 class="csvimp-ttl">📂 Importar CSV</h2>
        <button class="csvimp-cls" id="csvimp-cls" type="button" aria-label="Fechar">✕</button>
    </div>
    <div class="csvimp-body">
        <div class="csvimp-drop" id="csvimp-drop" tabindex="0" role="button" aria-label="Soltar arquivo CSV">
            <span class="csvimp-drop-ico">📄</span>
            <span class="csvimp-drop-lbl">Arraste um .csv aqui</span>
            <span class="csvimp-drop-sub">ou clique para selecionar</span>
            <button class="csvimp-drop-btn" id="csvimp-sel" type="button">Selecionar arquivo</button>
        </div>
        <input type="file" id="csvimp-fi" accept=".csv,text/csv" style="display:none">
        <button class="csvimp-tpl" id="csvimp-tpl" type="button">⬇ Baixar template CSV</button>
        <div class="csvimp-opts">
            <button class="csvimp-opt on" id="csvimp-mesc" type="button">🔀 Mesclar<br><small>Ignora duplicados</small></button>
            <button class="csvimp-opt"    id="csvimp-sub"  type="button">🗑 Substituir<br><small>Apaga estoque atual</small></button>
        </div>
        <div id="csvimp-prev"></div>
        <div class="csvimp-prog" id="csvimp-pw">
            <span class="csvimp-prog-lbl" id="csvimp-pl">Importando…</span>
            <div class="csvimp-prog-bar"><div class="csvimp-prog-fill" id="csvimp-pf"></div></div>
        </div>
        <button class="csvimp-imp" id="csvimp-imp" type="button" disabled>Importar</button>
    </div></div>`;
    document.body.appendChild(ov);

    const fi=ov.querySelector('#csvimp-fi');
    const drop=ov.querySelector('#csvimp-drop');
    ov.querySelector('#csvimp-cls').addEventListener('click',_fechar);
    ov.addEventListener('click',e=>{ if(e.target===ov)_fechar(); });
    document.addEventListener('keydown',function onEsc(e){ if(e.key==='Escape'){_fechar();document.removeEventListener('keydown',onEsc);} });
    ov.querySelector('#csvimp-sel').addEventListener('click',()=>fi.click());
    drop.addEventListener('click',e=>{ if(!e.target.closest('#csvimp-sel'))fi.click(); });
    drop.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' ')fi.click(); });
    fi.addEventListener('change',e=>{ _processarArq(e.target.files[0]); e.target.value=''; });
    drop.addEventListener('dragover',e=>{ e.preventDefault();drop.classList.add('drag-ov'); });
    drop.addEventListener('dragleave',()=>drop.classList.remove('drag-ov'));
    drop.addEventListener('drop',e=>{ e.preventDefault();drop.classList.remove('drag-ov');_processarArq(e.dataTransfer.files[0]); });
    ov.querySelector('#csvimp-tpl').addEventListener('click',_template);
    const om=ov.querySelector('#csvimp-mesc'),os=ov.querySelector('#csvimp-sub');
    om.addEventListener('click',()=>{ _mesclar=true;om.classList.add('on');os.classList.remove('on'); });
    os.addEventListener('click',()=>{ _mesclar=false;os.classList.add('on');om.classList.remove('on'); });
    ov.querySelector('#csvimp-imp').addEventListener('click',_importar);
    requestAnimationFrame(()=>ov.querySelector('#csvimp-sel')?.focus());
}

export function iniciarImportacaoCSV(){
    _css();
    // Replace btn-importar with CSV handler
    const btn=document.getElementById('btn-importar');
    if(!btn) return;
    const novo=btn.cloneNode(true);
    btn.parentNode?.replaceChild(novo,btn);
    novo.innerHTML=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Importar CSV`;
    novo.addEventListener('click',()=>{ darFeedback('light'); _abrir(); });
}
