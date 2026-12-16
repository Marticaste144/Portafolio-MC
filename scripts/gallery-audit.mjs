import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Read-only inspection of the supplied package. No original resource is edited.
const root = resolve(process.argv[2]);
const out = resolve('docs/galeria/2026-12-16/auditoria');
mkdirSync(out, { recursive: true });
const files = (dir) => readdirSync(dir).flatMap((name) => {
  const file = join(dir, name);
  return statSync(file).isDirectory() ? files(file) : [file];
});
const inventory = files(root).map((file) => ({
  file: relative(root, file).replaceAll('\\', '/'),
  bytes: statSync(file).size,
  sha256: createHash('sha256').update(readFileSync(file)).digest('hex'),
}));
const fichas = JSON.parse(readFileSync(join(root, 'fichas.json'), 'utf8'));
for (const ficha of fichas) {
  const individual = JSON.parse(readFileSync(join(root, ficha.id, 'ficha.json'), 'utf8'));
  if (JSON.stringify(ficha) !== JSON.stringify(individual)) throw new Error(`Ficha distinta: ${ficha.id}`);
  const all = inventory.filter((f) => f.file.startsWith(`${ficha.id}/`));
  const images = all.filter((f) => /\.(webp|png)$/.test(f.file));
  for (const item of images) {
    item.dimensions = execFileSync('magick', ['identify', '-format', '%w %h %[channels]', join(root, item.file)], { encoding: 'utf8' }).trim();
  }
  const reviewImages = images.filter((f) => !f.file.includes('-mini') && !f.file.endsWith('.png') && !/movil-\d+\.webp$/.test(f.file));
  execFileSync('magick', ['montage', ...reviewImages.flatMap((f) => ['-label', f.file.replace(`${ficha.id}/`, ''), join(root, f.file)]), '-font', 'Arial', '-pointsize', '13', '-background', '#eeeeee', '-fill', '#111111', '-geometry', '340x240+8+8', '-tile', '4x', join(out, `${ficha.id}-images.jpg`)]);
  for (const item of all.filter((f) => /\.(mp4|webm)$/.test(f.file))) {
    item.media = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,width,height,codec_type', '-of', 'json', join(root, item.file)], { encoding: 'utf8' }));
    if (item.file.endsWith('.mp4')) {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', join(root, item.file), '-vf', 'fps=1/2,scale=320:-1,tile=4x3', '-frames:v', '1', join(out, `${ficha.id}-${item.file.includes('escritorio') ? 'desktop' : 'mobile'}-video.jpg`)]);
    }
  }
  console.log(ficha.id, all.length, 'files', (all.reduce((s, f) => s + f.bytes, 0) / 1024 / 1024).toFixed(2), 'MiB');
}
writeFileSync(join(out, 'inventory.json'), JSON.stringify(inventory, null, 2));
console.log('Inspected', inventory.length, 'files. Reports:', out);
