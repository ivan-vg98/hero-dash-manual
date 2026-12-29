import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { asset, page } from './url';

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
type Entry = { u: string; i: string; t: string; p?: string; c: string; k?: string; f: string[]; g?: [string, string][] };
/** nt/nk/nf: título, contexto y fragmentos sin acentos ni mayúsculas. */
type Item = Entry & { nt: string; nk: string; nf: string[] };
const dlg = $<HTMLDialogElement>('#search')!;
const panel = $('.spot-panel', dlg)!;
const input = $<HTMLInputElement>('#sq')!;
const results = $('#sr')!;
const strip = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const SUGGESTED = ['/partes', '/bujia', '/frenos', '/acelerador', '/aceite-motor', '/mantenimiento', '/servicios', '/tramites', '/accesorios'].map(page);
const STOP = new Set('a al como con cual cuando cuanta cuantas cuanto cuantos cada de del donde el en es esta estan la las le lleva lo los mi para por que se su un una y'.split(' '));
let index: Item[] | undefined;
let active = 0;

async function loadIndex() {
  if (index) return index;
  const raw: Entry[] = await (await fetch(asset('/search.json'))).json();
  return (index = raw.map((r) => ({ ...r, nt: strip(r.t), nk: strip(`${r.k ?? ''} ${r.p ?? ''} ${r.c}`), nf: r.f.map((x) => strip(x.normalize('NFC'))) })));
}

/** Palabras útiles de la consulta: sin signos ni conectores y en singular ("¿dónde están las bujías?" → "bujia"). */
function parseTerms(query: string) {
  const words = strip(query).split(/[\s¿?¡!,;:"()]+/).filter(Boolean);
  const useful = words.filter((w) => !STOP.has(w));
  return (useful.length ? useful : words).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));
}

/** Posición del término al inicio de una palabra ("gas" no coincide con "desgaste"), o -1. */
function wordAt(norm: string, term: string, from = 0) {
  let i = norm.indexOf(term, from);
  while (i > 0 && /[a-z]/.test(norm[i - 1])) i = norm.indexOf(term, i + 1);
  return i;
}

/** Resalta términos sin importar acentos (NFC: quitar tildes conserva la longitud, los índices coinciden). */
function highlight(text: string, terms: string[]) {
  const nfc = text.normalize('NFC');
  const norm = strip(nfc);
  const marks = new Array<boolean>(nfc.length).fill(false);
  for (const t of terms) for (let i = wordAt(norm, t); i !== -1; i = wordAt(norm, t, i + 1)) marks.fill(true, i, i + t.length);
  let out = '';
  let open = false;
  // Por unidad UTF-16, igual que los índices de indexOf (los emoji ocupan dos).
  for (let i = 0; i < nfc.length; i++) {
    if (marks[i] !== open) { out += marks[i] ? '<mark>' : '</mark>'; open = marks[i]; }
    out += esc(nfc[i]);
  }
  return open ? out + '</mark>' : out;
}

/** hits = términos encontrados; s = relevancia según dónde aparecen. */
function score(it: Item, terms: string[]) {
  let hits = 0;
  let s = it.p ? 0 : 2; // páginas antes que subtítulos a igualdad
  for (const t of terms) {
    // Un fragmento que empieza con el término suele ser el dato buscado ("Peso en vacío: 110 kg").
    // La primera palabra clave es el sinónimo principal y vale como el título ("gasolina" → Combustible);
    // a igualdad gana el manual sobre las herramientas, que van al final del índice ("gas" → Combustible, no Gastos).
    const pts = it.nt.startsWith(t) || it.nk.startsWith(t) ? 10
      : wordAt(it.nt, t) >= 0 || it.nf.some((f) => f.startsWith(t)) ? 6
      : wordAt(it.nk, t) >= 0 ? 3
      : it.nf.some((f) => wordAt(f, t) >= 0) ? 1 : 0;
    if (pts) hits++;
    s += pts;
  }
  // Todo junto en una misma frase: probablemente es la respuesta.
  if (terms.length > 1 && it.nf.some((f) => terms.every((t) => wordAt(f, t) >= 0))) s += 4;
  return { it, hits, s };
}

/** Los n fragmentos que más coinciden (sin coincidencias: el resumen), recortados para que se vea el término. */
function snippets(it: Item, terms: string[], n: number) {
  return it.f
    .map((text, i) => {
      const found = terms.map((t) => wordAt(it.nf[i], t)).filter((at) => at >= 0);
      return { text: text.normalize('NFC'), hits: found.length, at: found.length ? Math.min(...found) : 0 };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, n)
    .map(({ text, at }) => `<small>${highlight(at > 90 ? `…${text.slice(text.lastIndexOf(' ', at - 40) + 1)}` : text, terms)}</small>`)
    .join('');
}

function row(it: Item, terms: string[], i: number) {
  const top = terms.length > 0 && i === 0; // el mejor resultado va en grande
  const fig = it.g?.find(([, caption]) => terms.some((t) => wordAt(strip(caption), t) >= 0)) ?? it.g?.[0];
  const thumb = fig ? `<img class="th" src="${asset(`/img/${fig[0]}.webp`)}" alt="" loading="lazy" decoding="async" />` : `<span class="th">${it.i}</span>`;
  const crumb = esc(it.p ? `${it.c} › ${it.p}` : it.c);
  return `<a class="spot-item${top ? ' top' : ''}" role="option" href="${it.u}" data-i="${i}">${thumb}<span class="tx"><b>${highlight(it.t, terms)}</b><i>${it.i} ${crumb}</i>${snippets(it, terms, top ? 3 : 1)}</span><span class="go">↵</span></a>`;
}

async function render(animate = false) {
  const idx = await loadIndex();
  const terms = parseTerms(input.value);
  let groups: [string, Item[]][];
  if (!terms.length) {
    groups = [['Sugerencias', SUGGESTED.map((u) => idx.find((x) => x.u === u)!).filter(Boolean)]];
  } else {
    const scored = idx.map((it) => score(it, terms));
    const most = Math.max(...scored.map((x) => x.hits)); // si nada contiene todos los términos, lo que contenga más
    const hits = scored
      .filter((x) => x.hits > 0 && x.hits === most)
      .sort((a, b) => b.s - a.s)
      .slice(0, 14)
      .map((x) => x.it);
    const byCat = new Map<string, Item[]>();
    hits.slice(1).forEach((h) => byCat.set(h.c, [...(byCat.get(h.c) ?? []), h]));
    groups = hits.length ? [[most === terms.length ? 'Mejor resultado' : 'Sin coincidencia exacta · lo más parecido', [hits[0]]], ...byCat] : [];
  }
  let n = 0;
  results.innerHTML = groups.length
    ? groups.map(([g, list]) => `<div class="spot-group">${g}</div>${list.map((it) => row(it, terms, n++)).join('')}`).join('')
    : `<div class="spot-empty">Sin resultados para “${esc(input.value)}”<br />Prueba con el nombre de la pieza o la falla: “bujía”, “no arranca”, “presión”.</div>`;
  results.scrollTop = 0;
  setActive(0);
  if (animate && !reduced) gsap.fromTo($$('.spot-item, .spot-group', results), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.28, stagger: 0.018, ease: 'power2.out' });
}

// Espera a que se deje de escribir; mientras tanto quedan los resultados anteriores y gira el spinner.
const SEARCH_DELAY = 350;
let timer: number | undefined;
const setBusy = (on: boolean) => results.setAttribute('aria-busy', String(on));

function cancelSearch() {
  clearTimeout(timer);
  timer = undefined;
  setBusy(false);
}

function queueSearch() {
  clearTimeout(timer);
  setBusy(true);
  timer = window.setTimeout(searchNow, SEARCH_DELAY);
}

async function searchNow() {
  clearTimeout(timer);
  timer = undefined;
  try {
    await render();
  } finally {
    if (timer === undefined) setBusy(false); // si se siguió escribiendo, hay otra búsqueda en espera
  }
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
  render(true);
  input.focus();
  // opacity y no autoAlpha: con visibility:hidden el input pierde el foco y no se puede escribir.
  if (!reduced) gsap.fromTo(panel, { opacity: 0, y: -24, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)' });
}

function closeSpot(then?: () => void) {
  cancelSearch();
  const done = () => { dlg.close(); then?.(); };
  if (reduced) return done();
  gsap.to(panel, { opacity: 0, y: -12, scale: 0.97, duration: 0.18, ease: 'power2.in', onComplete: done });
}

function go(a?: HTMLAnchorElement | null) {
  if (!a) return;
  closeSpot(() => (location.href = a.href));
}

input.addEventListener('input', queueSearch);
input.addEventListener('keydown', async (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
  else if (e.key === 'Enter') {
    e.preventDefault();
    if (results.getAttribute('aria-busy') === 'true') await searchNow(); // no abrir un resultado de la búsqueda anterior
    go($$<HTMLAnchorElement>('.spot-item', results)[active]);
  }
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

  // Revelado al hacer scroll
  // Solo lo que está debajo del pliegue: lo visible al llegar no parpadea al cambiar de página.
  const reveal = $$('.quick > div, .card, h2.group, .specs, ol.steps li, .figs figure, .callout, .tbl:not(.specs), article h2, .content > p, .blk-txt > p, .content ul, .pager a, .logform, .part').filter(
    (el) => el.getBoundingClientRect().top > innerHeight,
  );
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
