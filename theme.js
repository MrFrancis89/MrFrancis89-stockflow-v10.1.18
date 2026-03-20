// theme.js — StockFlow Pro v10.1
// ══════════════════════════════════════════════════════════════════
// Exporta: aplicarTema, ciclarTema, aplicarTemaInicial
// v9.9.20 — botão mostra próximo tema
// v10.1   — Modo Auto ☀/🌙: 06h-19h→arctic, 19h-06h→escuro
//            Reavalia a cada minuto. Salva 'auto' no localStorage.
// ══════════════════════════════════════════════════════════════════

import { carregarTema, salvarTema } from './storage.js';
import { darFeedback }              from './utils.js';
import appStore                     from './store.js';

// 'auto' é o 1º do ciclo — aparece antes dos temas fixos
const TEMAS    = ['auto', 'escuro', 'midnight', 'arctic', 'forest'];
const TEMA_CSS = { midnight: 'theme-midnight', arctic: 'theme-arctic', forest: 'theme-forest' };

const TEMA_META = {
    auto:     { icon: '🌗',  label: 'auto'  },
    escuro:   { icon: '🌑',  label: 'dark'  },
    midnight: { icon: '🌃',  label: 'oled'  },
    arctic:   { icon: '☀️',  label: 'light' },
    forest:   { icon: '🌿',  label: 'verde' },
};

// ── Auto ──────────────────────────────────────────────────────────
const HORA_CLARO_INI = 6;
const HORA_CLARO_FIM = 19;
let _autoTimer = null;

function _temaEfetivoAuto() {
    const h = new Date().getHours();
    const claro = h >= HORA_CLARO_INI && h < HORA_CLARO_FIM;
    return claro ? 'arctic' : 'escuro';
}

// ── FT sync ───────────────────────────────────────────────────────
function _syncFT(tema) {
    const iframe = document.getElementById('ft-iframe');
    if (!iframe?.contentWindow) return;
    const origin = window.location.origin;
    if (!origin || origin === 'null') return;
    try { iframe.contentWindow.postMessage({ type: 'SF_TEMA', tema }, origin); } catch (e) {}
}

// ── Aplica classes CSS ────────────────────────────────────────────
function _aplicarCSS(temaEfetivo) {
    const body = document.body;
    const html = document.documentElement;
    const CLASSES = ['theme-midnight', 'theme-arctic', 'theme-forest', 'light-mode'];

    CLASSES.forEach(cls => { body.classList.remove(cls); html.classList.remove(cls); });

    if (TEMA_CSS[temaEfetivo]) {
        body.classList.add(TEMA_CSS[temaEfetivo]);
        if (temaEfetivo === 'arctic') body.classList.add('light-mode');
    }

    // Limpa html sem remover classes não-tema (fix FOUC)
    html.className = html.className
        .replace(/theme-midnight|theme-arctic|theme-forest|light-mode/g, '')
        .replace(/\s+/g, ' ').trim();
    if (TEMA_CSS[temaEfetivo]) html.classList.add(TEMA_CSS[temaEfetivo]);
    if (temaEfetivo === 'arctic') html.classList.add('light-mode');
}

// ── Atualiza botão #btn-tema ──────────────────────────────────────
function _atualizarBotao(modoPref) {
    const btn = document.getElementById('btn-tema');
    if (!btn) return;

    const idx     = TEMAS.indexOf(modoPref);
    const proximo = TEMAS[(idx === -1 ? 1 : idx + 1) % TEMAS.length];
    const iconEl  = btn.querySelector('.btn-theme-icon');
    const labelEl = btn.querySelector('.btn-theme-label');

    if (modoPref === 'auto') {
        const ehClaro = _temaEfetivoAuto() === 'arctic';
        if (iconEl)  iconEl.textContent  = ehClaro ? '☀️' : '🌙';
        if (labelEl) labelEl.textContent = `auto (${ehClaro ? 'claro' : 'escuro'})`;
        btn.setAttribute('aria-label', `Modo automático — tema ${ehClaro ? 'claro' : 'escuro'}. Próximo: ${TEMA_META[proximo].label}`);
        btn.title = `Auto ☀/🌙 → próximo: ${TEMA_META[proximo].label}`;
    } else {
        const ma = TEMA_META[modoPref] || TEMA_META.escuro;
        const mp = TEMA_META[proximo]  || TEMA_META.escuro;
        if (iconEl)  iconEl.textContent  = ma.icon;
        if (labelEl) labelEl.textContent = `→ ${mp.label}`;
        btn.setAttribute('aria-label', `Tema atual: ${ma.label}. Mudar para ${mp.label}`);
        btn.title = `→ ${mp.label}`;
    }
}

// ── Timer auto ────────────────────────────────────────────────────
function _pararTimer() {
    if (_autoTimer !== null) { clearInterval(_autoTimer); _autoTimer = null; }
}

function _iniciarTimer() {
    _pararTimer();
    _autoTimer = setInterval(() => {
        if (carregarTema() !== 'auto') { _pararTimer(); return; }
        const ef = _temaEfetivoAuto();
        _aplicarCSS(ef);
        _atualizarBotao('auto');
        _syncFT(ef);
    }, 60_000);
}

// ══════════════════════════════════════════════════════════════════
// API PÚBLICA
// ══════════════════════════════════════════════════════════════════

export function aplicarTema(tema) {
    const temaEfetivo = tema === 'auto' ? _temaEfetivoAuto() : tema;
    _aplicarCSS(temaEfetivo);
    salvarTema(tema);           // persiste 'auto' ou tema fixo
    appStore.set({ tema });
    if (tema === 'auto') _iniciarTimer(); else _pararTimer();
    _atualizarBotao(tema);
    _syncFT(temaEfetivo);
}

export function aplicarTemaInicial() {
    const salvo = carregarTema();
    if (salvo) { aplicarTema(salvo); return; }
    const prefClaro = window.matchMedia?.('(prefers-color-scheme: light)').matches;
    aplicarTema(prefClaro ? 'arctic' : 'escuro');
}

export function ciclarTema() {
    darFeedback();
    const atual = appStore.get('tema') || carregarTema() || 'escuro';
    const idx   = TEMAS.indexOf(atual);
    aplicarTema(TEMAS[(idx === -1 ? 1 : idx + 1) % TEMAS.length]);
}
