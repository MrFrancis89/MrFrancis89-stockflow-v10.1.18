// onboarding.js — StockFlow Pro v10.1
// ══════════════════════════════════════════════════════════════════
// Fluxo de onboarding de 4 telas para novos usuários.
// Ativado quando localStorage('sf_onboarded') ausente.
// Exports: onboardingNecessario, iniciarOnboarding
// ══════════════════════════════════════════════════════════════════

import { aplicarTema } from './theme.js';
import { darFeedback } from './utils.js';

const OB_KEY = 'sf_onboarded';

export function onboardingNecessario() {
    return !localStorage.getItem(OB_KEY);
}

// ── Estado ────────────────────────────────────────────────────────
let _overlay   = null;
let _track     = null;
let _slide     = 0;
let _temaSel   = localStorage.getItem('temaEstoque') || 'escuro';
let _resolveFn = null;

// Touch swipe
let _tx0 = 0, _tt0 = 0, _tmoved = false;

// ── HTML dos slides ───────────────────────────────────────────────
function _s1() {
    return `<div class="ob-logo" aria-hidden="true">🍕</div>
            <h1 class="ob-title">Bem-vindo ao<br>StockFlow Pro</h1>
            <p class="ob-subtitle">Controle de estoque inteligente para sua pizzaria. Simples, rápido e funciona offline.</p>`;
}

function _s2() {
    const card = (id, icon, label) => `
        <button class="ob-tema-card${_temaSel===id?' ob-sel':''}" data-tema="${id}" type="button" aria-label="Tema ${label}">
            <span class="ob-tema-icon" aria-hidden="true">${icon}</span>
            <div class="ob-tema-preview"><span></span><span></span><span></span></div>
            <span class="ob-tema-label">${label}</span>
        </button>`;
    return `<h2 class="ob-title">Escolha seu tema</h2>
            <p class="ob-subtitle">Pode mudar a qualquer momento.</p>
            <div class="ob-temas-grid">
                ${card('escuro','🌑','Dark')}${card('midnight','🌃','Midnight')}
                ${card('arctic','☀️','Arctic')}${card('forest','🌿','Forest')}
            </div>`;
}

function _s3() {
    return `<h2 class="ob-title">Adicione seu<br>primeiro produto</h2>
            <p class="ob-subtitle">Opcional — pode pular agora.</p>
            <div class="ob-form">
                <input id="ob-nome" class="ob-input" type="text" placeholder="Nome do produto"
                       maxlength="80" autocomplete="off" autocorrect="off" spellcheck="false"
                       inputmode="text" enterkeyhint="next">
                <input id="ob-qty"  class="ob-input" type="number" placeholder="Quantidade"
                       min="0" inputmode="decimal" enterkeyhint="done">
            </div>`;
}

function _s4() {
    const bullet = (ico, title, sub) => `
        <div class="ob-bullet">
            <span class="ob-bullet-ico" aria-hidden="true">${ico}</span>
            <div class="ob-bullet-text"><strong>${title}</strong><span>${sub}</span></div>
        </div>`;
    return `<h2 class="ob-title">Tudo pronto! 🎉</h2>
            <div class="ob-bullets">
                ${bullet('📦','Controle de Estoque','Gerencie produtos, alertas e categorias.')}
                ${bullet('🧮','Ficha Técnica','Calcule custos e descubra o preço ideal.')}
                ${bullet('☁️','Nuvem','Dados sincronizados. Funciona offline.')}
            </div>`;
}

// ── Render ────────────────────────────────────────────────────────
function _render() {
    _overlay = document.createElement('div');
    _overlay.id = 'sf-onboarding';
    _overlay.setAttribute('role','dialog');
    _overlay.setAttribute('aria-modal','true');
    _overlay.setAttribute('aria-label','Boas-vindas ao StockFlow Pro');

    const slides = [_s1, _s2, _s3, _s4];
    _overlay.innerHTML = `
        <div class="ob-track" id="ob-track">
            ${slides.map((fn,i)=>`<section class="ob-slide" role="tabpanel" aria-label="Passo ${i+1} de 4">${fn()}</section>`).join('')}
        </div>
        <footer class="ob-footer">
            <div class="ob-dots" id="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1">
                ${[0,1,2,3].map(i=>`<div class="ob-dot${i===0?' ob-active':''}"></div>`).join('')}
            </div>
            <button class="ob-btn ob-btn-primary" id="ob-next" type="button">Começar</button>
            <button class="ob-btn ob-btn-ghost" id="ob-skip" type="button" style="display:none">Pular por agora</button>
        </footer>`;

    document.body.appendChild(_overlay);
    _track = document.getElementById('ob-track');
    _bind();
    _goTo(0, false);
    requestAnimationFrame(() => document.getElementById('ob-next')?.focus());
}

function _bind() {
    document.getElementById('ob-next').addEventListener('click', _next);
    document.getElementById('ob-skip').addEventListener('click', () => { darFeedback('light'); _next(); });

    // Theme cards
    _overlay.addEventListener('click', e => {
        const card = e.target.closest('.ob-tema-card');
        if (!card) return;
        _temaSel = card.dataset.tema;
        _overlay.querySelectorAll('.ob-tema-card').forEach(c => c.classList.toggle('ob-sel', c.dataset.tema === _temaSel));
        aplicarTema(_temaSel);
    });

    // Keyboard
    _overlay.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            if (document.activeElement?.id === 'ob-nome') { document.getElementById('ob-qty')?.focus(); return; }
            _next();
        }
    });

    // Swipe
    _overlay.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        _tx0 = e.touches[0].clientX; _tt0 = Date.now(); _tmoved = false;
    }, { passive: true });
    _overlay.addEventListener('touchmove', e => {
        _tmoved = true;
        if (Math.abs(e.touches[0].clientX - _tx0) > 8) e.preventDefault();
    }, { passive: false });
    _overlay.addEventListener('touchend', e => {
        if (!_tmoved) return;
        const dx = (e.changedTouches[0]?.clientX ?? _tx0) - _tx0;
        const vel = Math.abs(dx) / (Date.now() - _tt0);
        if ((dx < -50 || (dx < -20 && vel > .4)) && _slide < 3) { _next(); }
        else if ((dx > 50 || (dx > 20 && vel > .4)) && _slide > 0) { darFeedback('light'); _goTo(_slide - 1); }
    }, { passive: true });
}

function _next() {
    darFeedback('light');
    if (_slide === 3) { _concluir(); return; }
    _goTo(_slide + 1);
}

function _goTo(idx, anim = true) {
    _slide = idx;
    if (!anim) _track.classList.add('ob-notrans');
    _track.style.transform = `translateX(-${idx * 25}%)`;
    if (!anim) requestAnimationFrame(() => _track.classList.remove('ob-notrans'));

    const dots = _overlay.querySelectorAll('.ob-dot');
    dots.forEach((d,i) => d.classList.toggle('ob-active', i === idx));
    document.getElementById('ob-dots').setAttribute('aria-valuenow', String(idx+1));

    const next = document.getElementById('ob-next');
    const skip = document.getElementById('ob-skip');
    next.textContent = ['Começar','Confirmar tema','Adicionar produto','Entrar no app'][idx];
    skip.style.display = idx === 2 ? 'block' : 'none';

    if (idx === 2) requestAnimationFrame(() => document.getElementById('ob-nome')?.focus());
    if (idx === 3) requestAnimationFrame(() => next.focus());
}

function _concluir() {
    darFeedback('medium');
    // Salva produto se preenchido (storage pode não estar inicializado ainda — apenas localStorage)
    const nome = document.getElementById('ob-nome')?.value.trim();
    const qty  = parseFloat(document.getElementById('ob-qty')?.value) || 0;
    if (nome) {
        // Injeta diretamente no localStorage sem depender de inicializarEstoques
        // O boot do main.js vai ler e renderizar os dados depois.
        try {
            const metaRaw = localStorage.getItem('sf_estoques_meta');
            const meta    = metaRaw ? JSON.parse(metaRaw) : null;
            if (meta && meta.length > 0) {
                const ativoId = localStorage.getItem('sf_estoque_ativo') || meta[0].id;
                const key     = 'sf_estoque_' + ativoId;
                const itens   = JSON.parse(localStorage.getItem(key) || '[]');
                if (!itens.find(it => (it.n||'').toLowerCase() === nome.toLowerCase())) {
                    itens.push({ n: nome, q: String(qty), u: 'uni', c: false, min: null, max: null });
                    localStorage.setItem(key, JSON.stringify(itens));
                }
            }
        } catch(e) {}
    }

    localStorage.setItem(OB_KEY, '1');
    _overlay.classList.add('ob-exit');
    setTimeout(() => {
        _overlay.remove();
        _overlay = null;
        if (_resolveFn) _resolveFn();
    }, 380);
}

export function iniciarOnboarding() {
    return new Promise(resolve => {
        _resolveFn = resolve;
        _render();
    });
}
