import bbbs from './art/logos/bbbs.png';
import fi99 from './art/logos/fi99-mark.svg';
import rotman from './art/logos/rotman.png';
import sartorial from './art/logos/sartorial.png';
import uoft from './art/logos/uoft.png';

/* The marks of the orgs the author was part of, each from the org's own site
   (art/SOURCES.md). A key with no mark returns null and the cell keeps its
   name in type, which is what the two orgs with no authentic mark get. */
const LOGOS: Record<string, string> = { bbbs, 'fi99-mark': fi99, rotman, sartorial, uoft };

export const logo = (key: string): string | null => LOGOS[key] ?? null;
