import PhotoSwipeLightbox from 'photoswipe/lightbox';
// Import estático (no diferido) para que el service worker lo precachee y el visor funcione sin conexión.
import PhotoSwipe from 'photoswipe';
import 'photoswipe/style.css';

/**
 * Visor de imágenes: cada enlace `children` dentro de `gallery` se abre en PhotoSwipe.
 * Requiere data-pswp-width/height; el pie sale de data-caption.
 */
export function initLightbox(gallery: string, children: string) {
  const lightbox = new PhotoSwipeLightbox({
    gallery,
    children,
    pswpModule: PhotoSwipe,
    bgOpacity: 0.92,
    padding: { top: 60, bottom: 80, left: 16, right: 16 },
    // Las figuras son pequeñas: se amplían hasta 2.5× para llenar la pantalla (por defecto PhotoSwipe no pasa de 1×).
    initialZoomLevel: (z) => Math.min(z.panAreaSize!.x / z.elementSize!.x, z.panAreaSize!.y / z.elementSize!.y, 2.5),
    secondaryZoomLevel: (z) => z.initial * 2,
    maxZoomLevel: (z) => z.initial * 4,
    closeTitle: 'Cerrar (Esc)',
    zoomTitle: 'Ampliar',
    arrowPrevTitle: 'Anterior',
    arrowNextTitle: 'Siguiente',
    errorMsg: 'No se pudo cargar la imagen.',
  });
  lightbox.on('uiRegister', () => {
    lightbox.pswp!.ui!.registerElement({
      name: 'caption',
      appendTo: 'root',
      onInit: (el, pswp) => {
        pswp.on('change', () => (el.textContent = pswp.currSlide?.data.element?.dataset.caption ?? ''));
      },
    });
  });
  lightbox.init();
}
