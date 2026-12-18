// Utilidades compartidas por las páginas que guardan datos del usuario en localStorage
// (Mis accesorios, Gastos y trámites).

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

/** Fecha local de hoy como YYYY-MM-DD (valueAsDate usa UTC y de noche daría mañana). */
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export type Record = { id: string; [k: string]: unknown };

export function createStore<T extends Record>(key: string) {
  const load = (): T[] => JSON.parse(localStorage.getItem(key) || '[]');
  function save(items: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      return true;
    } catch {
      alert('No hay espacio suficiente en el navegador. Exporta un respaldo y borra fotos antiguas.');
      return false;
    }
  }
  return {
    load,
    save,
    upsert: (item: T) => save([...load().filter((x) => x.id !== item.id), item]),
    remove: (id: string) => save(load().filter((x) => x.id !== id)),
    /** Descarga todos los registros como JSON. */
    exportJSON(filename: string) {
      download(filename, JSON.stringify(load(), null, 2), 'application/json');
    },
    /** Fusiona un respaldo por id (re-importar no duplica). Devuelve false si el archivo no es válido. */
    async importJSON(file: File, valid: (x: T) => boolean) {
      try {
        const incoming: T[] = JSON.parse(await file.text());
        if (!Array.isArray(incoming) || !incoming.every((x) => x?.id && valid(x))) return false;
        const byId = new Map(load().map((x) => [x.id, x]));
        incoming.forEach((x) => byId.set(x.id, x));
        return save([...byId.values()]);
      } catch {
        return false;
      }
    },
  };
}

export function download(filename: string, content: string, type: string) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([content], { type })), download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Reduce una foto a 640 px (WebP; JPEG en Safari, que no codifica WebP) para que quepa en localStorage. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const webp = c.toDataURL('image/webp', 0.72);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.78);
}
