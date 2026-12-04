// Záloha zverejnených aktivít. Čím menej aktivít sa žiada, tým menej čítaní z úložiska stojí:
//   bez parametrov           ZIP všetkých aktivít (<trieda>/<NN>.html)
//   ?trieda=1c               ZIP jednej triedy
//   ?trieda=1c&den=7         jedna aktivita ako samostatný .html súbor
import { uloziste } from '../lib/uloziste.js';
import { nacitajZRepa, zoznamZRepa } from '../lib/repo-aktivity.js';
import { zip } from '../lib/zip.js';
import { jeUcitel, strana, platnyDen } from '../lib/pristup.js';

export async function GET(request) {
  if (!(await jeUcitel(request))) return strana('Nie ste prihlásená.', 401);
  const q = new URL(request.url).searchParams;
  const dnes = new Date().toISOString().slice(0, 10);

  if (q.get('trieda') && q.get('den')) {
    const id = platnyDen(q.get('trieda'), q.get('den'));
    if (!id) return strana('Neplatná aktivita.', 400);
    let html;
    try { html = (await nacitajZRepa(id.trieda, id.den)) ?? (await uloziste.nacitajVydane(id.trieda, id.den)); } catch { return strana('Úložisko sa nepodarilo načítať.', 503); }
    if (!html) return strana('Táto aktivita nie je zverejnená.', 404);
    return new Response(html, {
      headers: {
        'content-type': 'application/octet-stream',
        'content-disposition': `attachment; filename="advent-${id.trieda}-${String(id.den).padStart(2, '0')}.html"`,
        'cache-control': 'no-store',
      },
    });
  }

  let trieda;
  if (q.get('trieda')) {
    trieda = String(q.get('trieda')).toLowerCase();
    if (!/^[a-z0-9]{2,10}$/.test(trieda)) return strana('Neplatná trieda.', 400);
  }
  let vsetko;
  try { vsetko = await uloziste.vsetkoVydane(trieda); } catch { vsetko = []; } // bez úložiska aspoň aktivity z repozitára
  // repozitár má prednosť pred úložiskom
  const zRepa = (await zoznamZRepa()).filter((z) => !trieda || z.trieda === trieda);
  const obsadene = new Set(zRepa.map((z) => z.trieda + '-' + z.den));
  vsetko = vsetko.filter((s) => !obsadene.has(s.trieda + '-' + s.den));
  for (const z of zRepa) vsetko.push({ trieda: z.trieda, den: z.den, html: await nacitajZRepa(z.trieda, z.den) });
  const enc = new TextEncoder();
  const subory = vsetko
    .sort((a, b) => a.trieda.localeCompare(b.trieda) || a.den - b.den)
    .map((s) => ({ name: `${s.trieda}/${String(s.den).padStart(2, '0')}.html`, data: enc.encode(s.html) }));
  return new Response(zip(subory), {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="advent-2026-zaloha${trieda ? '-' + trieda : ''}-${dnes}.zip"`,
      'cache-control': 'no-store',
    },
  });
}
