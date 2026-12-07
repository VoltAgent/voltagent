import Link from "@docusaurus/Link";
import { HtmlClassNameProvider, PageMetadata, ThemeClassNames } from "@docusaurus/theme-common";
import BlogLayout from "@theme/BlogLayout";
import BlogPostItems from "@theme/BlogPostItems";
import SearchMetadata from "@theme/SearchMetadata";
import React from "react";

const SOCIAL_ICONS = {
  GitHub:
    "M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z",
  LinkedIn:
    "M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z",
  Twitter:
    "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
};

function SocialLink({ name, href }) {
  if (!href) return null;
  return (
    <Link
      href={href}
      className="nre-blog-share__btn"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={name}
      title={name}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={SOCIAL_ICONS[name]} />
      </svg>
    </Link>
  );
}

export default function BlogAuthorPage({ metadata, items }) {
  const { author, blogTitle, blogDescription, authorPosts } = metadata;
  const totalPosts = authorPosts?.length || 0;

  // Author details come from the first post of the list
  const authorInfo = items[0]?.content.metadata.authors[0];
  const authorName = authorInfo?.name;
  const authorTitle = authorInfo?.title;
  const authorUrl = authorInfo?.url;
  const authorBio = authorInfo?.bio;
  const authorGithub = authorInfo?.github;
  const authorLinkedin = authorInfo?.linkedin;
  const authorTwitter = authorInfo?.twitter;
  const authorImageUrl = authorInfo?.imageURL;
  const hasSocial = authorGithub || authorLinkedin || authorTwitter;

  return (
    <HtmlClassNameProvider className={ThemeClassNames.wrapper.blogPages}>
      <PageMetadata title={blogTitle} description={blogDescription} />
      <SearchMetadata tag="blog_author_posts" />
      <BlogLayout cta>
        <header className="nre-blog-post__head nre-blog-author-head">
          <div className="nre-blog-post__headline">
            <Link to="/blog" className="nre-label nre-blog-back">
              ← Back to blog
            </Link>
            <p className="nre-kicker nre-blog-post__kicker">Author</p>
            <h1 className="nre-heading-lg">{authorName || author}</h1>
            {authorTitle && <p className="nre-body-lg nre-muted">{authorTitle}</p>}
            {authorUrl && (
              <Link href={authorUrl} className="nre-body-md nre-blog-author-head__handle">
                @{authorUrl.split("/").pop()}
              </Link>
            )}
            {authorBio && (
              <p className="nre-body-lg nre-muted nre-blog-author-head__bio">{authorBio}</p>
            )}
          </div>
          <div className="nre-blog-post__meta">
            {authorImageUrl && (
              <img
                src={authorImageUrl}
                alt={`${authorName || author}`}
                className="nre-blog-author-head__avatar"
              />
            )}
            {hasSocial && (
              <div className="nre-blog-share__row">
                <SocialLink name="GitHub" href={authorGithub} />
                <SocialLink name="LinkedIn" href={authorLinkedin} />
                <SocialLink name="Twitter" href={authorTwitter} />
              </div>
            )}
            <p className="nre-label nre-muted">{totalPosts} articles published</p>
          </div>
        </header>

        <BlogPostItems items={items} />
      </BlogLayout>
    </HtmlClassNameProvider>
  );
}
