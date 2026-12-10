import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSamplePost, SAMPLE_POSTS } from "../../../../content/blog/samples";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return SAMPLE_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const post = getSamplePost((await params).slug);
  if (!post) return {};
  return {
    title: `${post.title} | Bizz2US`,
    description: post.summary,
    robots: { index: false, follow: true },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const post = getSamplePost((await params).slug);
  if (!post) notFound();

  return (
    <main id="app" data-page="blogs" className="subpage blog-page">
      <div className="page-container">
        <p style={{ marginBottom: 18 }}>
          <Link className="btn btn-outline btn-sm" href="/blogs">
            ← Back
          </Link>
        </p>
        <div className="sec-head">
          <span className="eyebrow">{post.category}</span>
          <h1 style={{ fontSize: "clamp(30px,4vw,46px)" }}>{post.title}</h1>
          <p>{post.summary}</p>
        </div>
        <article className="legal-doc">
          <p className="small-note">{post.readMinutes} min read</p>
          {post.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </section>
          ))}
          <p className="small-note">
            General information only, not legal or tax advice.
          </p>
          <p>
            Related service:{" "}
            <Link href={post.service.href}>{post.service.label}</Link> ·{" "}
            <Link href="/blogs">Back to all articles</Link>
          </p>
        </article>
        <h2 className="related-title">Related articles</h2>
        <div className="grid g3 sample-grid">
          {SAMPLE_POSTS.filter((p) => p.slug !== post.slug).map((p) => (
            <article className="card sample-card" key={p.slug}>
              <span className="eyebrow">{p.category}</span>
              <h3>
                <Link href={`/blogs/${p.slug}`}>{p.title}</Link>
              </h3>
              <p>{p.summary}</p>
              <span className="small-note">{p.readMinutes} min read</span>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
