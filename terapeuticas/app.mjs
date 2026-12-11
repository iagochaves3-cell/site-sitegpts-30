import {calculate} from './calculators.mjs';
import {hydrationPage} from './hydration.mjs';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const iconPaths={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>',book:'<path d="M12 5v16m0-16C8 2 4 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 1Z"/>',pill:'<path d="M8 16 16 8m-10 12a6 6 0 0 1-2-10l6-6a6 6 0 0 1 10 6l-6 6-4 4a6 6 0 0 1-4 0Z"/>',calc:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h1m6 0h1m-8 5h1m6 0h1"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',layers:'<path d="m12 3 10 6-10 6L2 9Zm-10 11 10 6 10-6M2 19l10 6 10-6" transform="translate(0 -1) scale(1 .9)"/>',history:'<path d="M3 4v6h6M3 10a9 9 0 1 1 0 5m9-9v6l4 2"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6 6-6-6 6-6"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v12h5"/>',print:'<path d="M6 8V2h12v6M6 17H3V8h18v9h-3M6 14h12v8H6Z"/>',external:'<path d="M14 3h7v7M21 3 10 14M10 3H3v18h18v-7"/>',check:'<path d="m4 12 5 5L20 6"/>',pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>'};
const icon=(name,fill=false)=>`<svg viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.book}</svg>`;
function icons(){document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));}
icons();
let db,items=[],routeToken=0,query='',kindFilter='all',categoryFilter='',page=0,activeCalc='infusion',currentRecord=null;
let favorites;try{favorites=new Set(JSON.parse(localStorage.getItem('terapias:favorites')||'[]'));}catch{favorites=new Set;}
const recordCache=new Map;
const stageLabels={researched:'Pesquisa dirigida por IA · 23/10/2026',reviewed:'Revisão documental por IA',partial:'Revisão parcial documentada',documentary:'Acervo documental'};
const routeNames={inicio:'Visão geral',protocolos:'Protocolos',medicamentos:'Medicamentos',soroterapia:'Soroterapia',calculadoras:'Calculadoras',favoritos:'Favoritos',fontes:'Fontes e diretrizes',acervo:'Anexos do acervo',revisoes:'Revisões e método',busca:'Busca no acervo',ler:'Leitura clínica'};
