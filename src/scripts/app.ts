import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Tema: switch claro/oscuro ---------------- */
// Sin preferencia guardada sigue al sistema; al usar el switch se recuerda la elección.
const themeSw = $('#theme')!;
const root = document.documentElement;
const syncSwitch = () => themeSw.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));
syncSwitch();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark' || saved === 'light') return;
  root.dataset.theme = e.matches ? 'dark' : 'light';
  syncSwitch();
});
// Cambio instantáneo como Bootstrap: se congelan las transiciones de la página durante el cambio
// para que todo cambie de color a la vez (solo el switch anima).
themeSw.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.classList.add('theme-swap');
  root.dataset.theme = next;
  localStorage.setItem('theme', next);
  syncSwitch();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-swap')));
});

/* ---------------- Sidebar móvil ---------------- */
const menu = $('#menu')!;
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(document.body.classList.toggle('sb-open'))));
$$('.sb a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('sb-open')));

/* ---------------- Spotlight (⌘K / Ctrl+K / "/") ---------------- */
type Item = { u: string; i: string; t: string; p?: string; c: string; d: string; k: string; nt: string; nh: string };
const dlg = $<HTMLDialogElement>('#search')!;
const panel = $('.spot-panel', dlg)!;
const input = $<HTMLInputElement>('#sq')!;
const results = $('#sr')!;
const strip = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const SUGGESTED = ['/bujia', '/frenos', '/acelerador', '/aceite-motor', '/mantenimiento', '/servicios', '/tramites', '/accesorios'];
let index: Item[] | undefined;
let active = 0;

async function loadIndex() {
  if (index) return index;
  const raw: Omit<Item, 'nt' | 'nh'>[] = await (await fetch('/search.json')).json();
  return (index = raw.map((r) => ({ ...r, nt: strip(`${r.t} ${r.p ?? ''}`), nh: strip(`${r.t} ${r.p ?? ''} ${r.d} ${r.k} ${r.c}`) })));
}

/** Resalta términos sin importar acentos (NFC: quitar tildes conserva la longitud, los índices coinciden). */
function highlight(text: string, terms: string[]) {
  const norm = strip(text.normalize('NFC'));
  const marks = new Array<boolean>(text.length).fill(false);
  for (const t of terms) for (let i = norm.indexOf(t); i !== -1; i = norm.indexOf(t, i + 1)) marks.fill(true, i, i + t.length);
  let out = '';
  let open = false;
  [...text.normalize('NFC')].forEach((ch, i) => {
    if (marks[i] !== open) { out += marks[i] ? '<mark>' : '</mark>'; open = marks[i]; }
    out += esc(ch);
  });
  return open ? out + '</mark>' : out;
}

function score(it: Item, terms: string[]) {
  let s = 0;
  for (const t of terms) {
    if (!it.nh.includes(t)) return -1;
    if (it.nt.startsWith(t)) s += 10;
    else if (it.nt.includes(t)) s += 5;
    else s += 1;
  }
  return s + (it.p ? 0 : 2); // páginas antes que subtítulos a igualdad
}

function row(it: Item, terms: string[], i: number) {
  const sub = it.p ? `${esc(it.p)} › ${highlight(it.d, terms)}` : highlight(it.d, terms);
  return `<a class="spot-item" role="option" href="${it.u}" data-i="${i}"><span class="ic">${it.i}</span><span><b>${highlight(it.t, terms)}</b><small>${sub}</small></span><span class="go">↵</span></a>`;
}

async function render() {
  const idx = await loadIndex();
  const terms = strip(input.value).split(/\s+/).filter(Boolean);
  let groups: [string, Item[]][];
  if (!terms.length) {
    groups = [['Sugerencias', SUGGESTED.map((u) => idx.find((x) => x.u === u)!).filter(Boolean)]];
  } else {
    const hits = idx
      .map((it) => [it, score(it, terms)] as const)
      .filter(([, s]) => s >= 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([it]) => it);
    const byCat = new Map<string, Item[]>();
    hits.slice(1).forEach((h) => byCat.set(h.c, [...(byCat.get(h.c) ?? []), h]));
    groups = hits.length ? [['Mejor resultado', [hits[0]]], ...byCat] : [];
  }
  let n = 0;
  results.innerHTML = groups.length
    ? groups.map(([g, list]) => `<div class="spot-group">${g}</div>${list.map((it) => row(it, terms, n++)).join('')}`).join('')
    : `<div class="spot-empty">Sin resultados para “${esc(input.value)}”</div>`;
  setActive(0);
  if (!reduced) gsap.fromTo($$('.spot-item, .spot-group', results), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.28, stagger: 0.018, ease: 'power2.out' });
}

function setActive(i: number) {
  const items = $$('.spot-item', results);
  if (!items.length) return;
  active = (i + items.length) % items.length;
  items.forEach((el, j) => el.classList.toggle('on', j === active));
  items[active].scrollIntoView({ block: 'nearest' });
}

function openSpot() {
  if (dlg.open) return input.select();
  dlg.showModal();
  input.value = '';
  render();
  input.focus();
  if (!reduced) gsap.fromTo(panel, { autoAlpha: 0, y: -24, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)' });
}

function closeSpot(then?: () => void) {
  const done = () => { dlg.close(); then?.(); };
  if (reduced) return done();
  gsap.to(panel, { autoAlpha: 0, y: -12, scale: 0.97, duration: 0.18, ease: 'power2.in', onComplete: done });
}

function go(a?: HTMLAnchorElement | null) {
  if (!a) return;
  closeSpot(() => (location.href = a.href));
}

input.addEventListener('input', render);
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
  else if (e.key === 'Enter') { e.preventDefault(); go($$<HTMLAnchorElement>('.spot-item', results)[active]); }
});
results.addEventListener('mousemove', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('.spot-item');
  if (a && Number(a.dataset.i) !== active) setActive(Number(a.dataset.i));
});
results.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('.spot-item');
  if (a) { e.preventDefault(); go(a); }
});
dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSpot(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg) closeSpot(); });
$('#open-search')!.addEventListener('click', openSpot);
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSpot(); }
  else if (e.key === '/' && !dlg.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '')) { e.preventDefault(); openSpot(); }
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('.search-btn kbd')!.textContent = 'Ctrl K';

/* ---------------- Animaciones GSAP ---------------- */
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  // Sidebar: entrada escalonada solo la primera vez de la sesión.
  if (!sessionStorage.getItem('sb-anim')) {
    sessionStorage.setItem('sb-anim', '1');
    gsap.from('.sb-top a, .sb summary, .sb details a', { autoAlpha: 0, x: -14, duration: 0.45, stagger: 0.012, ease: 'power2.out' });
  }
  if ($('.banner')) gsap.from('.banner', { yPercent: -100, autoAlpha: 0, duration: 0.6, ease: 'power3.out' });

  // Hero de inicio
  const h1 = $('.hero h1');
  if (h1) {
    const split = SplitText.create(h1, { type: 'chars,words', mask: 'words' });
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.set(h1, { visibility: 'visible' })
      .from(split.chars, { yPercent: 110, rotate: 8, duration: 0.9, stagger: 0.035, ease: 'back.out(1.6)' })
      .fromTo('.hero-copy p', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7 }, '-=0.55')
      .fromTo('.cta', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6 }, '-=0.45')
      .fromTo('.hero-art > *', { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'back.out(2.2)', stagger: { each: 0.035, from: 'random' } }, 0.2);

    // Flotación continua de los círculos
    $$('.hero-art > img').forEach((img) =>
      gsap.to(img, { y: gsap.utils.random(-7, 7), duration: gsap.utils.random(2.2, 4), repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.4 }),
    );
    // Parallax con el puntero
    const art = $('.hero-art');
    const hero = $('.hero')!;
    if (art) {
      const qx = gsap.quickTo(art, 'x', { duration: 0.8, ease: 'power3' });
      const qy = gsap.quickTo(art, 'y', { duration: 0.8, ease: 'power3' });
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        qx(((e.clientX - r.left) / r.width - 0.5) * -24);
        qy(((e.clientY - r.top) / r.height - 0.5) * -24);
      });
    }
    // Botón magnético
    const pill = $('.pill');
    if (pill) {
      const px = gsap.quickTo(pill, 'x', { duration: 0.4, ease: 'power3' });
      const py = gsap.quickTo(pill, 'y', { duration: 0.4, ease: 'power3' });
      pill.addEventListener('pointermove', (e) => {
        const r = pill.getBoundingClientRect();
        px((e.clientX - r.left - r.width / 2) * 0.25);
        py((e.clientY - r.top - r.height / 2) * 0.35);
      });
      pill.addEventListener('pointerleave', () => { px(0); py(0); });
      pill.addEventListener('pointerenter', () => gsap.fromTo('.pill span', { rotate: 0 }, { rotate: 360, duration: 0.6, ease: 'power2.out' }));
    }
  }

  // Título de página de documentación
  const docH1 = $('article.content h1');
  if (docH1 && !h1) {
    const split = SplitText.create(docH1, { type: 'words', mask: 'words' });
    gsap.from(split.words, { yPercent: 100, duration: 0.7, stagger: 0.05, ease: 'power3.out' });
    gsap.from('.crumbs, .lead', { autoAlpha: 0, y: 10, duration: 0.5, delay: 0.25 });
  }

  // Revelado al hacer scroll
  const reveal = $$('.quick > div, .card, h2.group, .specs, ol.steps li, .figs figure, .callout, .tbl:not(.specs), article h2, .content > p, .content ul, .pager a, .logform');
  gsap.set(reveal, { autoAlpha: 0, y: 26 });
  ScrollTrigger.batch(reveal, {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.65, stagger: 0.06, ease: 'power3.out', overwrite: true }),
  });

  // Tilt 3D en tarjetas
  $$('.card').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
    const ic = $('.ic', card);
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 12);
      rx(((e.clientY - r.top) / r.height - 0.5) * -12);
    });
    card.addEventListener('pointerenter', () => ic && gsap.to(ic, { scale: 1.25, rotate: -10, duration: 0.35, ease: 'back.out(3)' }));
    card.addEventListener('pointerleave', () => { rx(0); ry(0); ic && gsap.to(ic, { scale: 1, rotate: 0, duration: 0.35 }); });
  });

  // Barra de progreso de lectura
  if ($('article.content')) {
    const bar = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'progress' }));
    gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  }
});

// Resaltado de "En esta página" (también sin animaciones)
// Cada subtítulo queda activo desde que cruza el 30% de la pantalla hasta que lo cruza el siguiente.
const tocLinks = $$<HTMLAnchorElement>('.toc a[href^="#"]').filter((a) => a.hash.length > 1);
const tocHeads = tocLinks.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!);
tocHeads.forEach((h, i) =>
  ScrollTrigger.create({
    trigger: h,
    start: 'top 30%',
    endTrigger: tocHeads[i + 1] ?? document.body,
    end: tocHeads[i + 1] ? 'top 30%' : 'bottom bottom',
    onToggle: (self) => self.isActive && tocLinks.forEach((x, j) => x.classList.toggle('on', j === i)),
  }),
);

// Al llegar con #ancla (p. ej. desde el buscador), re-posicionar tras preparar las animaciones.
if (location.hash.length > 1) {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) requestAnimationFrame(() => { ScrollTrigger.refresh(); target.scrollIntoView(); });
}

// Scroll suave a anclas
$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const target = a.hash.length > 1 ? document.getElementById(decodeURIComponent(a.hash.slice(1))) : document.body;
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash || location.pathname);
  }),
);
