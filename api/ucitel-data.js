// Zoznam čakajúcich a zverejnených aktivít pre učiteľskú stránku (len s učiteľskou cookie).
import { uloziste } from '../lib/uloziste.js';
import { zoznamZRepa } from '../lib/repo-aktivity.js';
import { jeUcitel, json } from '../lib/pristup.js';

export async function GET(request) {
  if (!(await jeUcitel(request))) return json({ chyba: 'Nie ste prihlásená.' }, 401);
  try {
    const zRepa = await zoznamZRepa();
    // úložisko (Blob) nesmie zhodiť aktivity z repozitára: pri chybe sa zobrazí len upozornenie
    let ulozisko = true;
    const bezChyby = (p) => p.catch(() => { ulozisko = false; return []; });
    const [cakajuce, zUloziska] = await Promise.all([bezChyby(uloziste.zoznamCakajucich()), bezChyby(uloziste.zoznamVydanych())]);
    const obsadene = new Set(zRepa.map((z) => z.trieda + '-' + z.den));
    const vydane = [...zRepa, ...zUloziska.filter((v) => !obsadene.has(v.trieda + '-' + v.den))];
    cakajuce.sort((a, b) => String(b.cas).localeCompare(String(a.cas)));
    vydane.sort((a, b) => a.trieda.localeCompare(b.trieda) || a.den - b.den);
    return json({ cakajuce, vydane, ulozisko });
  } catch {
    return json({ chyba: 'Úložisko sa nepodarilo načítať (je vytvorené a pripojené k projektu?).' }, 503);
  }
}
