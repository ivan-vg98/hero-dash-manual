# TODO — Manual web Hero Dash 125

Stack: **Astro 7** + **GSAP 3.15** (ScrollTrigger, SplitText). TypeScript 6 + `@astrojs/check` (`npm run check`).
Contenido en `src/data/manual.ts` → cada sección genera una página en `/[slug]`.

Comandos: `npm install` · `npm run dev` (http://localhost:4321/hero-dash-manual/) · `npm run build` → `dist/`

## Hecho
- [x] Proyecto Astro, layout, estilos (modo claro/oscuro automático, responsive, imprimible)
- [x] Home con buscador (sin acentos, multi-palabra) y "Datos rápidos"
- [x] Secciones técnicas: bujía, ralentí, frenos/chicotes (IBS, tambor, disco), acelerador + interruptor i3s,
      aceite motor, aceite transmisión, filtro de aire + secundario/ASV, batería/fusibles, bombillos, suspensión
- [x] Secciones básicas: llantas, i3s, arranque/rodaje/llave, inspección diaria, combustible, lavado/almacenamiento
- [x] Referencia: programa de mantenimiento, solución de problemas, especificaciones

- [x] Imágenes: 88 figuras recortadas del PDF (PyMuPDF) en `public/img/*.webp` (~1.4 MB), campo `imgs` en `Block`
- [x] Sección "Desmontaje de carenajes" (compartimiento, cubierta del cuerpo, central delantera, frontal, laterales, espejo, faro)
- [x] Sección "Enfoque del faro"
- [x] Sección "Vistas, tablero y controles" (vistas de la moto, panel LCD, recordatorio de servicio, mandos)
- [x] `/servicios`: calculadora de próximo mantenimiento + bitácora en localStorage con exportación CSV
- [x] PWA offline: `manifest.webmanifest`, iconos, `sw.js` generado en build que precachea todas las páginas e imágenes
      (no se registra en `localhost` para no cachear en desarrollo; probar con `http://127.0.0.1:4321/hero-dash-manual/`)
- [x] Diseño tipo docs de astro.build: header fijo, sidebar con accesos + grupos plegables, banner, hero con mosaico de figuras,
      "En esta página" con resaltado al hacer scroll, switch claro/oscuro (sigue al sistema hasta que lo usas; cambio instantáneo estilo Bootstrap), menú móvil
- [x] Buscador tipo Spotlight (⌘K / Ctrl+K / "/"): busca páginas y subtítulos (enlace directo al ancla), sin acentos,
      resaltado de coincidencias, ↑↓ + ↵, índice en `/search.json` (también offline)
- [x] Animaciones GSAP: título por letras (SplitText), mosaico flotante con parallax, botón magnético, tilt 3D en tarjetas,
      revelado al hacer scroll, barra de progreso de lectura, apertura del Spotlight; respeta `prefers-reduced-motion`
- [x] `/accesorios` (acceso rápido en la barra lateral): registro de accesorios con categoría (ligas, cubrepuños, cubreasiento…),
      marca, precio, fecha, km, tienda, notas y foto (reducida a 640 px WebP), filtros por categoría, total invertido,
      editar/eliminar, respaldo JSON (exportar/importar, con fotos). Incluye las advertencias de accesorios del manual
- [x] `/tramites` "Gastos y trámites" (acceso rápido): tenencia, placas, seguro, verificación, licencia, multas, gasolina, etc.
      con monto, fecha de pago, vencimiento (se propone +1 año en tipos que vencen), folio, proveedor y foto del comprobante.
      Próximos vencimientos con días restantes (vencido / ≤30 días / ok), botón Renovar (+1 año), recordatorio .ics para
      calendario (aviso 7 días antes), gasto por tipo con barras, historial filtrable por año/tipo, CSV y respaldo JSON
- [x] `src/scripts/store.ts`: helpers compartidos (localStorage, respaldo JSON, fotos reducidas, moneda, fecha local)
- [x] `/partes` "Conoce tu moto": vistas laterales del manual con puntos numerados (ubicación aproximada), tarjetas de
      consumibles, ajustes (chicotes, carburador/ralentí, i3s, amortiguador: solo inspección según el manual) y entradas
      (varilla, drenajes, tapa de gasolina…), cada una con enlace al procedimiento; el build falla si un enlace apunta
      a un subtítulo inexistente
- [x] Visor 3D (three.js 0.187) en `/partes`: modelo procedural trazado sobre el dibujo del manual (`src/scripts/moto3d.ts`),
      esquema 2027 negro/rojo o blanco y negro, giro automático, puntos 3D sincronizados con tarjetas y dibujos,
      "Ver en la moto" orienta la cámara; three se descarga solo al llegar al visor
- [x] Navegación sin "recarga rara": transición nativa entre páginas (header y sidebar fijos), prefetch al pasar el
      cursor, scroll de la barra lateral conservado, sin re-animar lo que ya está en pantalla
- [x] Paquetes al día: astro 7.5.2, gsap 3.15.1, @astrojs/check 0.9.12, typescript 6 (TS 7 aún no es compatible con @astrojs/check)

## Pendiente
- [x] Modelo 3D refinado: carrocería "pillow" (malla en rejilla con borde redondeado y costados abombados), llantas
      `LatheGeometry`, rines de aleación con 5 huecos y filete rojo, disco perforado + pinza roja, horquilla con botas,
      calcomanías `DecalGeometry` ("DASH 125", franjas, faro luminoso), sombras reales y luz de contorno, palancas,
      botoneras, direccionales ámbar, porta placa, guardafango trasero, pedal de arranque
- [x] Visor estilo ejemplo `webgl_materials_car` de three.js: estudio gris con niebla, rejilla que avanza y ruedas
      girando ("Andar"), carrocería metálica con clearcoat, visera de vidrio con transmisión, selectores de color
      (carrocería, rines, visera); paneles más planos con aristas marcadas (radio de borde 3.5–4.5 cm)
- [ ] Ideas para seguir refinando el 3D: carenaje trasero más bajo/estilizado (el dibujo lo hace alto), separar
      paneles por color (cubierta inferior mate), textura de dibujo en las llantas, tapetes del piso
- [ ] Modelo 3D realista: si se consigue un `.glb` de la Dash 125, cargarlo con GLTFLoader en lugar del procedural
- [ ] Deploy en GitHub Pages: `.github/workflows/deploy.yml` publica en cada push a `main`
      (activar una vez en Settings → Pages → Source: GitHub Actions)
- [ ] Revisar contra el PDF valores ambiguos de la tabla de especificaciones (columnas mezcladas en el original)
- [ ] Importar CSV en la bitácora (hoy solo exporta)
- [ ] Equipamiento: cargador USB, ganchos, posapiés, luz del maletero (manual pág. 29–31)

## Notas
- Regenerar imágenes: `scripts/1-crop-figures.py` y luego `scripts/2-export-webp.py` (requiere `pip install pymupdf pillow`, PDF en `/tmp/manual.pdf`).
  Las figuras se nombran `p{página del PDF}-{n}`; página del PDF = página impresa + 6.
