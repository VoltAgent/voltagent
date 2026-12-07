import { BlogPostProvider } from "@docusaurus/theme-common/internal";
import BlogPostItem from "@theme/BlogPostItem";
import React from "react";

/*
 * Post list: an optional lead row (posts flagged `is_featured`, or the newest
 * post when none is flagged) followed by the hairline grid of article cards.
 */
export default function BlogPostItems({
  items,
  component: BlogPostItemComponent = BlogPostItem,
  lead = false,
  children,
}) {
  // two posts that share a slug reach the list as the same post twice: show it once
  const seen = new Set();
  const posts = items.filter(({ content }) => {
    const id = content.metadata.source ?? content.metadata.permalink;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const featured = lead ? posts.filter((item) => item.content.frontMatter?.is_featured) : [];
  const leadItems = lead && featured.length === 0 ? posts.slice(0, 1) : featured;
  const gridItems = posts.filter((item) => !leadItems.includes(item));

  const renderItem = ({ content: BlogPostContent }, variant) => (
    <BlogPostProvider
      key={BlogPostContent.metadata.source ?? BlogPostContent.metadata.permalink}
      content={BlogPostContent}
    >
      <BlogPostItemComponent variant={variant}>
        <BlogPostContent />
      </BlogPostItemComponent>
    </BlogPostProvider>
  );

  return (
    <>
      {children}
      {leadItems.map((item) => renderItem(item, "lead"))}
      {gridItems.length > 0 && (
        <div className="nre-blog-grid">{gridItems.map((item) => renderItem(item, "card"))}</div>
      )}
    </>
  );
}
