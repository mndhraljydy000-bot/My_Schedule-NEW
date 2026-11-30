/* Generates the prerender metadata JSON from the typed SEO source. */
import { writeFile, rm } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const temporaryFile = join(rootDir, '.seo-data.tmp.mjs');

await build({
  entryPoints: [join(rootDir, 'src/utils/seo-data.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: temporaryFile,
});

try {
  const metadata = await import(pathToFileURL(temporaryFile).href);
  const allPages = { ...metadata.PAGE_SEO, login: metadata.LOGIN_SEO };
  await writeFile(
    join(rootDir, 'src/utils/seo-data.json'),
    JSON.stringify(allPages, null, 2) + '\n',
    'utf-8',
  );
} finally {
  await rm(temporaryFile, { force: true });
}
