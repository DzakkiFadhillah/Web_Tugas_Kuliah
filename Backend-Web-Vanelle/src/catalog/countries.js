import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const file = fileURLToPath(new URL('./countries.json', import.meta.url));
export const countries = JSON.parse(readFileSync(file, 'utf8'));
