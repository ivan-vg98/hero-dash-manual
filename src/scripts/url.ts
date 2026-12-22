const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Ruta de un archivo de /public o generado, con la base del sitio. */
export const asset = (path: string) => base + path;

/** Ruta de una página: termina en "/" porque GitHub Pages redirige si falta (y el modo offline no admite redirecciones). */
export const page = (path: string) => {
  const [p, hash] = path.split('#');
  return `${base}${p.replace(/\/?$/, '/')}${hash ? `#${hash}` : ''}`;
};
