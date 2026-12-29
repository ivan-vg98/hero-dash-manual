import { page } from '../scripts/url';

// Contenido extraído del Manual de Usuario Hero DASH 125 (Colombia).
// "page" = número de página impresa en el manual original.

export type Block = {
  h?: string;
  p?: string;
  steps?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  warn?: string;
  note?: string;
  /** [archivo en /public/img sin extensión, pie de foto] */
  imgs?: [string, string][];
};

export type Section = {
  slug: string;
  title: string;
  icon: string;
  cat: 'Técnico' | 'Básico' | 'Referencia';
  summary: string;
  keywords: string;
  page: string;
  specs?: [string, string][];
  blocks: Block[];
};

/** Id de ancla para subtítulos (compartido por la página y el índice de búsqueda). */
export const slugify = (h: string) =>
  h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Destino dentro del manual: [slug de la sección, subtítulo opcional]. */
export type Target = [string, string?];

/** Enlace a la sección; falla el build si el subtítulo no existe (evita anclas rotas). */
export const sectionHref = ([slug, heading]: Target) => {
  const s = sections.find((x) => x.slug === slug);
  if (!s) throw new Error(`Enlace a sección inexistente: ${slug}`);
  if (!heading) return page(`/${slug}`);
  if (!s.blocks.some((b) => b.h === heading)) throw new Error(`Subtítulo inexistente en /${slug}: ${heading}`);
  return page(`/${slug}#${slugify(heading)}`);
};

/** Datos rápidos del inicio: [nombre, valor, sección que lo explica (si la hay)]. */
export const quickSpecs: [string, string, Target?][] = [
  ['Bujía', 'Champion RG8YC · 0.8–0.9 mm', ['bujia']],
  ['Ralentí', '1700 ± 200 rpm (i3s OFF)', ['ralenti']],
  ['Válvulas (frío)', 'Adm. 0.14 mm · Esc. 0.14 mm'],
  ['Aceite motor', '10W30 SL JASO MA · 0.70 L drenaje', ['aceite-motor']],
  ['Aceite transmisión', '10W30 SJ · 0.10 L drenaje', ['aceite-transmision']],
  ['Juego acelerador', '0–3 mm', ['acelerador', 'Ajuste en el puño (lado manillar)']],
  ['Juego frenos', '10–20 mm en punta de palanca', ['frenos']],
  ['Llantas (solo)', 'Del. 22 psi · Tras. 29 psi', ['llantas', 'Presión en frío']],
  ['Llantas (con parrillero)', 'Del. 22 psi · Tras. 36 psi', ['llantas', 'Presión en frío']],
  ['Batería', '12V-4Ah ETZ-5 MF', ['bateria-fusibles']],
  ['Fusibles', '15A + 10A ×2', ['bateria-fusibles', 'Cambio de fusible']],
  ['Tanque', '5.5 L', ['combustible']],
];

/** Pieza o punto de servicio para la página "Conoce tu moto". */
export type Part = {
  name: string;
  icon: string;
  group: 'consumible' | 'ajuste' | 'entrada';
  where: string;
  what: string;
  spec?: string;
  interval?: string;
  img?: string;
  to: Target;
  /** Ubicación en el dibujo: lado L/R y posición (% de la página original del manual). */
  spot?: ['L' | 'R', number, number];
};

export const partGroups: [Part['group'], string, string][] = [
  ['consumible', '🔁', 'Se sustituyen'],
  ['ajuste', '🎚️', 'Ajustes y calibraciones'],
  ['entrada', '🚪', 'Entradas, tapones y accesos'],
];

export const parts: Part[] = [
  // ---- Se sustituyen ----
  { name: 'Aceite de motor', icon: '🛢️', group: 'consumible', where: 'Se llena por el orificio de la varilla, lado derecho del motor.', what: 'Revisar nivel a diario; cambiar con el motor caliente.', spec: 'SAE 10W-30 SL (JASO MA) · 0.70 L', interval: 'Cambio cada 6000 km', img: 'p66-1', to: ['aceite-motor', 'Cambio de aceite y limpieza de malla'], spot: ['R', 33, 51] },
  { name: 'Malla del filtro de aceite', icon: '🕸️', group: 'consumible', where: 'Tapa con resorte bajo el cárter, junto al perno de drenaje.', what: 'Se lava (no se cambia) en cada cambio de aceite; revisar O-ring.', interval: 'Cada cambio de aceite', img: 'p67-2', to: ['aceite-motor', 'Cambio de aceite y limpieza de malla'], spot: ['R', 38, 57] },
  { name: 'Aceite de transmisión final', icon: '⚙️', group: 'consumible', where: 'Caja de engranes en el cubo de la rueda trasera, lado izquierdo.', what: 'Drenar por el perno inferior y llenar por el de control hasta el borde.', spec: 'SAE 10W-30 SJ · 0.10 L', interval: 'Cada 10 000 km o 1 año', img: 'p68-1', to: ['aceite-transmision'], spot: ['L', 74, 57] },
  { name: 'Filtro de aire', icon: '🌬️', group: 'consumible', where: 'Caja del filtro sobre la transmisión, bajo la cubierta del cuerpo.', what: 'Elemento viscoso: no soplar ni lavar; reemplazar.', interval: 'Inspección 12 000 km · cambio 15 000 km', img: 'p62-2', to: ['filtro-aire', 'Filtro principal'], spot: ['L', 70, 45] },
  { name: 'Filtro de aire secundario', icon: '🧽', group: 'consumible', where: 'Junto a la válvula de succión de aire (ASV), bajo la cubierta del cuerpo.', what: 'Lavar con solvente no inflamable y aceitar con SAE-90.', interval: 'Limpiar en cada servicio', img: 'p63-3', to: ['filtro-aire', 'Filtro de aire secundario (sistema ASV)'] },
  { name: 'Bujía', icon: '⚡', group: 'consumible', where: 'En la culata, se llega quitando la cubierta central.', what: 'Limpiar y calibrar; cambiar si hay erosión o depósitos fuertes.', spec: 'Champion RG8YC · 0.8–0.9 mm', interval: 'Calibrar cada servicio · cambio 12 000 km', img: 'p69-1', to: ['bujia', 'Calibración'], spot: ['L', 54, 46] },
  { name: 'Líquido de frenos', icon: '💧', group: 'consumible', where: 'Depósito del cilindro maestro en el manillar derecho (solo versión disco).', what: 'Nivel sobre la marca MIN; no mezclar DOT 3 con DOT 4.', spec: 'DOT 3 o DOT 4', interval: 'Cambio cada 2 años o 30 000 km', img: 'p22-1', to: ['frenos', 'Disco delantero: líquido y pastillas'], spot: ['R', 62, 19] },
  { name: 'Pastillas de freno (disco)', icon: '🛑', group: 'consumible', where: 'En la pinza de la rueda delantera.', what: 'Cambiar ambas cuando el desgaste llegue al fondo de la ranura.', interval: 'Inspección cada servicio', img: 'p23-1', to: ['frenos', 'Disco delantero: líquido y pastillas'], spot: ['L', 22, 52] },
  { name: 'Zapatas de freno (tambor)', icon: '🥁', group: 'consumible', where: 'Dentro del tambor de la rueda trasera (y delantera en versión tambor).', what: 'Cambiar cuando la flecha del brazo llega a la marca de referencia con freno a fondo.', interval: 'Inspección cada servicio', img: 'p70-3', to: ['frenos', 'Desgaste de zapatas (tambor)'], spot: ['R', 24, 59] },
  { name: 'Correa de transmisión', icon: '➰', group: 'consumible', where: 'Dentro de la tapa de la transmisión (CVT), lado izquierdo.', what: 'Trabajo de taller: inspección y cambio con herramienta especial.', interval: 'Inspección cada 6000 km · cambio 24 000 km', to: ['mantenimiento', 'Intervalos especiales'], spot: ['L', 64, 53] },
  { name: 'Batería', icon: '🔋', group: 'consumible', where: 'Detrás de la cubierta central delantera.', what: 'Sellada; desconectar primero (−) y conectar primero (+).', spec: '12V-4Ah ETZ-5 MF', img: 'p72-2', to: ['bateria-fusibles', 'Desmontaje'], spot: ['L', 34, 40] },
  { name: 'Fusibles', icon: '🧯', group: 'consumible', where: 'Dos portafusibles junto a la batería, con repuestos incluidos.', what: 'Cambiar por uno del mismo amperaje con la llave en OFF.', spec: '15A + 10A ×2', img: 'p73-1', to: ['bateria-fusibles', 'Cambio de fusible'] },
  { name: 'Bombillos', icon: '💡', group: 'consumible', where: 'Faro y posición tras la cubierta del faro; direccionales por debajo de los carenajes.', what: 'Usar solo la potencia especificada; no tocar el halógeno con los dedos.', spec: 'Faro 12V 35/35W halógeno', img: 'p75-1', to: ['bombillos', 'Faro y luz de posición'], spot: ['L', 29, 17] },
  { name: 'Llantas', icon: '🛞', group: 'consumible', where: 'Del. 90/90-12 · Tras. 90/100-10, sin cámara.', what: 'Cambiar al aparecer el indicador TWI o con cortes/ampollas.', spec: '22 psi del. · 29 psi tras. (36 con parrillero)', interval: 'Presión cada mes en frío', img: 'p27-1', to: ['llantas', 'Presión en frío'], spot: ['R', 86, 60] },
  { name: 'Aceite de la horquilla', icon: '🪜', group: 'consumible', where: 'Dentro de las barras de la suspensión delantera.', what: 'Trabajo de taller (requiere desarmar la horquilla).', spec: '103 ml por barra', interval: 'Cada 2 años o 20 000 km', to: ['suspension'], spot: ['R', 79, 47] },

  // ---- Ajustes y calibraciones ----
  { name: 'Chicote freno delantero (A, lado "1")', icon: '🔩', group: 'ajuste', where: 'Brazo del freno integrado, primera tuerca de ajuste.', what: 'Dejar 10–20 mm de juego libre en la punta de la palanca.', spec: 'Juego libre 10–20 mm', img: 'p23-4', to: ['frenos', 'Tipo tambor — Cable delantero derecho (A), lado "1"'] },
  { name: 'Chicote freno integrado (B, lado "2")', icon: '🔩', group: 'ajuste', where: 'Brazo del freno integrado, segunda tuerca de ajuste (palanca izquierda).', what: 'Abrir holgura en la junta y regresar media vuelta.', spec: 'Juego libre 10–20 mm', img: 'p24-2', to: ['frenos', 'Tipo tambor — Cable delantero izquierdo (B), lado "2"'], spot: ['L', 38, 19] },
  { name: 'Freno trasero', icon: '🔧', group: 'ajuste', where: 'Tuerca de ajuste en el brazo del freno trasero.', what: 'Girar la tuerca hasta 10–20 mm y asentar el corte en el pasador.', spec: 'Juego libre 10–20 mm', img: 'p24-1', to: ['frenos', 'Freno trasero'] },
  { name: 'Chicote del acelerador (puño)', icon: '🎚️', group: 'ajuste', where: 'Ajustador bajo la funda de goma junto al puño derecho.', what: 'Aflojar contratuerca y girar el ajustador.', spec: 'Juego libre 0–3 mm', img: 'p64-1', to: ['acelerador', 'Ajuste en el puño (lado manillar)'] },
  { name: 'Entrada al carburador: chicote y ralentí', icon: '🛠️', group: 'ajuste', where: 'Carburador bajo el compartimiento central (quitar compartimiento y cubierta del cuerpo).', what: 'Ajuste del chicote lado carburador y tornillo de tope para el ralentí (i3s en OFF, motor caliente).', spec: 'Ralentí 1700 ± 200 rpm', img: 'p70-2', to: ['ralenti'], spot: ['L', 60, 45] },
  { name: 'Interruptor i3s del acelerador', icon: '♻️', group: 'ajuste', where: 'Tras el panel lateral derecho del piso.', what: 'Con acelerador abierto solo debe verse la línea negra del émbolo.', spec: 'Movimiento 3–5 mm en el ajustador', img: 'p65-2', to: ['acelerador', 'Ajuste del interruptor i3s del acelerador'] },
  { name: 'Amortiguador trasero', icon: '🪝', group: 'ajuste', where: 'Entre el chasis y la transmisión, lado izquierdo.', what: 'El manual no trae ajuste de precarga para este modelo: solo inspección (empujar la agarradera trasera: movimiento suave y sin fugas). Si rebota o fuga, va al concesionario.', interval: 'Inspección cada servicio', to: ['suspension'], spot: ['L', 79, 47] },
  { name: 'Enfoque del faro', icon: '🔦', group: 'ajuste', where: 'Perno del faro, quitando la cubierta del faro.', what: 'Aflojar el perno y subir o bajar el haz frente a una pared.', img: 'p46-2', to: ['faro'] },
  { name: 'Holgura de válvulas', icon: '📏', group: 'ajuste', where: 'En la culata (tapa de válvulas).', what: 'Trabajo de taller; se mide en frío.', spec: 'Adm. 0.14 mm · Esc. 0.14 mm', interval: 'Inspección cada servicio', to: ['especificaciones', 'Motor'] },

  // ---- Entradas, tapones y accesos ----
  { name: 'Varilla de aceite (llenado)', icon: '📍', group: 'entrada', where: 'Lado derecho del motor, detrás del posapiés.', what: 'Medir sin enroscar; nivel entre marcas.', img: 'p66-1', to: ['aceite-motor', 'Revisar nivel (diario)'] },
  { name: 'Perno de drenaje de aceite', icon: '🔽', group: 'entrada', where: 'Parte baja del cárter.', what: 'Drenar con el motor caliente sobre un recipiente.', img: 'p67-1', to: ['aceite-motor', 'Cambio de aceite y limpieza de malla'] },
  { name: 'Pernos de control y drenaje de transmisión', icon: '🔽', group: 'entrada', where: 'Caja de transmisión final, cubo trasero izquierdo.', what: 'Usar arandelas de sello nuevas al reinstalar.', img: 'p68-1', to: ['aceite-transmision'] },
  { name: 'Tapa del tanque de gasolina', icon: '⛽', group: 'entrada', where: 'Bajo el asiento; se abre con la llave en FUEL OPEN.', what: 'No llenar sobre el cuello; alinear las flechas al cerrar.', spec: '5.5 L, sin plomo', img: 'p25-2', to: ['combustible'], spot: ['L', 72, 33] },
  { name: 'Tubo de drenaje del filtro de aire', icon: '🧪', group: 'entrada', where: 'Bajo la caja del filtro de aire.', what: 'Vaciar depósitos; más seguido con lluvia o tras lavar.', img: 'p63-2', to: ['filtro-aire', 'Tubo de drenaje del filtro'] },
  { name: 'Compartimiento central y herramientas', icon: '🧰', group: 'entrada', where: 'Bajo el asiento (llave en SEAT OPEN).', what: 'Aquí está el kit: destornillador, alicate, llave de bujía 16 mm, llave 14 mm. Quitarlo da acceso al motor.', img: 'p55-1', to: ['carenajes', '1. Compartimiento central (baúl)'], spot: ['L', 58, 34] },
];

/** Categorías de "Mis accesorios": [id, icono, etiqueta]. */
export const accessoryCats: [string, string, string][] = [
  ['ligas', '🪢', 'Ligas / pulpos'],
  ['cubrepunos', '🧤', 'Cubrepuños'],
  ['cubreasiento', '💺', 'Cubreasiento'],
  ['proteccion', '🛡️', 'Protección (defensas, slider)'],
  ['equipaje', '🎒', 'Equipaje (baúl, parrilla)'],
  ['iluminacion', '💡', 'Iluminación'],
  ['electronica', '🔌', 'Electrónica (USB, alarma, GPS)'],
  ['estetica', '✨', 'Estética (calcas, espejos)'],
  ['otro', '📦', 'Otro'],
];

/** Categorías de "Gastos y trámites": [id, icono, etiqueta, ¿suele vencer?]. */
export const expenseCats: [string, string, string, boolean][] = [
  ['tenencia', '🧾', 'Tenencia / refrendo', true],
  ['placas', '🪪', 'Placas / tarjeta de circulación', true],
  ['seguro', '🛡️', 'Seguro', true],
  ['verificacion', '✅', 'Verificación', true],
  ['licencia', '🎫', 'Licencia de manejo', true],
  ['multa', '🚨', 'Multa', false],
  ['servicio', '🔧', 'Servicio / refacciones', false],
  ['gasolina', '⛽', 'Gasolina', false],
  ['estacionamiento', '🅿️', 'Estacionamiento / pensión', false],
  ['otro', '📦', 'Otro', false],
];

/** Servicios periódicos: [nº, km desde, km hasta, destacado]. Después del 11, se repite el ciclo. */
export const serviceSchedule: [number, number, number, string][] = [
  [1, 500, 750, 'Cambio aceite motor + malla'],
  [2, 3000, 3500, 'Relleno aceite, revisión general'],
  [3, 6000, 6500, 'Cambio aceite + malla; correa y zapatas embrague (I)'],
  [4, 9000, 9500, 'Relleno; ensamble arranque (I)'],
  [5, 12000, 12500, 'Cambio aceite; BUJÍA (R); filtro aire (I/R); lubricar dirección'],
  [6, 15000, 15500, 'Relleno; FILTRO AIRE (R)'],
  [7, 18000, 18500, 'Cambio aceite; arranque (I)'],
  [8, 21000, 21500, 'Relleno; ensamble arranque (R)'],
  [9, 24000, 24500, 'Cambio aceite; BUJÍA (R); CORREA (R)'],
  [10, 27000, 27500, 'Relleno; filtro aire (I/R)'],
  [11, 30000, 30500, 'Cambio aceite; líquido de frenos (R)'],
];

export const sections: Section[] = [
  {
    slug: 'bujia',
    title: 'Bujía: calibración y cambio',
    icon: '⚡',
    cat: 'Técnico',
    summary: 'Calibración 0.8–0.9 mm, Champion RG8YC, apriete correcto.',
    keywords: 'bujia bujía calibrar calibracion holgura gap electrodo chispa champion rg8yc',
    page: '63',
    specs: [
      ['Bujía recomendada', 'Champion RG8YC (Federal Mogul)'],
      ['Holgura (gap)', '0.8 – 0.9 mm'],
      ['Herramienta', 'Llave de bujía 16 mm (kit de herramientas)'],
      ['Inspección', 'Cada servicio (3000 km): inspeccionar, limpiar, ajustar'],
      ['Reemplazo', 'Cada 12 000 km'],
    ],
    blocks: [
      {
        h: 'Desmontaje e inspección',
        steps: [
          'Retire la cubierta central (pág. 33 del manual).',
          'Desconecte la tapa del supresor de ruido (capuchón) de la bujía.',
          'Limpie la suciedad alrededor de la base de la bujía antes de aflojarla.',
          'Saque la bujía con la llave de bujía del kit de herramientas.',
          'Inspeccione electrodos y porcelana central: depósitos, erosión o carbón. Si la erosión o el depósito son fuertes, reemplácela. Si solo está sucia, límpiela con limpiador de bujías.',
        ],
        imgs: [['p69-2', '(1) Tapa supresor de ruido (capuchón)']],
      },
      {
        h: 'Calibración',
        steps: [
          'Mida la holgura con un calibrador de alambre (galgas).',
          'Debe quedar entre 0.8 y 0.9 mm.',
          'Si hay que ajustar, doble con cuidado solo el electrodo lateral (el de masa), nunca el central.',
        ],
        imgs: [['p69-1', 'Holgura de la bujía: 0.8–0.9 mm']],
      },
      {
        h: 'Instalación y apriete',
        steps: [
          'Con la arandela puesta, enrosque la bujía a mano hasta que asiente (evita dañar la rosca).',
          'Bujía nueva: apriete 1/2 vuelta con la llave para comprimir la arandela.',
          'Bujía usada (reinstalada): solo 1/8 – 1/4 de vuelta después de asentar.',
          'Vuelva a colocar el capuchón supresor de ruido.',
        ],
        warn: 'Nunca use una bujía con rango térmico distinto: puede dañar gravemente el motor. Una bujía floja se recalienta y también puede dañarlo.',
      },
    ],
  },
  {
    slug: 'ralenti',
    title: 'Ralentí (velocidad en neutro)',
    icon: '🔧',
    cat: 'Técnico',
    summary: '1700 ± 200 rpm, con tornillo de tope del acelerador e i3s en OFF.',
    keywords: 'ralenti ralentí neutro mínimo minimo rpm carburador tornillo tope',
    page: '63–64',
    specs: [['Ralentí', '1700 ± 200 rpm'], ['Interruptor i3s', 'OFF durante el ajuste']],
    blocks: [
      {
        h: 'Procedimiento',
        steps: [
          'Caliente el motor a temperatura de operación (≈10 minutos de manejo con paradas).',
          'Moto en soporte principal sobre superficie nivelada.',
          'Ponga el interruptor i3s en OFF.',
          'Arranque y deje en neutro unos minutos.',
          'Retire la cubierta del cuerpo (pág. 32).',
          'Gire el tornillo de tope del acelerador con un destornillador hasta obtener 1700 ± 200 rpm.',
        ],
        imgs: [['p70-2', '(1) Tornillo de tope del acelerador']],
        note: 'Siempre ajuste el ralentí con el i3s en OFF; si no, el motor se apagará solo.',
      },
    ],
  },
  {
    slug: 'frenos',
    title: 'Frenos: ajuste de chicotes y juego libre',
    icon: '🛑',
    cat: 'Técnico',
    summary: 'Juego libre 10–20 mm, ajuste de cables del freno integrado (IBS), disco y zapatas.',
    keywords: 'freno frenos chicote chicotes cable guaya juego libre palanca tuerca ajuste ibs integrado tambor disco pastillas zapatas liquido dot',
    page: '15–19, 64',
    specs: [
      ['Juego libre (punta de palanca)', '10 – 20 mm'],
      ['Freno delantero disco', 'Ø 190 mm, líquido DOT 3 o DOT 4'],
      ['Freno tambor', 'Zapata expansión interna Ø 130 mm'],
      ['Sistema', 'Integrado (IBS): palanca izquierda frena adelante y atrás'],
    ],
    blocks: [
      {
        p: 'Con la palanca de freno integrado (izquierda) actúan ambos frenos. El juego libre es la distancia que recorre la palanca antes de que el freno empiece a actuar. Medido en la punta, debe ser 10–20 mm.',
      },
      {
        h: 'Tipo tambor — Cable delantero derecho (A), lado "1"',
        steps: [
          'Empuje con la mano el brazo de freno integrado en la dirección indicada en el manual.',
          'Gire la primera tuerca de ajuste hasta que ya no gire a mano.',
          'Compruebe el juego libre de la palanca de freno delantero.',
          'Si es mayor de 20 mm, gire la tuerca de ajuste hasta lograr 10–20 mm.',
        ],
        imgs: [
          ['p23-4', '(4) Brazo de freno integrado · (5) Primera tuerca · (i) disminuye / (ii) aumenta juego'],
          ['p23-3', '(1) Palanca freno delantero · (3) Juego libre 10–20 mm'],
        ],
        note: 'Los lados "1" y "2" vienen marcados en el brazo de freno integrado.',
      },
      {
        h: 'Tipo tambor — Cable delantero izquierdo (B), lado "2"',
        steps: [
          'Oprima a mano el brazo de freno integrado en la dirección indicada.',
          'Gire la segunda tuerca de ajuste hasta que aparezca una abertura entre la junta y la ranura del primer lado del brazo.',
          'Logrado eso, gire la segunda tuerca media vuelta hacia la izquierda.',
          'Compruebe el juego libre de la palanca de freno integrado: 10–20 mm.',
        ],
        imgs: [
          ['p24-2', '(6) Segunda tuerca de ajuste · (7) Junta · (i) disminuye / (ii) aumenta juego'],
          ['p23-2', '(1) Palanca freno integrado · (3) Juego libre 10–20 mm'],
        ],
      },
      {
        h: 'Freno trasero',
        steps: [
          'Ajuste girando la tuerca de ajuste en el brazo del freno trasero.',
          'Si el juego es mayor de 20 mm, siga girando hasta 10–20 mm.',
          'Verifique que el corte de la tuerca quede asentado en el pasador de la junta del freno tras el ajuste final.',
          'Si no logra el ajuste por este método, vaya al concesionario.',
        ],
        imgs: [['p24-1', '(1) Tuerca de ajuste · (2) Brazo del freno']],
      },
      {
        h: 'Otras revisiones del chicote',
        list: [
          'Cable sin torceduras ni desgaste que pueda pegarse o fallar.',
          'Resorte del brazo y abrazadera en buen estado.',
          'Aplique el freno varias veces y verifique que la rueda gire libre al soltar.',
        ],
      },
      {
        h: 'Disco delantero: líquido y pastillas',
        list: [
          'Depósito en el manillar derecho (retire la cubierta del faro, pág. 39).',
          'Con el cilindro maestro paralelo al suelo, el nivel no debe bajar de la marca MIN.',
          'Bajada gradual = desgaste normal de pastillas. Bajada brusca = posible fuga: revisar.',
          'Pastillas: cambie el juego completo cuando el desgaste llegue al fondo de la ranura indicadora.',
          'Cambio de líquido: cada 2 años o 30 000 km.',
        ],
        imgs: [
          ['p22-1', '(1) Cilindro maestro · (2) Marca "MIN"'],
          ['p23-1', '(1) Ranura indicadora de desgaste de pastilla'],
        ],
        warn: 'No mezcle DOT 3 con DOT 4.',
      },
      {
        h: 'Desgaste de zapatas (tambor)',
        p: 'Al aplicar el freno, la flecha del brazo se mueve hacia la marca de referencia del panel. Si con el freno a fondo la flecha se alinea con la marca, cambie las zapatas.',
        imgs: [
          ['p70-1', 'Freno integrado (tambor): (1) Flecha · (2) Brazo · (3) Marca de referencia · (4) Panel'],
          ['p70-3', 'Freno trasero: (1) Flecha · (2) Brazo · (3) Marca de referencia · (4) Panel'],
        ],
      },
    ],
  },
  {
    slug: 'acelerador',
    title: 'Acelerador: chicote e interruptor i3s',
    icon: '🎚️',
    cat: 'Técnico',
    summary: 'Juego libre 0–3 mm en el puño, ajuste lado manillar y lado carburador, calibración del interruptor i3s.',
    keywords: 'acelerador chicote cable guaya juego libre puño mango carburador i3s interruptor embolo linea roja negra',
    page: '58–59',
    specs: [
      ['Juego libre del puño', '0 – 3 mm de rotación'],
      ['Movimiento en ajustador i3s', 'aprox. 3 – 5 mm'],
    ],
    blocks: [
      {
        h: 'Inspección del cable',
        list: [
          'El puño debe girar suave de totalmente abierto a totalmente cerrado.',
          'Compruebe con la dirección girada a tope a izquierda y derecha.',
          'Cable doblado, desgastado o mal direccionado: reemplazar o re-rutear.',
        ],
      },
      {
        h: 'Ajuste en el puño (lado manillar)',
        steps: [
          'Deslice la cubierta de goma.',
          'Afloje la contratuerca.',
          'Gire el ajustador: en un sentido disminuye y en el otro aumenta el juego libre.',
          'Deje 0–3 mm y apriete la contratuerca.',
        ],
        imgs: [['p64-1', '(2) Cubierta · (3) Contratuerca · (4) Ajustador · (A) disminuye / (B) aumenta juego']],
      },
      {
        h: 'Ajuste lado carburador (si no alcanza)',
        steps: [
          'Retire el compartimiento central (pág. 32).',
          'Deslice la cubierta, afloje la contratuerca y gire el ajustador.',
          'Apriete la contratuerca y verifique el juego en el puño.',
        ],
      },
      {
        h: 'Ajuste del interruptor i3s del acelerador',
        p: 'Hágalo si con i3s en ON: (i) la moto arranca solo con mucho recorrido de acelerador, o (ii) arranca con el juego libre / no se apaga en neutro.',
        steps: [
          'Moto en soporte principal.',
          'Primero ajuste el juego libre del acelerador a 0–3 mm.',
          'Compruebe el i3s; si sigue fallando, retire el panel lateral derecho del piso (pág. 38).',
          'Abra el acelerador a fondo.',
          'Observe el émbolo del interruptor i3s: la ranura NEGRA debe verse; la ROJA no debe asomar fuera del cuerpo del interruptor.',
          'Gire el ajustador i3s: horario = más juego libre, antihorario = menos juego libre (movimiento aprox. 3–5 mm).',
          'Reconfirme: solo la marca negra visible.',
        ],
        imgs: [
          ['p65-1', '(1) Línea roja · (2) Émbolo del interruptor i3s · (3) Cuerpo del interruptor · (4) Línea negra'],
          ['p65-2', '(5) Ajustador i3s · (A) horario: más juego · (B) antihorario: menos juego'],
        ],
      },
    ],
  },
  {
    slug: 'aceite-motor',
    title: 'Aceite de motor',
    icon: '🛢️',
    cat: 'Técnico',
    summary: 'Nivel con varilla, cambio cada 6000 km, limpieza de malla, 0.70 L.',
    keywords: 'aceite motor cambio varilla nivel malla filtro tapon drenaje 10w30 jaso capacidad',
    page: '60–61',
    specs: [
      ['Aceite', 'Hero 4T Plus SAE 10W-30 SL (JASO MA/MB)'],
      ['Al drenar', '0.70 L'],
      ['Al desarmar motor', '0.80 L'],
      ['Cambio', 'Cada 6000 km (rellenar/revisar cada 3000 km)'],
    ],
    blocks: [
      {
        h: 'Revisar nivel (diario)',
        steps: [
          'Moto en soporte principal, superficie nivelada, i3s en OFF.',
          'Arranque y deje en neutro unos minutos; apague y espere unos segundos.',
          'Saque la varilla, límpiela y vuelva a insertarla SIN enroscarla.',
          'Sáquela: el nivel debe estar entre las marcas superior e inferior.',
          'Si falta, agregue hasta la marca superior sin sobrellenar. Revise fugas.',
        ],
        imgs: [['p66-1', '(1) Marca SUPERIOR · (2) Marca INFERIOR · (3) Varilla']],
      },
      {
        h: 'Cambio de aceite y limpieza de malla',
        steps: [
          'Motor a temperatura de operación, moto en soporte principal.',
          'Retire la varilla y ponga un recipiente bajo el cárter.',
          'Quite el perno de drenaje.',
          'Quite la tapa de la malla del filtro: salen el resorte y la malla.',
          'Limpie la malla; revise malla, caucho de sello y O-ring de la tapa.',
          'Instale malla, resorte, tapa y el tapón de drenaje.',
          'Llene con 0.70 L del aceite recomendado e instale la varilla.',
          'i3s en OFF, arranque 2–3 min en neutro, apague y verifique nivel en la marca superior (moto vertical). Revise fugas.',
        ],
        imgs: [
          ['p67-1', '(1) Perno de drenaje'],
          ['p67-3', '(2) Tapa de la malla del filtro de aceite'],
          ['p67-2', '(3) Resorte · (4) Malla filtro de aceite · (5) O-ring'],
        ],
        warn: 'Deseche el aceite usado en un centro de reciclaje. En zonas de mucho polvo, cambie más seguido.',
      },
    ],
  },
  {
    slug: 'aceite-transmision',
    title: 'Aceite de transmisión final',
    icon: '⚙️',
    cat: 'Técnico',
    summary: '0.10 L de 10W-30 SJ, cada 10 000 km o 1 año.',
    keywords: 'aceite transmision transmisión final caja corona perno control drenaje',
    page: '62',
    specs: [
      ['Grado', 'SAE 10W-30 SJ'],
      ['Al drenar', '0.10 L'],
      ['Al desarmar', '0.12 L'],
      ['Cambio', 'Cada 10 000 km o 1 año'],
    ],
    blocks: [
      {
        steps: [
          'Moto en soporte principal, nivelada. i3s en OFF.',
          'Arranque y deje en neutro 3–5 minutos. Apague y espere 2–3 minutos.',
          'Quite el perno de control de nivel.',
          'Quite el perno de drenaje, gire lentamente la rueda trasera y drene.',
          'Instale el perno de drenaje con arandela de sello nueva.',
          'Llene por el orificio de control hasta el borde inferior del orificio.',
          'Instale el perno de control con arandela nueva y apriete.',
        ],
        imgs: [['p68-1', '(1) Perno de control de nivel · (2) Perno de drenaje']],
        warn: 'Que no entre suciedad en la transmisión ni caiga aceite en la llanta o rueda.',
      },
    ],
  },
  {
    slug: 'filtro-aire',
    title: 'Filtro de aire, drenaje y aire secundario',
    icon: '🌬️',
    cat: 'Técnico',
    summary: 'Elemento viscoso: no soplar ni lavar. Reemplazo 15 000 km. Filtro secundario: lavar y aceitar SAE-90.',
    keywords: 'filtro aire elemento viscoso drenaje tubo secundario asv valvula succion sae 90',
    page: '55–57, 71',
    specs: [
      ['Tipo', 'Viscoso (no se lava)'],
      ['Inspección obstrucción', '12 000 km'],
      ['Reemplazo', 'Cada 15 000 km (antes en zonas de polvo)'],
      ['Filtro secundario', 'Limpiar en cada servicio'],
    ],
    blocks: [
      {
        h: 'Filtro principal',
        steps: [
          'Retire la cubierta del cuerpo (pág. 32).',
          'Quite los tornillos y la cubierta del filtro.',
          'Saque el ensamble del filtro de la carcasa.',
          'Inspeccione polvo/suciedad; reemplace si está tapado.',
          'Limpie la carcasa con un trapo de taller.',
          'Instale el filtro, la cubierta y la cubierta del cuerpo.',
        ],
        warn: 'No soplar con aire comprimido. No lavar con ningún solvente.',
        imgs: [
          ['p62-2', 'No soplar con aire comprimido'],
          ['p62-3', 'No lavar con solventes'],
        ],
      },
      {
        h: 'Tubo de drenaje del filtro',
        steps: [
          'Retire el tubo de drenaje del ensamble del filtro y vacíe los depósitos en un recipiente.',
          'Reinstale el tubo.',
        ],
        note: 'Hágalo más seguido con lluvia, acelerador a fondo o después de lavar o volcar la moto. Si se ven depósitos en la parte transparente, requiere servicio.',
        imgs: [['p63-2', '(1) Tubo de drenaje · (2) Ensamble del filtro']],
      },
      {
        h: 'Filtro de aire secundario (sistema ASV)',
        steps: [
          'Retire la cubierta del cuerpo.',
          'Quite el tornillo y suelte las pestañas de la cubierta del filtro secundario.',
          'Saque el elemento.',
          'Lávelo con solvente no inflamable (alto punto de inflamación) y deje secar por completo.',
          'Empápelo en aceite de engranajes SAE-90 y exprima el exceso.',
          'Instale en orden inverso.',
        ],
        warn: 'Nunca use gasolina ni solventes de bajo punto de inflamación: riesgo de incendio.',
        imgs: [
          ['p63-1', '(1) Tornillo · (2) Pestañas · (3) Cubierta del filtro secundario'],
          ['p63-3', '(4) Elemento del filtro de aire secundario'],
        ],
      },
      {
        h: 'Válvula de succión de aire (ASV)',
        p: 'Lleva aire fresco del filtro al colector de escape para convertir CO en CO₂ y reducir emisiones. Verifique que todas las mangueras estén bien sujetas.',
        imgs: [['p77-1', '(1) Válvula de succión de aire']],
      },
    ],
  },
  {
    slug: 'llantas',
    title: 'Llantas: presión y desgaste',
    icon: '🛞',
    cat: 'Básico',
    summary: 'Presiones en frío, profundidad mínima, medidas.',
    keywords: 'llantas llanta presion presión psi aire neumatico sellomatica tubeless desgaste labrado grabado',
    page: '21–23',
    specs: [
      ['Delantera', '90/90-12 54J (sin cámara)'],
      ['Trasera', '90/100-10 53J (sin cámara)'],
      ['Labrado mínimo', 'Del. 0.8 mm · Tras. 1.0 mm'],
    ],
    blocks: [
      {
        h: 'Presión en frío',
        table: {
          head: ['', 'Solo conductor', 'Con parrillero'],
          rows: [
            ['Delantera', '1.50 kgf/cm² (22 psi)', '1.50 kgf/cm² (22 psi)'],
            ['Trasera', '2.00 kgf/cm² (29 psi)', '2.50 kgf/cm² (36 psi)'],
          ],
        },
        note: 'Mida en frío (o tras 3 h parada). En caliente la lectura sale más alta: es normal, no desinfle.',
        imgs: [['p27-1', '(1) Medidor de presión de aire']],
      },
      {
        h: 'Inspección',
        list: [
          'Golpes, ampollas, cortes, grietas o lona visible: reemplazar.',
          'Cambie la llanta cuando aparezca el indicador de desgaste (TWI).',
          'Llantas unidireccionales: la flecha debe ir en el sentido de giro.',
          'Revise tras golpear un hueco u objeto duro.',
        ],
      },
      {
        h: 'Pinchazos',
        p: 'Se recomienda reemplazar, no reparar. Con reparación temporal: máx. 70 km/h las primeras 24 h y 105 km/h después, sin parrillero si es posible. Balancee la rueda tras cambiar llanta. No instale neumático con cámara.',
      },
    ],
  },
  {
    slug: 'bateria-fusibles',
    title: 'Batería y fusibles',
    icon: '🔋',
    cat: 'Técnico',
    summary: '12V-4Ah sellada, orden de conexión de bornes, fusibles 15A/10A.',
    keywords: 'bateria batería fusible fusibles 15a 10a borne terminal carga electrico',
    page: '65–67',
    specs: [
      ['Batería', '12V-4Ah ETZ-5, libre de mantenimiento'],
      ['Ubicación', 'Detrás de la cubierta central delantera'],
      ['Portafusible A', 'Principal 15A y 10A + repuestos 15A y 10A'],
      ['Portafusible B', 'Principal 10A + repuesto 10A'],
    ],
    blocks: [
      {
        h: 'Desmontaje',
        steps: [
          'Retire la cubierta central delantera (pág. 36).',
          'Suelte la banda de la batería de sus clips.',
          'Desconecte PRIMERO el borne negativo (−), luego el positivo (+).',
          'Saque la batería.',
        ],
        imgs: [
          ['p72-1', '(1) Banda de la batería · (2) Clip de la banda'],
          ['p72-3', '(3) Terminal (−) · (4) Terminal (+)'],
          ['p72-2', '(5) Batería'],
        ],
      },
      {
        h: 'Instalación',
        steps: ['Orden inverso: conecte PRIMERO el positivo (+), luego el negativo (−).', 'Verifique que pernos y sujetadores queden firmes.'],
        warn: 'Es sellada: no quite la cinta de sello ni agregue agua. Mantenga chispas y llamas lejos (gas hidrógeno).',
      },
      {
        h: 'Almacenaje',
        list: [
          'Más de 1 mes sin uso: retire, cargue y guarde en lugar seco y fresco.',
          'Más de 2 meses: cargue una vez al mes.',
          'Accesorios eléctricos extra descargan la batería más rápido.',
        ],
      },
      {
        h: 'Cambio de fusible',
        steps: [
          'Llave en OFF.',
          'Los portafusibles están junto a la batería; incluyen fusibles de repuesto.',
          'Cambie el fusible quemado por uno del MISMO amperaje.',
        ],
        warn: 'Un fusible de mayor amperaje puede causar daños eléctricos o incendio.',
        imgs: [['p73-1', '(A) y (B) Portafusibles · (1) Principal 15A y 10A · (2) Repuesto 15A y 10A · (3) Principal 10A · (4) Repuesto 10A']],
      },
    ],
  },
  {
    slug: 'bombillos',
    title: 'Luces y bombillos',
    icon: '💡',
    cat: 'Técnico',
    summary: 'Cambio de faro, direccionales, placa; especificaciones de cada bombillo.',
    keywords: 'bombillo bombillos luz luces faro farola lampara direccional stop placa matricula halogeno led',
    page: '68–70',
    specs: [
      ['Faro alta/baja', '12V 35/35W halógeno'],
      ['Luz de posición', '12V 5W ×2'],
      ['Direccionales', '12V 10W ×4'],
      ['Stop / trasera', 'LED 12V 0.4/1.6W ×8 (unidad completa)'],
      ['Luz de placa', '12V 5W'],
    ],
    blocks: [
      {
        h: 'Faro y luz de posición',
        steps: [
          'Retire la cubierta del faro (pág. 39).',
          'Desconecte el conector del faro y el de la luz de posición.',
          'Quite la cubierta guardapolvo; afloje el tornillo y suelte el clip.',
          'Saque el bombillo del faro SIN girarlo.',
          'Saque las luces de posición de ambos lados.',
          'Instale en orden inverso.',
        ],
        warn: 'No toque el bombillo halógeno con los dedos; use guantes o límpielo con alcohol.',
        imgs: [
          ['p74-1', '(1) Conector lámpara principal'],
          ['p74-2', '(2) Conector luz de posición'],
          ['p74-3', '(3) Cubierta guardapolvo · (4) Clip'],
          ['p75-1', '(5) Bombillo lámpara principal'],
          ['p75-2', '(6) Bombillo luz de posición'],
        ],
      },
      {
        h: 'Direccionales',
        p: 'Delanteras: meta la mano por la cubierta delantera sobre el guardabarro, gire el portabombillo antihorario y luego el bombillo antihorario. Traseras: igual, desde la parte posterior de la cubierta del cuerpo sobre el guardabarro trasero.',
        imgs: [
          ['p75-4', '(1) Bombillo señal direccional delantera'],
          ['p76-1', '(1) Portabombillo · (2) Bombillo direccional trasera'],
        ],
      },
      {
        h: 'Stop LED',
        steps: [
          'Retire la cubierta del cuerpo (pág. 32).',
          'Quite el tubo de drenaje de combustible y saque el cable de la tapa del tanque de su guía.',
          'Quite los tornillos y retire la unidad LED. Instale la nueva en orden inverso.',
        ],
        imgs: [['p75-3', '(1) Tubo de drenaje de combustible · (2) Guía · (3) Tornillos']],
      },
      {
        h: 'Luz de placa',
        steps: ['Retire la cubierta del cuerpo.', 'Quite los tornillos y la cubierta de la lámpara.', 'Saque el bombillo del soporte e instale el nuevo.'],
        imgs: [
          ['p76-3', '(1) Tornillos · (2) Cubierta lámpara de la matrícula'],
          ['p76-2', '(3) Bombillo lámpara de la matrícula'],
        ],
      },
    ],
  },
  {
    slug: 'suspension',
    title: 'Suspensión',
    icon: '🪜',
    cat: 'Técnico',
    summary: 'Inspección de horquilla y amortiguador; aceite de tenedor 103 ml.',
    keywords: 'suspension suspensión horquilla tenedor amortiguador barras aceite',
    page: '67',
    specs: [
      ['Delantera', 'Telescópica, amortiguador hidráulico'],
      ['Trasera', 'Brazo oscilante con resorte, hidráulico'],
      ['Aceite de tenedor', '103 ml por barra (al desarmar)'],
      ['Cambio aceite tenedor', 'Cada 2 años o 20 000 km'],
    ],
    blocks: [
      {
        list: [
          'Delantera: bloquee el freno delantero y bombee la horquilla con fuerza. Debe ser suave y sin fugas.',
          'Trasera: con la moto fuera del soporte, empuje con fuerza la agarradera trasera. Debe ser suave y sin fugas.',
          'Revise juego en bujes y rodamientos de montaje en cada servicio.',
        ],
      },
    ],
  },
  {
    slug: 'carenajes',
    title: 'Desmontaje de carenajes',
    icon: '🧩',
    cat: 'Técnico',
    summary: 'Compartimiento central, cubierta del cuerpo, cubiertas delanteras, laterales del piso, espejo y faro.',
    keywords: 'carenaje carenajes plasticos plásticos cubierta tapa desarmar desmontar quitar compartimiento baul baúl tornillos pernos pestañas espejo retrovisor',
    page: '32–39',
    specs: [
      ['Herramientas', 'Destornillador #2, llave 14 mm (kit)'],
      ['Instalación', 'Siempre en orden inverso a la remoción'],
    ],
    blocks: [
      {
        p: 'Casi todo el mantenimiento (bujía, filtro, ralentí, batería, luces) empieza quitando alguna de estas piezas. Trabaje con la moto en el soporte principal y el compartimiento central retirado.',
      },
      {
        h: '1. Compartimiento central (baúl)',
        steps: [
          'Abra el asiento (llave en SEAT OPEN).',
          'Quite los tornillos/pernos (1) del compartimiento.',
          'Levante un poco el compartimiento desde atrás y desconecte el conector de la luz del maletero (2) y el del cargador USB (3).',
          'Retire el compartimiento (4).',
        ],
        imgs: [
          ['p38-3', '(1) Pernos del compartimiento central'],
          ['p38-2', '(2) Conector luz del maletero · (3) Conector cargador USB · (4) Compartimiento'],
        ],
      },
      {
        h: '2. Cubierta del cuerpo (carenaje trasero)',
        steps: [
          'Retire el compartimiento central.',
          'Quite el perno (1) del sub-ensamble de combustible de la bandeja.',
          'Quite los pernos de sujeción traseros (2).',
          'Quite los tornillos (3) y retire la cubierta central (4).',
          'Quite los tornillos (5).',
          'Quite los pernos (6).',
          'Quite los tornillos (7) de los lados izquierdo y derecho.',
          'Quite los pernos de la cubierta del cuerpo (8).',
          'Desconecte el cable de bloqueo de la tapa de combustible (9).',
          'Quite la tapa de llenado de combustible.',
          'Desconecte el conector de la luz de freno/stop (10).',
          'Tire la cubierta un poco hacia atrás y libere las pestañas (11) de las ranuras (12) en ambos lados.',
          'Desconecte el tubo de drenaje (13) de la junta.',
          'Suelte la cubierta del marco y retírela completa (14).',
        ],
        imgs: [
          ['p39-1', '(1) Perno sub-ensamble de combustible'],
          ['p39-3', '(2) Pernos traseros'],
          ['p39-2', '(3) Tornillos · (4) Cubierta central'],
          ['p39-4', '(5) Tornillos'],
          ['p40-1', '(6) Pernos'],
          ['p40-3', '(7) Tornillo lateral'],
          ['p40-4', 'Tornillo lateral, lado opuesto'],
          ['p40-2', '(8) Pernos cubierta del cuerpo'],
          ['p40-5', '(9) Cable de bloqueo tapa de combustible'],
          ['p41-1', '(10) Conector luz de freno/stop'],
          ['p41-2', '(11) Pestañas · (12) Ranuras'],
          ['p41-3', '(13) Tubo de drenaje'],
          ['p42-1', '(14) Cubierta del cuerpo'],
        ],
      },
      {
        h: '3. Cubierta central delantera (acceso a batería y fusibles)',
        steps: [
          'Quite los dos tornillos (1) del lado de la cubierta interior.',
          'Quite los dos tornillos (2) cerca del guardabarro delantero.',
          'Libere las orejetas (3) de los clips de montaje.',
          'Retire la cubierta tirando hacia abajo y hacia el frente.',
        ],
        imgs: [
          ['p42-3', '(1) Tornillos'],
          ['p42-2', '(2) Tornillos cerca del guardabarro'],
          ['p42-4', '(3) Orejetas'],
        ],
      },
      {
        h: '4. Cubierta frontal',
        steps: [
          'Retire la cubierta central delantera.',
          'Quite los seis tornillos (1) de la cubierta interior.',
          'Quite los cuatro pernos (2) y los tornillos superior e inferior (3) de la cubierta frontal.',
          'Quite los tornillos (4) de las cubiertas laterales del piso.',
          'Retire la cubierta frontal y desconecte los conectores de las direccionales delanteras (5).',
        ],
        imgs: [
          ['p43-1', '(1) Tornillos de la cubierta interior'],
          ['p43-6', '(2) Pernos · (3) Tornillos de la cubierta frontal'],
          ['p43-2', '(4) Tornillos de las cubiertas laterales del piso'],
          ['p43-4', '(5) Conectores de la luz direccional delantera'],
        ],
      },
      {
        h: '5. Cubiertas laterales del piso',
        steps: [
          'Abra el posapiés del parrillero.',
          'Quite los tres tornillos (1) de la cubierta lateral (2).',
          'Deslice la cubierta hacia atrás para soltar las pestañas (3) y retírela.',
        ],
        note: 'Para la izquierda, baje el soporte lateral. Al instalar, verifique que las pestañas queden asentadas.',
        imgs: [
          ['p44-1', 'Derecha: (1) Tornillos · (2) Cubierta lateral'],
          ['p44-2', 'Izquierda: (1) Tornillos · (2) Cubierta lateral'],
          ['p44-3', '(3) Pestañas'],
        ],
      },
      {
        h: '6. Espejo retrovisor',
        steps: [
          'Deslice hacia arriba la cubierta guardapolvo (1).',
          'Afloje la tuerca de bloqueo (2) hasta que ya no gire.',
          'Desenrosque el espejo (3).',
          'Instalación: enrosque hasta el tope, devuelva ≈2 vueltas, oriéntelo y apriete la tuerca de bloqueo.',
        ],
        note: 'El espejo derecho tiene rosca izquierda: se afloja en sentido horario y se aprieta antihorario.',
        imgs: [['p45-2', '(1) Cubierta guardapolvo · (2) Tuerca de bloqueo · (3) Espejo']],
      },
      {
        h: '7. Cubierta de la lámpara principal (faro)',
        steps: [
          'Retire el espejo retrovisor.',
          'Quite el tornillo (1) y la cubierta (2), liberando las pestañas (3).',
          'Quite los tornillos (4).',
          'Tire la carcasa del faro un poco hacia arriba y suelte con cuidado las pestañas de las ranuras.',
          'Desconecte el conector del faro (5) y el de la luz de posición (6); retire la cubierta.',
        ],
        imgs: [
          ['p45-1', '(1) Tornillo · (2) Cubierta · (3) Pestañas'],
          ['p46-1', '(4) Tornillos'],
          ['p46-3', '(5) Conector lámpara principal'],
          ['p46-4', '(6) Conector luz de posición'],
        ],
      },
    ],
  },
  {
    slug: 'faro',
    title: 'Enfoque del faro',
    icon: '🔦',
    cat: 'Técnico',
    summary: 'Ajuste vertical de la luz principal con el perno del faro.',
    keywords: 'faro farola enfoque altura luz alumbra encandila ajustar perno',
    page: '40',
    blocks: [
      {
        steps: [
          'Moto en soporte principal, en superficie nivelada, frente a una pared.',
          'Afloje el perno (1) del faro.',
          'Mueva el foco hacia arriba (A) o hacia abajo (B) hasta un enfoque correcto.',
          'Apriete el perno.',
        ],
        imgs: [['p46-2', '(1) Perno · (A) Hacia arriba · (B) Hacia abajo']],
        warn: 'Un faro mal enfocado encandila a quien viene de frente o no ilumina la vía a una distancia segura. Viene preajustado de fábrica.',
      },
    ],
  },
  {
    slug: 'tablero',
    title: 'Vistas, tablero y controles',
    icon: '🧭',
    cat: 'Básico',
    summary: 'Ubicación de partes, panel LCD, recordatorio de servicio y mandos del manillar.',
    keywords: 'tablero velocimetro velocímetro odometro odómetro panel lcd indicador gasolina recordatorio servicio vistas partes controles manillar pito direccional usb',
    page: '10–14, 25, 29–31',
    blocks: [
      {
        h: 'Vistas de la moto',
        imgs: [
          ['page16', 'Vista superior: mandos y tablero'],
          ['page17', 'Vista lateral izquierda'],
          ['page18', 'Vista lateral derecha'],
        ],
      },
      {
        h: 'Panel LCD',
        list: [
          'Odómetro: 0 a 999 999 km.',
          'Medidor de distancias (TRIP): hasta 999.9 km y vuelve a 0. Mantenga oprimido el botón de reinicio para ponerlo en 0.',
          'Combustible: cada barra ≈ 1 L (todas = 5.5 L). Una barra parpadeando = reserva.',
          'Indicador i3s: se enciende unos segundos al dar contacto y se apaga.',
        ],
        imgs: [
          ['p19-1', 'Instrumentos e indicadores'],
          ['page20', 'Panel LCD: odómetro, TRIP, combustible y recordatorio de servicio'],
        ],
      },
      {
        h: 'Recordatorio de servicio',
        table: {
          head: ['Odómetro', 'Indicador'],
          rows: [
            ['0 km', 'Apagado'],
            ['500 – 750 km', 'Parpadea'],
            ['Después de 750 km', 'Encendido'],
            ['3000 – 3500 km', 'Parpadea'],
            ['Después de 3500 km', 'Encendido'],
            ['6000 – 6500 km', 'Parpadea'],
            ['Después de 6500 km', 'Encendido'],
          ],
        },
        note: 'Solo el concesionario puede reiniciarlo.',
      },
      {
        h: 'Controles del manillar',
        list: [
          'Izquierda: interruptor de luz alta/baja y paso (PASS), direccionales (empujar para cancelar), pito.',
          'Derecha: botón de arranque e interruptor i3s.',
          'Cargador USB dentro del compartimiento central: cargue solo con el motor en marcha.',
        ],
        imgs: [
          ['p31-1', 'Manillar izquierdo: (1) Luz alta/baja/paso · (2) Direccionales · (3) Pito'],
          ['p31-2', 'Manillar derecho: (1) Arranque · (2) Interruptor i3s'],
        ],
      },
    ],
  },
  {
    slug: 'mantenimiento',
    title: 'Programa de mantenimiento',
    icon: '📅',
    cat: 'Referencia',
    summary: 'Qué se revisa y cambia en cada servicio, de 500 a 30 500 km.',
    keywords: 'mantenimiento servicio programa tabla kilometraje revision intervalo',
    page: '52–54',
    blocks: [
      {
        p: 'Servicio cada 3000 km o 90 días (lo que ocurra primero). Primer servicio: 500–750 km (1 a 60 días). Para kilometrajes mayores, repita los intervalos. Calcule su próximo servicio y lleve su bitácora en la página Mis servicios (/servicios).',
      },
      {
        h: 'Servicios',
        table: {
          head: ['#', 'Km', 'Destacado'],
          rows: serviceSchedule.map(([n, a, b, t]) => [String(n), `${a}–${b}`, t]),
        },
      },
      {
        h: 'Intervalos especiales',
        table: {
          head: ['Ítem', 'Intervalo'],
          rows: [
            ['Aceite motor', 'Cambio cada 6000 km; rellenar a los 3000'],
            ['Aceite transmisión final', 'Cada 10 000 km o 1 año'],
            ['Bujía', 'Revisar/calibrar cada servicio; cambio 12 000 km'],
            ['Filtro de aire', 'Inspección 12 000 km; cambio 15 000 km'],
            ['Correa de transmisión', 'Inspección cada 6000 km; cambio 24 000 km'],
            ['Ensamble piñón de arranque', 'Cambio cada 2 años o 21 000 km'],
            ['Líquido de frenos', 'Cada 2 años o 30 000 km'],
            ['Aceite de tenedor', 'Cada 2 años o 20 000 km'],
            ['Holgura de válvulas', 'Inspeccionar/ajustar cada servicio (0.14 mm)'],
            ['Juego acelerador / frenos', 'Inspeccionar/ajustar cada servicio'],
          ],
        },
        note: 'I = inspeccionar, R = reemplazar. Servicio más frecuente con lluvia, polvo o uso a fondo.',
      },
      {
        h: 'Recordatorio de servicio en el tablero',
        p: 'Parpadea en 500–750, 3000–3500, 6000–6500 km… y queda encendido después. Solo lo reinicia el concesionario.',
      },
    ],
  },
  {
    slug: 'i3s',
    title: 'Sistema i3s (apagado en ralentí)',
    icon: '♻️',
    cat: 'Básico',
    summary: 'Cómo funciona el start-stop, cuándo usarlo y por qué parpadea.',
    keywords: 'i3s start stop apagado automatico ralenti indicador parpadea',
    page: '26–27',
    blocks: [
      {
        h: 'Activación',
        steps: [
          'i3s en ON y llave en ON: el indicador se ilumina 2 s y se apaga.',
          'Moto detenida en neutro: el primer apagado ocurre a los 30 ± 1 s; los siguientes a los 5 ± 1 s.',
          'Para rearrancar: freno + leve aceleración (no con acelerón brusco), o freno + botón/patada.',
          'Si el motor queda apagado más de 500 s, solo arranca con freno + botón o patada.',
        ],
        note: 'Para calentar el motor deje el i3s en OFF (si no, se apagará). Use el choque en frío.',
        imgs: [
          ['p32-1', '(1) Interruptor i3s'],
          ['p32-2', '(2) Indicador i3s'],
        ],
      },
      {
        h: 'Indicador i3s',
        list: [
          'Parpadea: batería baja; i3s inactivo, arranque con patada.',
          'Encendido fijo: sin batería o batería agotada; i3s inactivo.',
          'Ponerlo en OFF justo después de arrancar lo deja sin función.',
        ],
      },
    ],
  },
  {
    slug: 'arranque',
    title: 'Arranque, rodaje y conducción',
    icon: '🔑',
    cat: 'Básico',
    summary: 'Arranque en frío con choque, en caliente, rodaje de 500 km.',
    keywords: 'arranque arrancar choque frio caliente patada rodaje conduccion conducir encendido llave',
    page: '24, 42–48',
    blocks: [
      {
        h: 'Motor frío',
        steps: [
          'Moto en soporte principal, llave en ON.',
          'Hale la perilla del choque totalmente a ON.',
          'Acelerador cerrado + freno apretado → botón de arranque. O patada rápida y continua.',
          'Caliente hasta que responda bien y pase el choque a OFF.',
        ],
        imgs: [
          ['p48-1', '(1) Interruptor de encendido'],
          ['p49-1', '(3) Perilla del choque · (A) Totalmente ON · (B) Totalmente OFF'],
        ],
      },
      {
        h: 'Motor caliente',
        p: 'No use el choque. Acelerador cerrado + freno + botón de arranque. Si no prende, abra ligeramente el acelerador y repita.',
        note: 'El motor de arranque se corta solo al llegar a 900 ± 100 rpm o tras 5 s de relé activo.',
      },
      {
        h: 'Rodaje (primeros 500 km)',
        p: 'Evite arranques a fondo y aceleraciones bruscas.',
      },
      {
        h: 'Posiciones de la llave',
        table: {
          head: ['Posición', 'Función'],
          rows: [
            ['ON', 'Motor, luces, pito; la llave no sale'],
            ['OFF', 'Motor apagado; la llave sale'],
            ['LOCK', 'Empujar y girar a la izquierda: bloquea dirección'],
            ['SEAT OPEN', 'Girar a la izquierda: abre el asiento'],
            ['FUEL OPEN', 'Empujar y girar a la derecha: abre tapa de gasolina'],
          ],
        },
        imgs: [
          ['p30-1', 'Interruptor de encendido y posiciones de la llave'],
          ['p33-1', 'Bloqueo de dirección: (A) empujar · (B) girar'],
        ],
      },
    ],
  },
  {
    slug: 'inspeccion',
    title: 'Inspección antes de rodar',
    icon: '✅',
    cat: 'Básico',
    summary: 'Checklist diario: aceite, gasolina, frenos, llantas, luces.',
    keywords: 'inspeccion inspección preliminar checklist diario antes revisar',
    page: '40',
    blocks: [
      {
        list: [
          'Aceite de motor: nivel y fugas.',
          'Combustible: nivel y fugas.',
          'Freno de disco: líquido sobre MIN.',
          'Frenos delantero/integrado y trasero: funcionamiento y juego libre 10–20 mm.',
          'Llantas: estado y presión.',
          'Acelerador: abre suave y cierra completamente en todas las posiciones del manillar.',
          'Luces, direccionales, stop, indicadores y pito.',
          'Espejos, dirección suave, tornillos y abrazaderas apretados.',
          'Válvula de succión de aire: mangueras bien conectadas.',
        ],
      },
    ],
  },
  {
    slug: 'combustible',
    title: 'Combustible',
    icon: '⛽',
    cat: 'Básico',
    summary: 'Tanque 5.5 L bajo el asiento, gasolina sin plomo, máx. 10% etanol.',
    keywords: 'gasolina combustible tanque etanol tapa medidor barras',
    page: '19–20',
    specs: [['Capacidad', '5.5 L'], ['Tipo', 'Sin plomo'], ['Etanol máx.', '10% (metanol máx. 5% con co-solventes)']],
    blocks: [
      {
        list: [
          'Abrir: llave empujada y girada a FUEL OPEN; quite la tapa girando a la izquierda.',
          'No llene por encima del cuello de llenado.',
          'Al cerrar, alinee las flechas de la tapa y del tanque.',
          'Cada barra del medidor ≈ 1 L; una barra parpadeando = reserva.',
          'Si hay cascabeleo ("picado"), cambie de marca de gasolina.',
        ],
        imgs: [
          ['p25-1', '(1) Tapa del tanque · (2) Tapa de llenado · (3) Llave de encendido'],
          ['p25-2', '(4) Nivel de combustible · (5) Cuello de llenado · (6) Marcas de flecha'],
        ],
      },
    ],
  },
  {
    slug: 'problemas',
    title: 'Solución de problemas',
    icon: '🩺',
    cat: 'Referencia',
    summary: 'No arranca, se ahoga, poca potencia, eléctrico, i3s.',
    keywords: 'problema falla no arranca no prende se ahoga poca potencia sin chispa pito luces diagnostico',
    page: '73–74',
    blocks: [
      {
        h: 'No arranca',
        table: {
          head: ['Revisar', 'Si falla', 'Acción'],
          rows: [
            ['Gasolina en tanque', 'Vacío', 'Llenar'],
            ['Líneas de combustible', 'Fuga / aire', 'Corregir'],
            ['Fusible (arranque eléctrico)', 'Quemado', 'Reemplazar'],
            ['Batería', 'Débil', 'Concesionario'],
            ['Conexiones / interruptores', 'Sueltos', 'Asegurar'],
            ['Interruptor de encendido', 'En OFF', 'Pasar a ON'],
            ['Bujía', 'Sucia / mal calibrada', 'Limpiar o cambiar; calibrar 0.8–0.9 mm'],
            ['Cable de bujía', 'Flojo', 'Asegurar'],
          ],
        },
      },
      {
        h: 'Arranca pero se ahoga',
        table: { head: ['Revisar', 'Si falla', 'Acción'], rows: [['Choque', 'En ON', 'Pasar a OFF'], ['Filtro de aire', 'Tapado', 'Reemplazar']] },
      },
      {
        h: 'Poca potencia',
        table: {
          head: ['Revisar', 'Si falla', 'Acción'],
          rows: [
            ['Bujía en la culata', 'Floja', 'Apretar'],
            ['Filtro de aire', 'Tapado', 'Reemplazar'],
            ['Frenos', 'Arrastran', 'Reajustar juego libre'],
            ['Presión de llantas', 'Baja', 'Inflar'],
          ],
        },
      },
      {
        h: 'Eléctrico (pito débil, luces no prenden)',
        table: {
          head: ['Revisar', 'Si falla', 'Acción'],
          rows: [['Fusible', 'Quemado', 'Reemplazar'], ['Batería', 'Débil', 'Concesionario'], ['Bombillos', 'Fundidos / potencia errada', 'Reemplazar'], ['Conexiones', 'Sueltas', 'Asegurar']],
        },
      },
      {
        h: 'i3s no funciona',
        table: {
          head: ['Revisar', 'Si falla', 'Acción'],
          rows: [
            ['Interruptor i3s', 'En OFF', 'Pasar a ON'],
            ['Fusible', 'Quemado', 'Reemplazar'],
            ['Batería', 'Débil / indicador parpadea', 'Cargar'],
            ['Control i3s', 'Contactos sueltos', 'Asegurar o reemplazar'],
            ['Ranuras del émbolo', 'Juego libre de más/menos', 'Ajustar (ver Acelerador)'],
          ],
        },
      },
    ],
  },
  {
    slug: 'especificaciones',
    title: 'Especificaciones técnicas',
    icon: '📐',
    cat: 'Referencia',
    summary: 'Motor, dimensiones, capacidades, frenos, eléctrico.',
    keywords: 'especificaciones ficha tecnica motor potencia torque dimensiones peso cc compresion',
    page: '2–3',
    blocks: [
      {
        h: 'Motor',
        table: {
          head: ['Ítem', 'Valor'],
          rows: [
            ['Cilindrada', '124.6 cc'],
            ['Diámetro × carrera', '52.4 × 57.8 mm'],
            ['Compresión', '9.9:1'],
            ['Potencia máx.', '6.5 kW (8.7 BHP) @ 6750 rpm'],
            ['Torque máx.', '10.2 N·m @ 5000 rpm'],
            ['Holgura válvulas (frío)', 'Admisión 0.14 mm · Escape 0.14 mm'],
            ['Ralentí', '1700 ± 200 rpm'],
            ['Bujía / gap', 'Champion RG8YC · 0.8–0.9 mm'],
            ['Transmisión', 'Variomática (2.53–0.8), reducción final 8.75'],
            ['Embrague', 'Centrífugo seco automático'],
            ['Arranque', 'Eléctrico y patada'],
          ],
        },
      },
      {
        h: 'Dimensiones y capacidades',
        table: {
          head: ['Ítem', 'Valor'],
          rows: [
            ['Largo × ancho × alto', '1843 × 718 × 1188 mm'],
            ['Distancia entre ejes', '1261 mm'],
            ['Altura del asiento', '775 mm'],
            ['Distancia al piso', '155 mm'],
            ['Peso en vacío', '110 kg'],
            ['Carga máxima', '130 kg (conductor + parrillero + carga)'],
            ['Tanque', '5.5 L'],
            ['Aceite motor', '0.70 L drenaje / 0.80 L desarme'],
            ['Aceite transmisión', '0.10 L drenaje / 0.12 L desarme'],
            ['Aceite tenedor', '103 ml'],
            ['Cáster', '28°'],
          ],
        },
      },
      {
        h: 'Eléctrico',
        table: {
          head: ['Ítem', 'Valor'],
          rows: [
            ['Batería', '12V-4Ah ETZ-5 MF'],
            ['Alternador', '123 W @ 5000 rpm'],
            ['Fusibles', '15A, 10A ×2'],
            ['Faro', '12V 35/35W halógeno'],
          ],
        },
      },
      {
        h: 'Carga y herramientas',
        list: [
          'Compartimiento central: máx. 10 kg. Gancho delantero: 3 kg. Gancho trasero: 1.5 kg.',
          'Kit de herramientas (compartimiento central): destornillador #2, alicate, llave de bujía 16 mm, llave 14 mm.',
          'VIN: en el chasis dentro del compartimiento central. Nº de motor: parte inferior del cárter.',
        ],
        imgs: [['p55-1', '(1) Kit de herramientas · (2) Compartimiento central']],
      },
    ],
  },
  {
    slug: 'cuidado',
    title: 'Lavado y almacenamiento',
    icon: '🧽',
    cat: 'Básico',
    summary: 'Lavado sin hidrolavadora, guardado prolongado.',
    keywords: 'lavado lavar limpieza almacenamiento guardar invierno cera pulido sal',
    page: '49–50, 71–72',
    blocks: [
      {
        h: 'Lavado',
        list: [
          'Espere a que motor y escape se enfríen.',
          'Evite agua a alta presión; no apunte al silenciador ni a partes eléctricas.',
          'Detergente suave en plásticos; enjuague con abundante agua.',
          'Después: arranque unos minutos y pruebe frenos (pueden perder eficacia temporalmente).',
          'Encere (excepto pintura mate). Sal del camino: lavar con agua fría.',
        ],
      },
      {
        h: 'Almacenamiento prolongado',
        steps: [
          'Cambie el aceite de motor.',
          'Vacíe el tanque y rocíe inhibidor de óxido; drene el carburador si es más de 1 mes.',
          'Retire la bujía y guárdela; asegure el capuchón lejos de ella.',
          'Retire la batería y cárguela una vez al mes.',
          'Lave, encere, infle llantas y levante la moto sobre bloques.',
          'Cubra con tela transpirable, lejos del sol y la humedad.',
        ],
      },
      {
        h: 'Al volver a usarla',
        p: 'Cambie el aceite si estuvo más de 4 meses guardada, cargue e instale la batería, llene con gasolina fresca, haga la inspección previa y pruebe a baja velocidad.',
      },
    ],
  },
];
