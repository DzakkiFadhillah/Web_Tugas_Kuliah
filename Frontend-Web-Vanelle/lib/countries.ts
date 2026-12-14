import data from './countries.json';
export type Country = {code:string;name:string;dial:string[];region:string};
export const countries:Country[] = data;
const clean = (s:string) => s.replace(/\D/g,'');
/** Detect only unique dialing prefixes; +1 and other shared codes do not select a country. */
export function countryFromPhone(phone:string):Country|null {
  const entered = phone.trim();
  if (!entered.startsWith('+')) return null;
  const digits = clean(entered);
  if (digits.length < 1) return null;
  const prefixes = [...new Set(countries.flatMap(c=>c.dial.map(clean)))].filter(x=>digits.startsWith(x)).sort((a,b)=>b.length-a.length);
  if (!prefixes.length) return null;
  const best = prefixes[0];
  const matching = countries.filter(c=>c.dial.some(d=>clean(d)===best));
  if(matching.length===1)return matching[0];
  const preferred:Record<string,string>={'61':'AU','44':'GB','39':'IT','358':'FI'};
  return countries.find(c=>c.code===preferred[best])??null;
}
export function dialCodeForCountry(name:string):string {
  return countries.find(c=>c.name===name)?.dial[0] ?? '';
}
export function validShippingCountry(name:string):boolean {
  return countries.some(c=>c.name===name);
}
export const countryNames = countries.map(c=>c.name);
