/**
 * Meta 14: importa plantillas de un archivo de Figma (Figma Community, CC BY 4.0)
 * a la biblioteca común de Craft. Cada frame de primer nivel se vuelve una plantilla.
 *
 * Uso:
 *   npx tsx scripts/import-figma.mts --file <enlace o key de la copia en Figma> \
 *     --author "Autor" --url "<enlace del archivo en Figma Community>" --category "Redes sociales" \
 *     [--license "CC BY 4.0"] [--frames "Nombre 1,Nombre 2"] [--pexels "búsqueda"] [--replace] [--dry-run]
 *
 * Claves en .env.local (las pone el dueño del proyecto): FIGMA_TOKEN, PEXELS_API_KEY (solo con --pexels),
 * BLOB_READ_WRITE_TOKEN y DATABASE_URL.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
import { parseArgs } from "node:util";
import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";
import sharp from "sharp";
import { parseDesignData, type Element, type ImageEl } from "../src/editor/model";
import { convertFrame, coverCrop, type FigmaNode } from "../src/lib/figma-convert";

const { values: args } = parseArgs({
  options: {
    file: { type: "string" },
    author: { type: "string" },
    url: { type: "string" },
    category: { type: "string" },
    license: { type: "string", default: "CC BY 4.0" },
    frames: { type: "string" },
    pexels: { type: "string" },
    replace: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
  },
});

function fail(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}
if (!args.file || !args.author || !args.url || !args.category) fail("Faltan --file, --author, --url o --category.");
const FIGMA_TOKEN = process.env.FIGMA_TOKEN ?? fail("Falta FIGMA_TOKEN en .env.local.");
const fileKey = args.file.match(/figma\.com\/(?:file|design)\/([A-Za-z0-9]+)/)?.[1] ?? args.file;
if (!/^[A-Za-z0-9]{10,64}$/.test(fileKey)) fail("No reconozco el archivo de Figma.");
const dry = args["dry-run"];

async function figma<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.figma.com/v1/${path}`, { headers: { "X-Figma-Token": FIGMA_TOKEN } });
  if (!res.ok) fail(`Figma respondió ${res.status} en ${path.split("?")[0]}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

// ---------- fuentes: se conservan si existen en Google Fonts ----------
const fontCache = new Map<string, boolean>();
async function googleHas(family: string) {
  if (!fontCache.has(family)) {
    const res = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}`);
    fontCache.set(family, res.ok);
  }
  return fontCache.get(family)!;
}

// ---------- imágenes ----------
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "img";

async function storeImage(buffer: Buffer, folder: string, name: string) {
  // Máximo 2400 px de lado; PNG si tiene transparencia, si no JPG.
  const img = sharp(buffer).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true });
  const meta = await img.metadata();
  const alpha = !!meta.hasAlpha;
  const out = alpha ? await img.png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true }) : await img.jpeg({ quality: 86, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  const pathname = `library/${folder}/${slug(name)}.${alpha ? "png" : "jpg"}`;
  if (dry) return { src: `/api/files/${pathname}`, width: out.info.width, height: out.info.height };
  const blob = await put(pathname, out.data, { access: "private", addRandomSuffix: true, contentType: alpha ? "image/png" : "image/jpeg" });
  return { src: `/api/files/${blob.pathname}`, width: out.info.width, height: out.info.height };
}
const download = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) fail(`No se pudo descargar una imagen (${res.status}).`);
  return Buffer.from(await res.arrayBuffer());
};

// ---------- Pexels ----------
type PexelsPhoto = { id: number; url: string; photographer: string; photographer_url: string; src: { large2x: string } };
const pexelsUsed = new Set<number>();
async function pexelsPhoto(query: string, w: number, h: number): Promise<PexelsPhoto> {
  const key = process.env.PEXELS_API_KEY ?? fail("Falta PEXELS_API_KEY en .env.local.");
  const orientation = w / h > 1.2 ? "landscape" : w / h < 0.83 ? "portrait" : "square";
  const res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=40`, { headers: { Authorization: key } });
  if (!res.ok) fail(`Pexels respondió ${res.status}.`);
  const { photos } = (await res.json()) as { photos: PexelsPhoto[] };
  const photo = photos.find((p) => !pexelsUsed.has(p.id)) ?? photos[0];
  if (!photo) fail(`Pexels no tiene fotos para «${query}».`);
  pexelsUsed.add(photo.id);
  return photo;
}

// ---------- recorrido ----------
const walk = (els: Element[], fn: (e: Element) => void) =>
  els.forEach((e) => {
    fn(e);
    if (e.type === "group") walk(e.children, fn);
  });

type FileResponse = { name: string; document: FigmaNode };
console.log(`→ Leyendo el archivo ${fileKey} de Figma…`);
const file = await figma<FileResponse>(`files/${fileKey}?geometry=paths`);
const wanted = args.frames?.split(",").map((s) => s.trim().toLowerCase());
const frames = (file.document.children ?? [])
  .flatMap((page) => page.children ?? [])
  .filter((n) => ["FRAME", "COMPONENT", "INSTANCE"].includes(n.type) && n.visible !== false && (n.absoluteBoundingBox?.width ?? 0) >= 200 && (n.absoluteBoundingBox?.height ?? 0) >= 200)
  .filter((n) => !wanted || wanted.includes(n.name.trim().toLowerCase()));
if (!frames.length) fail("No encontré frames de primer nivel (mínimo 200 × 200).");
console.log(`  «${file.name}»: ${frames.length} frame(s).`);

const sql = neon(process.env.DATABASE_URL!);
const imageFills = (await figma<{ meta: { images: Record<string, string> } }>(`files/${fileKey}/images`)).meta.images;

// Fuentes de todo el archivo, revisadas una vez.
const allFonts = new Set<string>();
const collect = (n: FigmaNode) => {
  if (n.style?.fontFamily) allFonts.add(n.style.fontFamily);
  n.children?.forEach(collect);
};
frames.forEach(collect);
const fontMap = new Map<string, string>();
for (const f of allFonts) fontMap.set(f, (await googleHas(f)) ? f : "Inter");
const replaced = [...fontMap].filter(([a, b]) => a !== b).map(([a]) => a);
if (replaced.length) console.log(`  Fuentes que no están en Google Fonts (→ Inter): ${replaced.join(", ")}`);

let created = 0;
for (const frame of frames) {
  const sourceKey = `figma:${fileKey}:${frame.id}`;
  const [exists] = await sql`select id from library_templates where source_key = ${sourceKey}`;
  if (exists && !args.replace) {
    console.log(`  · «${frame.name}» ya estaba (usa --replace para rehacerla).`);
    continue;
  }
  const out = convertFrame(frame, { mapFont: (f) => fontMap.get(f) ?? "Inter" });
  const byId = new Map<string, ImageEl>();
  walk(out.page.elements, (e) => e.type === "image" && byId.set(e.id, e));
  const folder = slug(`${file.name}-${frame.name}`).slice(0, 64);
  const photoCredits: { author: string; url: string }[] = [];

  // Partes rasterizadas, en lotes.
  const renders = out.pending.filter((p) => p.kind === "render");
  const scale = Math.min(4, Math.max(1, Math.round(out.scale * 2)));
  for (let i = 0; i < renders.length; i += 40) {
    const batch = renders.slice(i, i + 40);
    const ids = batch.map((p) => (p.kind === "render" ? p.nodeId : "")).join(",");
    const { images } = await figma<{ images: Record<string, string | null> }>(`images/${fileKey}?ids=${encodeURIComponent(ids)}&format=png&scale=${scale}`);
    for (const p of batch) {
      if (p.kind !== "render") continue;
      const url = images[p.nodeId];
      const el = byId.get(p.elementId)!;
      if (!url) {
        el.hidden = true; // Figma no pudo dibujarlo (p. ej. vacío)
        continue;
      }
      const img = await storeImage(await download(url), folder, el.name ?? "parte");
      Object.assign(el, { src: img.src, naturalWidth: img.width, naturalHeight: img.height });
    }
  }

  // Fotos: las del archivo o, con --pexels, fotos de Pexels.
  for (const p of out.pending) {
    if (p.kind !== "fill") continue;
    const el = byId.get(p.elementId)!;
    let buffer: Buffer;
    if (args.pexels) {
      const photo = await pexelsPhoto(args.pexels, el.width, el.height);
      buffer = await download(photo.src.large2x);
      photoCredits.push({ author: photo.photographer, url: photo.url });
    } else {
      const url = imageFills[p.imageRef];
      if (!url) {
        el.hidden = true;
        continue;
      }
      buffer = await download(url);
    }
    const img = await storeImage(buffer, folder, el.name ?? "foto");
    Object.assign(el, { src: img.src, naturalWidth: img.width, naturalHeight: img.height, crop: coverCrop(img.width, img.height, el.width, el.height) });
  }

  // Las imágenes que no se pudieron obtener se quitan.
  const prune = (els: Element[]): Element[] =>
    els.filter((e) => !(e.type === "image" && e.hidden)).map((e) => (e.type === "group" ? { ...e, children: prune(e.children) } : e));
  const data = { version: 2 as const, pages: [{ id: "p1", background: out.page.background, elements: prune(out.page.elements) }] };
  if (!parseDesignData(data)) fail(`«${frame.name}»: el resultado no pasó la validación del modelo.`);

  const editable = (() => {
    let total = 0;
    let raster = 0;
    walk(data.pages[0].elements, (e) => {
      if (e.type === "group") return;
      total++;
      if (e.type === "image" && out.pending.some((p) => p.kind === "render" && p.elementId === e.id)) raster++;
    });
    return `${total - raster}/${total} editables`;
  })();

  if (dry) {
    console.log(`  ✓ (prueba) «${out.title}» → ${out.kind} ${out.width}×${out.height}, ${editable}`);
    continue;
  }
  await sql`
    insert into library_templates (title, category, kind, width, height, data, credit_author, credit_url, license, photo_credits, source_key)
    values (${out.title}, ${args.category}, ${out.kind}, ${out.width}, ${out.height}, ${JSON.stringify(data)}::jsonb,
            ${args.author}, ${args.url}, ${args.license}, ${JSON.stringify(photoCredits)}::jsonb, ${sourceKey})
    on conflict (source_key) do update set title = excluded.title, category = excluded.category, kind = excluded.kind,
      width = excluded.width, height = excluded.height, data = excluded.data, credit_author = excluded.credit_author,
      credit_url = excluded.credit_url, license = excluded.license, photo_credits = excluded.photo_credits`;
  created++;
  console.log(`  ✓ «${out.title}» → ${out.kind} ${out.width}×${out.height}, ${editable}`);
}
console.log(dry ? "Prueba terminada (no se guardó nada)." : `Listo: ${created} plantilla(s) en la biblioteca.`);
