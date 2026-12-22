import { sections, slugify } from '../data/manual';
import { page } from '../scripts/url';

// Índice tipo Spotlight: una entrada por página y otra por cada subtítulo (enlace directo al ancla).
// u = url, i = icono, t = título, p = página padre (solo subtítulos), c = categoría, d = descripción, k = texto buscable
export function GET() {
  const idx = sections.flatMap((s) => [
    { u: page(`/${s.slug}`), i: s.icon, t: s.title, c: s.cat, d: s.summary, k: `${s.keywords} ${(s.specs ?? []).flat().join(' ')}` },
    ...s.blocks
      .filter((b) => b.h)
      .map((b) => ({
        u: page(`/${s.slug}#${slugify(b.h!)}`),
        i: s.icon,
        t: b.h!,
        p: s.title,
        c: s.cat,
        d: b.p ?? b.steps?.[0] ?? b.list?.[0] ?? '',
        k: [...(b.steps ?? []), ...(b.list ?? []), b.p ?? '', ...(b.imgs ?? []).map((x) => x[1])].join(' '),
      })),
  ]);
  const tools = [
    { u: page('/partes'), i: '🛵', t: 'Conoce tu moto', c: 'Herramientas', d: 'Ubica las partes: qué se cambia, qué se ajusta y por dónde', k: 'partes piezas ubicacion donde esta identificar overview filtro aceite chicote carburador amortiguador bujia bateria varilla tapon drenaje' },
    { u: page('/servicios'), i: '🗒️', t: 'Mis servicios', c: 'Herramientas', d: 'Calculadora de próximo mantenimiento y bitácora', k: 'bitacora registro km kilometraje proximo servicio calculadora' },
    { u: page('/tramites'), i: '💳', t: 'Gastos y trámites', c: 'Herramientas', d: 'Tenencia, placas, seguro, verificación y gastos con vencimientos', k: 'gastos tenencia refrendo placas tarjeta circulacion seguro poliza verificacion licencia multa vencimiento renovar pago dinero' },
    { u: page('/accesorios'), i: '🧰', t: 'Mis accesorios', c: 'Herramientas', d: 'Documenta ligas, cubrepuños, cubreasientos y más', k: 'accesorios ligas pulpos cubrepuños cubrepunos puños cubreasiento funda asiento baul parrilla defensa slider usb alarma calcas' },
  ];
  return new Response(JSON.stringify([...idx, ...tools]), { headers: { 'Content-Type': 'application/json' } });
}
