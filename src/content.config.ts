import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** Notas traídas desde Obsidian por scripts/sync-notas.mjs.
 *  La colección puede estar vacía: el sitio se construye igual. */
const notas = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notas' }),
  schema: z.object({
    titulo: z.string(),
    fecha: z.coerce.date(),
    idioma: z.enum(['es', 'en']),
    resumen: z.string().optional(),
    origen: z.string().optional(),
    /** Slug de la misma nota en el otro idioma, si existe. */
    par: z.string().optional(),
    /** Imagen para redes (1200×630) desde public/. La genera scripts/og-nota.mjs. */
    imagen: z.string().optional(),
  }),
});

export const collections = { notas };
