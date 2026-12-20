/**
 * Rwanda's 30 districts and Kigali's 35 sectors, so a report goes to the right local office.
 * Echo only reads the place the person typed; it never guesses one.
 */
export const DISTRICTS: Record<string, string[]> = {
  Kigali: ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  Southern: ['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango'],
  Western: ['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'],
  Northern: ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  Eastern: ['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana'],
};

const KIGALI_SECTORS: Record<string, string[]> = {
  Gasabo: ['Bumbogo', 'Gatsata', 'Gikomero', 'Gisozi', 'Jabana', 'Jali', 'Kacyiru', 'Kimihurura', 'Kimironko', 'Kinyinya', 'Ndera', 'Nduba', 'Remera', 'Rusororo', 'Rutunga'],
  Kicukiro: ['Gahanga', 'Gatenga', 'Gikondo', 'Kagarama', 'Kanombe', 'Kicukiro', 'Kigarama', 'Masaka', 'Niboye', 'Nyarugunga'],
  Nyarugenge: ['Gitega', 'Kanyinya', 'Kigali', 'Kimisagara', 'Mageragere', 'Muhima', 'Nyakabanda', 'Nyamirambo', 'Nyarugenge', 'Rwezamenyo'],
};

/** Big towns people name instead of their district. */
const TOWNS: Record<string, string> = { Butare: 'Huye', Gisenyi: 'Rubavu', Ruhengeri: 'Musanze', Cyangugu: 'Rusizi', Kibuye: 'Karongi', Byumba: 'Gicumbi', Gitarama: 'Muhanga', Kibungo: 'Ngoma', Nyabugogo: 'Nyarugenge' };

export interface Place { sector?: string; district?: string; province?: string }

const norm = (s: string) => s.trim().toLowerCase();

/** Read a typed place ("Gikondo", "Huye", "Remera, Kigali") into sector, district and province. */
export function placeOf(area?: string): Place {
  if (!area) return {};
  const words = area.split(/[,/]| - /).map(norm).filter(Boolean);
  for (const w of words) {
    for (const [d, ss] of Object.entries(KIGALI_SECTORS)) {
      // "Kigali" and "Kicukiro" are both a sector and a bigger place: only a sector when nothing else matches.
      const s = ss.find((x) => norm(x) === w && x !== 'Kigali' && x !== d);
      if (s) return { sector: s, district: d, province: 'Kigali' };
    }
  }
  for (const w of words) {
    const town = Object.keys(TOWNS).find((t) => norm(t) === w);
    const name = town ? TOWNS[town] : w;
    for (const [prov, ds] of Object.entries(DISTRICTS)) {
      const d = ds.find((x) => norm(x) === norm(name));
      if (d) return { district: d, province: prov };
    }
  }
  if (words.includes('kigali')) return { province: 'Kigali' };
  return {};
}

/** The district's official website (each district uses <name>.gov.rw). */
export const districtSite = (d: string) => `https://www.${d.toLowerCase()}.gov.rw`;
