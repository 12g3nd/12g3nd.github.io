import { Link, useParams } from 'react-router-dom';
import type { MDXComponents } from 'mdx/types';

import PageTransition from '../components/PageTransition';
import PostLayout from '../components/PostLayout';
import StationHeader from '../components/StationHeader';
import NotFound from './NotFound';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { posts, transmissionOf } from '../data/posts';
import { posterCredits } from './blog/credits';
import { postBodies } from '../data/postBodies';
import './BlogPost.css';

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

export default function BlogPostPage() {
  const { slug = '' } = useParams();
  const post = posts.find((p) => p.slug === slug);
  const Body = postBodies[slug];

  // Called unconditionally (rules of hooks); falls back for the missing case.
  useDocumentMeta(
    post ? `${post.title} ✦ Srihith Jarabana` : 'Not Found ✦ Srihith Jarabana',
    post?.abstract
  );

  if (!post || !Body) return <NotFound />;

  const transmission = transmissionOf(slug);
  const credits = posterCredits[post.slug];

  return (
    <PageTransition>
      <section className="section line--transmissions" style={{ paddingBottom: '5rem' }}>
        <StationHeader
          line="transmissions"
          name={transmission.replace('TRANSMISSION', 'Transmission')}
          as="p"
          desc={<Link className="line-link" to="/blog">All transmissions</Link>}
          meta={`${post.date} · log`}
        />

        <PostLayout slug={post.slug} date={post.date}>
          <h1 className={post.subtitle ? 'post-title-main has-subtitle' : 'post-title-main'}>
            {post.title}
          </h1>
          {post.subtitle && <p className="post-subtitle">{post.subtitle}</p>}
          <div className="post-prose">
            <Body components={mdxComponents} />
            {/* The poster this transmission rides on /blog is made from
                archive images; they are credited here, in the house style
                for a post's sources. */}
            {credits && (
              <>
                <hr />
                <h3 className="post-sources-title">The poster</h3>
                <ul className="post-sources">
                  {credits.map((c) => (
                    <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.work}</a>. {c.licence}.</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </PostLayout>
      </section>
    </PageTransition>
  );
}
