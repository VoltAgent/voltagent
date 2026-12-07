import Link from "@docusaurus/Link";
import { useBlogPost } from "@docusaurus/theme-common/internal";
import { ReadingTime } from "@site/src/components/blog/common";
import { BlogCover, formatBlogDate } from "@site/src/components/nre-landing/BlogChrome";
import BlogPostItemContainer from "@theme/BlogPostItem/Container";
import clsx from "clsx";
import React from "react";

/*
 * One post in a list. "card" is the article card of the grid; "lead" is the
 * wide split row that opens the blog list. The title link covers the whole
 * cell, the tag links sit above it.
 */
export default function BlogPostItem({ className, variant = "card" }) {
  const { metadata, assets, frontMatter } = useBlogPost();
  const { permalink, title, date, description, tags, authors, readingTime } = metadata;
  const isLead = variant === "lead";
  const image = assets.image ?? frontMatter.image;
  const author = authors?.[0];
  const authorImage = assets.authorsImageUrls?.[0] ?? author?.imageURL;
  const Title = isLead ? "h2" : "h3";

  return (
    <BlogPostItemContainer
      className={clsx(isLead ? "nre-blog-lead" : "nre-blog-card", "nre-blog-item", className)}
    >
      <BlogCover src={image} alt="" eager={isLead} className="nre-blog-item__cover" />
      <div className="nre-blog-item__body">
        <p className="nre-blog-item__meta">
          <span className="nre-blog-item__tags">
            {tags.slice(0, 3).map((tag) => (
              <Link key={tag.permalink} to={tag.permalink}>
                {tag.label}
              </Link>
            ))}
          </span>
          <time dateTime={date}>{formatBlogDate(date)}</time>
        </p>
        <Title className={clsx("nre-blog-item__title", isLead && "nre-heading-lg")}>
          <Link itemProp="url" to={permalink}>
            {title}
          </Link>
        </Title>
        <p className={clsx("nre-blog-item__desc", isLead && "nre-body-lg")}>{description}</p>
        <p className="nre-blog-item__foot">
          {author && (
            <span className="nre-blog-item__author">
              {authorImage && <img src={authorImage} alt="" loading="lazy" />}
              {author.name}
            </span>
          )}
          {typeof readingTime !== "undefined" && (
            <span>
              <ReadingTime readingTime={readingTime} />
            </span>
          )}
        </p>
      </div>
    </BlogPostItemContainer>
  );
}
