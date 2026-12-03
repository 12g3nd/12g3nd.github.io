// `npm run backup`: a full export of the live D1 database into backups/.
//
// A script rather than an inline npm command because the filename needs a
// timestamp, and there is no way to make one that works in both PowerShell and
// a POSIX shell. Read-only against D1. backups/ is gitignored because every
// row is a real person's name and drawing, and this repo is public.
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
const out = `backups/sjsys-guestbook_${stamp}.sql`;

mkdirSync('backups', { recursive: true });
// One string, not an args array: npx is a .cmd on Windows, which needs a
// shell, and Node warns about passing an args array through one.
execSync(`npx wrangler d1 export sjsys-guestbook --remote --output=${out}`, { stdio: 'inherit' });

// A count to compare against the last one, so a backup that silently came
// back short is noticed now rather than on the day it is needed.
const rows = (readFileSync(out, 'utf8').match(/^INSERT INTO "entries"/gm) ?? []).length;
console.log(`\n${out}: ${rows} entries`);
