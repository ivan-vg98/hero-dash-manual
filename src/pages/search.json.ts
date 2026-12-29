import { parts, sections, slugify, type Block } from '../data/manual';
import { page } from '../scripts/url';

/** Fila de tabla como frase: "Batería: 12V-4Ah" o "Choque — Si falla: En ON · Acción: Pasar a OFF". */
const rowText = ([first, ...cells]: string[], head: string[]) =>
  cells.length === 1 ? `${first}: ${cells[0]}` : `${first} — ${cells.map((c, i) => `${head[i + 1]}: ${c}`).join(' · ')}`;

/** Todo el texto de un bloque en fragmentos cortos: el buscador muestra los que coinciden. */
const fragments = (b: Block) => [
  ...(b.p ? [b.p] : []),
  ...(b.steps ?? []),
  ...(b.list ?? []),
  ...(b.table?.rows.map((r) => rowText(r, b.table!.head)) ?? []),
  ...(b.warn ? [`⚠️ ${b.warn}`] : []),
  ...(b.note ? [`ℹ️ ${b.note}`] : []),
  ...(b.imgs ?? []).map(([, caption]) => caption),
];

// Índice tipo Spotlight: una entrada por página, por subtítulo (enlace directo al ancla) y por pieza.
// u = url, i = icono, t = título, p = página padre, c = categoría, k = sinónimos, f = fragmentos (el primero es el resumen),
// g = figuras [archivo, pie]
export function GET() {
  const idx = sections.flatMap((s) => {
    const cover = s.blocks.find((b) => b.imgs)?.imgs!.slice(0, 1);
    const loose = s.blocks.filter((b) => !b.h);
    return [
      {
        u: page(`/${s.slug}`), i: s.icon, t: s.title, c: s.cat, k: s.keywords, g: cover,
        f: [s.summary, ...(s.specs ?? []).map(([k, v]) => `${k}: ${v}`), ...loose.flatMap(fragments)],
      },
      ...s.blocks
        .filter((b) => b.h)
        .map((b) => ({ u: page(`/${s.slug}#${slugify(b.h!)}`), i: s.icon, t: b.h!, p: s.title, c: s.cat, f: fragments(b), g: b.imgs ?? cover })),
    ];
  });
  const pieces = parts.map((p, i) => ({
    u: page(`/partes#part-${i}`), i: p.icon, t: p.name, p: 'Conoce tu moto', c: 'Piezas',
    f: [`📍 ${p.where}`, p.what, ...(p.spec ? [p.spec] : []), ...(p.interval ? [`⏱ ${p.interval}`] : [])],
    g: p.img && [[p.img, p.name]],
  }));
  const tools = [
    { u: page('/partes'), i: '🛵', t: 'Conoce tu moto', c: 'Herramientas', f: ['Ubica las partes: qué se cambia, qué se ajusta y por dónde'], g: [['side-left', 'Lado izquierdo']], k: 'partes piezas ubicacion donde esta identificar overview filtro aceite chicote carburador amortiguador bujia bateria varilla tapon drenaje' },
    { u: page('/servicios'), i: '🗒️', t: 'Mis servicios', c: 'Herramientas', f: ['Calculadora de próximo mantenimiento y bitácora'], k: 'bitacora registro km kilometraje proximo servicio calculadora' },
    { u: page('/tramites'), i: '💳', t: 'Gastos y trámites', c: 'Herramientas', f: ['Tenencia, placas, seguro, verificación y gastos con vencimientos'], k: 'gastos tenencia refrendo placas tarjeta circulacion seguro poliza verificacion licencia multa vencimiento renovar pago dinero' },
    { u: page('/accesorios'), i: '🧰', t: 'Mis accesorios', c: 'Herramientas', f: ['Documenta ligas, cubrepuños, cubreasientos y más'], k: 'accesorios ligas pulpos cubrepuños cubrepunos puños cubreasiento funda asiento baul parrilla defensa slider usb alarma calcas' },
  ];
  return new Response(JSON.stringify([...idx, ...pieces, ...tools]), { headers: { 'Content-Type': 'application/json' } });
}
