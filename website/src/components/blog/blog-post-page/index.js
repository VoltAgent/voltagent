import Link from "@docusaurus/Link";
import { useBlogPost } from "@docusaurus/theme-common/internal";
import { blogPostContainerID } from "@docusaurus/utils-common";
import BlogPostItemContainer from "@theme/BlogPostItem/Container";
import MDXContent from "@theme/MDXContent";
import React from "react";

import { DateComponent, ReadingTime } from "@site/src/components/blog/common";
import { blogAuthorPath } from "@site/src/components/nre-landing/BlogChrome";
import { BlogShare, BlogToc, BlogTocMobile } from "@site/src/components/nre-landing/BlogToc";

/** Up to three posts that share a tag with this one, as a row of link cells. */
export const SimilarBlogs = () => {
  const { metadata } = useBlogPost();
  const MAX_RELATED_POSTS = 3;
  const MAX_WORDS = 12;

  const relatedPosts = (metadata.relatedPosts || []).slice(0, MAX_RELATED_POSTS);

  if (relatedPosts.length === 0) {
    return null;
  }

  return (
    <section className="nre-blog-related">
      <div className="nre-bar nre-bar--first">
        <h2 className="nre-kicker">Related Posts</h2>
      </div>
      <div className="nre-blog-related__grid">
        {relatedPosts.map((post) => {
          const description = post.description ?? "";
          const words = description.split(/\s+/);
          const shortened =
            words.length > MAX_WORDS ? `${words.slice(0, MAX_WORDS).join(" ")}…` : description;

          return (
            <Link key={post.permalink} to={post.permalink} className="nre-blog-related__cell">
              <span className="nre-blog-item__meta">
                <DateComponent date={post.date} formattedDate={post.formattedDate} />
                {post.readingTime && (
                  <span>
                    <ReadingTime readingTime={post.readingTime} />
                  </span>
                )}
              </span>
              <h3 className="nre-heading-sm">{post.title}</h3>
              <span className="nre-body-md nre-muted">{shortened}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

/** First author of the post: square avatar, name linking to the author page, role and bio. */
function PostAuthor({ author }) {
  const authorPath = blogAuthorPath(author.key);
  return (
    <div className="nre-blog-author">
      {author.imageURL && (
        <Link to={authorPath} className="nre-blog-author__avatar">
          <img src={author.imageURL} alt={author.name} />
        </Link>
      )}
      <div>
        <Link to={authorPath} className="nre-body-md nre-blog-author__name">
          {author.name}
        </Link>
        {author.title && (
          <div className="nre-blog-author__role">
            {author.title}
            {author.bio && <span> - </span>}
            {author.bio}
          </div>
        )}
      </div>
    </div>
  );
}

/*
 * The post itself: a header block (back link, tag and date kicker, title on
 * the left; author and reading time on the right), then the article at
 * reading width beside the table of contents and the share links.
 */
export const BlogPostPageView = ({ children, toc, minHeadingLevel, maxHeadingLevel }) => {
  const { metadata, isBlogPostPage } = useBlogPost();
  const { permalink, title, date, formattedDate, readingTime, tags, authors } = metadata;
  const author = authors[0];
  const tocProps = { toc, minHeadingLevel, maxHeadingLevel };

  return (
    <BlogPostItemContainer className="nre-blog-post">
      <div className="nre-blog-post__head">
        <div className="nre-blog-post__headline">
          <Link to="/blog" className="nre-label nre-blog-back">
            ← Back to blog
          </Link>
          <p className="nre-kicker nre-blog-post__kicker">
            {tags.length > 0 ? (
              tags.map((tag) => (
                <Link key={tag.permalink} to={tag.permalink}>
                  {tag.label}
                </Link>
              ))
            ) : (
              <span>Blog</span>
            )}
            <span className="nre-blog-post__date">
              <DateComponent date={date} formattedDate={formattedDate} />
            </span>
          </p>
          <h1 className="nre-heading-lg nre-blog-post__title" itemProp="headline">
            {isBlogPostPage ? (
              title
            ) : (
              <Link itemProp="url" to={permalink}>
                {title}
              </Link>
            )}
          </h1>
        </div>
        <div className="nre-blog-post__meta">
          {author && <PostAuthor author={author} />}
          {typeof readingTime !== "undefined" && (
            <p className="nre-label nre-muted nre-blog-post__reading">
              <ReadingTime readingTime={readingTime} />
            </p>
          )}
        </div>
      </div>

      <div className="nre-blog-post__body">
        <div className="nre-blog-post__main">
          {toc && <BlogTocMobile {...tocProps} />}
          <div id={blogPostContainerID} className="markdown nre-blog-prose" itemProp="articleBody">
            <MDXContent>{children}</MDXContent>
          </div>
          <BlogShare className="nre-blog-share--inline" />
        </div>
        <aside className="nre-blog-post__side">
          <div className="nre-blog-post__side-inner">
            {toc && <BlogToc {...tocProps} />}
            <BlogShare />
          </div>
        </aside>
      </div>
    </BlogPostItemContainer>
  );
};
