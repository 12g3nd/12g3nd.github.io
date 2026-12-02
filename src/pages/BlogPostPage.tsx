import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import type { MDXComponents, MDXProps } from 'mdx/types';

import PageTransition from '../components/PageTransition';
import NotFound from './NotFound';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { postBodies } from '../data/postBodies';
import { transmissions } from './blog/data';
import { Plain } from './transmission/frame';
import { STAGES } from './transmission/stages';
import './transmission/index.css';

// Markdown links open in a new tab when external — mirrors the original posts,
// so authors just write [text](url) and never repeat target/rel by hand.
const mdxComponents: MDXComponents = {
  // Essay art is always below the fold — the images sit thousands of pixels
  // into a long read — so none of it should compete with the first paint.
  // Decoding async keeps a large photo off the main thread as well.
  img: ({ ...rest }) => <img loading="lazy" decoding="async" {...rest} />,
  a: ({ href, children, ...rest }) => {
    const external = typeof href === 'string' && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  },
};

/**
 * One transmission, staged.
 *
 * Every post gets the shared frame from ./transmission/frame: the poster
 * arriving beside the title, a receiver rail that reads progress as signal,
 * and an end with the poster's credits and its neighbours. A post with an
 * entry in ./transmission/stages is also staged as its own piece: its own
 * palette, type and scenes, each found by the post's own text, so no word of
 * the essay changes. The page reads none of the theme tokens; like /blog, it
 * is a fixed world.
 */
export default function BlogPostPage() {
  const { slug = '' } = useParams();
  const t = transmissions.find((p) => p.slug === slug);
  const Lazy = postBodies[slug];

  // Called unconditionally (rules of hooks); falls back for the missing case.
  useDocumentMeta(
    t ? `${t.title} ✦ Srihith Jarabana` : 'Not Found ✦ Srihith Jarabana',
    t?.abstract
  );

  // The body with the site's base components underneath whatever the stage
  // supplies, so a stage only has to say what it changes.
  const Body = useMemo(() => {
    if (!Lazy) return null;
    const Wrapped = ({ components }: MDXProps) => <Lazy components={{ ...mdxComponents, ...components }} />;
    return Wrapped;
  }, [Lazy]);

  if (!t || !Body) return <NotFound />;

  const Stage = STAGES[t.slug] ?? Plain;
  return (
    <PageTransition>
      <Stage key={t.slug} t={t} Body={Body} />
    </PageTransition>
  );
}
