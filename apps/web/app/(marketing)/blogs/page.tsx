import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "../../../components/marketing/PageIntro";
import { SAMPLE_POSTS } from "../../../content/blog/samples";

export const metadata: Metadata = {
  title: "Blog | Bizz2US",
  description:
    "Guides on forming and running a US company, written for founders around the world.",
  robots: { index: false, follow: true },
};

export default function BlogIndexPage() {
  return (
    <main id="app" data-page="blogs" className="subpage blog-page">
      <div className="page-container">
        <PageIntro
          description="Guides on forming and running a US company, for founders around the world."
          eyebrow="BLOG"
          title="Insights for global founders"
        />
        <aside className="sample-note" role="note">
          <strong>Coming soon.</strong> Our full blog is on its way. Until then,
          read these related articles.
        </aside>
        <h2 className="related-title">Related articles</h2>
        <div className="grid g3 sample-grid">
          {SAMPLE_POSTS.map((post) => (
            <article className="card sample-card" key={post.slug}>
              <span className="eyebrow">{post.category}</span>
              <h2>
                <Link href={`/blogs/${post.slug}`}>{post.title}</Link>
              </h2>
              <p>{post.summary}</p>
              <span className="small-note">{post.readMinutes} min read</span>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
