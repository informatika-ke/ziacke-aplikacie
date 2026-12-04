// Aktivity uložené priamo v repozitári: advent/2026/Aktivity/<trieda>/<NN>.html (nasadené spolu so stránkou).
// Majú prednosť pred úložiskom (Vercel Blob), ktoré slúži len na dni, ktoré v repozitári chýbajú.
// Súbory sa čítajú zo servera (nie z verejnej adresy), takže čas odomknutia stráži api/advent-aktivita.js.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const koren = () => process.env.ADVENT_AKTIVITY_DIR || join(process.cwd(), 'advent', '2026', 'Aktivity'); // premenná len pre testy
const nn = (d) => String(d).padStart(2, '0');

export async function nacitajZRepa(trieda, den) {
  if (!/^[a-z0-9]{2,10}$/.test(trieda) || !Number.isInteger(den) || den < 1 || den > 24) return null;
  try {
    return await readFile(join(koren(), trieda, `${nn(den)}.html`), 'utf8');
  } catch {
    return null;
  }
}

// [{ trieda, den, autor: '', cas, velkost, zrepa: true }]
export async function zoznamZRepa() {
  const out = [];
  let triedy = [];
  try { triedy = await readdir(koren()); } catch { return out; }
  for (const trieda of triedy) {
    let subory = [];
    try { subory = await readdir(join(koren(), trieda)); } catch { continue; }
    for (const s of subory) {
      const m = /^(\d{2})\.html$/.exec(s);
      if (!m || !/^[a-z0-9]{2,10}$/.test(trieda)) continue;
      const den = Number(m[1]);
      if (den < 1 || den > 24) continue;
      const st = await stat(join(koren(), trieda, s));
      out.push({ trieda, den, autor: 'z repozitára', cas: st.mtime.toISOString(), velkost: st.size, zrepa: true });
    }
  }
  return out;
}
