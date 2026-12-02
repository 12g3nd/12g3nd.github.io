// `virtual:wordcounts` — how long each transmission is, counted once at build.
//
// /blog shows a word count and a reading time for every transmission, and each
// post's own rail shows the same two numbers. Both read this module, so the two
// pages cannot disagree about a fact.
//
// It counts the post body and nothing else. The rail used to measure the
// rendered column instead, which swept in the title and subtitle, and ran the
// last word of one element into the first of the next wherever no whitespace
// separated them in the DOM. Counting the MDX syntax tree avoids both: text
// nodes are words, link URLs and imports are not, and block boundaries are
// always a break.
//
// Not a precomputed file on purpose: a new .mdx is counted the moment it
// exists, with no second step for the new-transmission procedure to forget.

import type { Plugin } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createProcessor } from '@mdx-js/mdx';

const VIRTUAL_ID = 'virtual:wordcounts';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const CONTENT = path.resolve('src/content');

type Node = { type: string; value?: unknown; children?: Node[] };

/** Nodes that always stand apart from their neighbours on the page. */
const BLOCK = new Set([
  'paragraph', 'heading', 'code', 'list', 'listItem', 'blockquote', 'thematicBreak',
  'table', 'tableRow', 'tableCell', 'mdxJsxFlowElement',
]);

/** Text the reader sees: not imports, not expressions, not link targets. */
function text(n: Node): string {
  if (n.type === 'mdxjsEsm' || n.type === 'mdxFlowExpression' || n.type === 'mdxTextExpression') return '';
  if (typeof n.value === 'string' && n.type !== 'html') return n.value;
  const inner = (n.children ?? []).map(text).join('');
  return BLOCK.has(n.type) ? ` ${inner} ` : inner;
}

function count(): Record<string, number> {
  const out: Record<string, number> = {};
  const processor = createProcessor();
  for (const file of readdirSync(CONTENT).filter((f) => f.endsWith('.mdx'))) {
    const tree = processor.parse(readFileSync(path.join(CONTENT, file), 'utf8')) as unknown as Node;
    out[file.replace(/\.mdx$/, '')] = text(tree).trim().split(/\s+/).filter(Boolean).length;
  }
  return out;
}

export default function wordcountPlugin(): Plugin {
  return {
    name: 'sjsys-wordcounts',

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },

    load(id) {
      if (id !== RESOLVED_ID) return null;
      // so an edited or added post recounts in dev without a restart
      for (const f of readdirSync(CONTENT)) this.addWatchFile(path.join(CONTENT, f));
      return `export const wordcounts = ${JSON.stringify(count())};`;
    },
  };
}
