import { env } from '../config/env.js';

const levels = { trace: 10, debug: 20, info: 30, warn: 40, error: 50, fatal: 60 };
const threshold = levels[env.LOG_LEVEL] ?? levels.info;
function write(level, fields = {}) {
  if (levels[level] < threshold) return;
  const entry = { level, time: new Date().toISOString(), ...(typeof fields === 'string' ? { msg: fields } : fields) };
  const output = JSON.stringify(entry);
  if (level === 'error' || level === 'fatal') console.error(output);
  else if (level === 'warn') console.warn(output);
  else console.log(output);
}
export const logger = Object.fromEntries(Object.keys(levels).map(level => [level, fields => write(level, fields)]));
