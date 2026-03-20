// quick-edit.js — StockFlow Pro v10.1
// Edição rápida inline por long-press (500ms) em linhas da tabela de estoque.
// Separado de ui.js para não introduzir imports no meio do arquivo.
// Exports: initQuickEdit

import { darFeedback } from './utils.js';
import { salvarEAtualizar } from './ui.js';

const QE_MS = 500;
let _trAtiva = null;

function _esc(s) {
    return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function _css() {
    if (document.getElementById('qe-css')) return;
    const s = document.createElement('style');
    s.id = 'qe-css';
    s.textContent = `
tr.qe-on { background:var(--accent-glow,rgba(10,132,255,.09))!important; outline:2px solid var(--accent-primary,#0A84FF); outline-offset:-2px; position:relative; z-index:2; }
tr.qe-on .nome-prod { display:none!important; }
.qe-inp { background:var(--surface-2,#1e1e30); border:1.5px solid var(--accent-primary,#0A84FF); border-radius:8px; padding:.3rem .5rem; font-size:16px; color:var(--text,#f0f0f7); outline:none; width:100%; box-sizing:border-box; font-family:inherit; -webkit-appearance:none; transition:box-shadow 150ms; }
.qe-inp:focus { box-shadow:0 0 0 3px rgba(10,132,255,.22); }
.qe-inp-qtd { width:72px; text-align:right; }
.qe-act-row td { padding:.3rem .5rem .5rem!important; }
.qe-acts { display:flex; gap:.4rem; justify-content:flex-end; }
.qe-btn { padding:.35rem .8rem; border-radius:7px; border:none; font-size:.79rem; font-weight:600; cursor:pointer; touch-action:manipulation; font-family:inherit; transition:opacity 130ms,transform 130ms; }
.qe-btn:active { transform:scale(.94); opacity:.8; }
.qe-btn-ok  { background:var(--accent-primary,#0A84FF); color:#fff; }
.qe-btn-can { background:var(--surface-3,#2a2a3e); color:var(--text-soft,#8e8ea0); }
body.theme-arctic .qe-inp,body.light-mode .qe-inp { background:#f0f4fa; color:#1a1a2e; }
body.theme-arctic .qe-btn-can,body.light-mode .qe-btn-can { background:#dde3f0; color:#5a6480; }
body.theme-forest .qe-inp { background:#0e1f16; }
body.theme-forest .qe-btn-can { background:#152b1e; }
`;
    document.head.appendChild(s);
}

function _getTR(el) {
    const tr = el.closest('#lista-itens-container tr');
    if (!tr) return null;
    if (tr.classList.contains('categoria-header-row') || tr.classList.contains('qe-act-row')) return null;
    if (tr.querySelectorAll('td').length < 4) return null;
    return tr;
}

function _cancelar() {
    if (!_trAtiva) return;
    _trAtiva.nextElementSibling?.classList.contains('qe-act-row') && _trAtiva.nextElementSibling.remove();
    _trAtiva.querySelector('.qe-inp-nome')?.remove();
    const qi = _trAtiva.querySelector('.qe-inp-qtd');
    if (qi) { _trAtiva.querySelector('.input-qtd-tabela').readOnly = true; qi.remove(); }
    _trAtiva.classList.remove('qe-on');
    _trAtiva = null;
}

function _salvar(tr) {
    const inome = tr.querySelector('.qe-inp-nome');
    const iqtd  = tr.querySelector('.qe-inp-qtd');
    const orig  = tr.querySelector('.input-qtd-tabela');
    const nome  = tr.querySelector('.nome-prod');
    if (inome?.value.trim() && nome) nome.textContent = inome.value.trim();
    if (iqtd && orig) orig.value = iqtd.value;
    _cancelar();
    salvarEAtualizar();
    darFeedback('light');
}

function _entrar(tr) {
    if (_trAtiva) _cancelar();
    darFeedback('medium');
    _trAtiva = tr;
    tr.classList.add('qe-on');

    // nome input
    const colDesc = tr.querySelector('.col-desc');
    const nomeProd= tr.querySelector('.nome-prod');
    if (colDesc && nomeProd) {
        const inp = document.createElement('input');
        inp.type='text'; inp.className='qe-inp qe-inp-nome';
        inp.value=nomeProd.textContent.trim(); inp.maxLength=80;
        inp.autocomplete='off'; inp.spellcheck=false;
        inp.setAttribute('aria-label','Editar nome'); inp.setAttribute('enterkeyhint','next');
        colDesc.appendChild(inp);
    }

    // qty input
    const colQtd = tr.querySelector('.col-qtd');
    const origQtd= tr.querySelector('.input-qtd-tabela');
    if (colQtd && origQtd) {
        origQtd.readOnly = false;
        const inp = document.createElement('input');
        inp.type='number'; inp.className='qe-inp qe-inp-qtd';
        inp.value=origQtd.value; inp.step='any'; inp.min='0';
        inp.setAttribute('inputmode','decimal'); inp.setAttribute('aria-label','Editar quantidade'); inp.setAttribute('enterkeyhint','done');
        colQtd.appendChild(inp);
    }

    // action row
    const ar = document.createElement('tr');
    ar.className='qe-act-row';
    const td = document.createElement('td');
    td.colSpan = tr.querySelectorAll('td').length;
    td.innerHTML=`<div class="qe-acts">
        <button class="qe-btn qe-btn-can" type="button">✗ Cancelar</button>
        <button class="qe-btn qe-btn-ok"  type="button">✓ Salvar</button>
    </div>`;
    td.querySelector('.qe-btn-ok').addEventListener('click',  ()=>_salvar(tr));
    td.querySelector('.qe-btn-can').addEventListener('click', ()=>{ darFeedback('light'); _cancelar(); });
    ar.appendChild(td);
    tr.after(ar);

    requestAnimationFrame(()=>tr.querySelector('.qe-inp-nome')?.focus());
}

export function initQuickEdit() {
    _css();
    const cont = document.getElementById('lista-itens-container');
    if (!cont) return;

    let _lpt=null, _lpmoved=false;

    // Touch long-press
    cont.addEventListener('touchstart', e=>{
        if (e.target.closest('.col-qtd,.qe-act-row,input,select,button,[contenteditable]')) return;
        const tr=_getTR(e.target); if (!tr) return;
        _lpmoved=false;
        _lpt=setTimeout(()=>{ if (!_lpmoved) _entrar(tr); }, QE_MS);
    },{passive:true});
    cont.addEventListener('touchmove',   ()=>{ _lpmoved=true; clearTimeout(_lpt); },{passive:true});
    cont.addEventListener('touchend',    ()=>clearTimeout(_lpt),{passive:true});
    cont.addEventListener('touchcancel', ()=>clearTimeout(_lpt),{passive:true});

    // Mouse long-press
    cont.addEventListener('mousedown', e=>{
        if (e.button!==0) return;
        if (e.target.closest('.col-qtd,.qe-act-row,input,select,button,[contenteditable]')) return;
        const tr=_getTR(e.target); if (!tr) return;
        _lpt=setTimeout(()=>_entrar(tr), QE_MS);
    });
    cont.addEventListener('mouseup',    ()=>clearTimeout(_lpt));
    cont.addEventListener('mouseleave', ()=>clearTimeout(_lpt));

    // Keyboard
    cont.addEventListener('keydown', e=>{
        if (!_trAtiva) return;
        if (e.key==='Escape')  { e.preventDefault(); darFeedback('light'); _cancelar(); return; }
        if (e.key==='Enter')   { e.preventDefault(); _salvar(_trAtiva); return; }
        if (e.key==='Tab') {
            const campos=[..._trAtiva.querySelectorAll('.qe-inp-nome,.qe-inp-qtd')];
            const idx=campos.indexOf(document.activeElement);
            if (idx!==-1) { const nx=campos[idx+(e.shiftKey?-1:1)]; if(nx){e.preventDefault();nx.focus();} }
        }
    });

    // Click outside
    document.addEventListener('click', e=>{
        if (!_trAtiva) return;
        if (!_trAtiva.contains(e.target)&&!_trAtiva.nextElementSibling?.contains(e.target)) _cancelar();
    });
}
