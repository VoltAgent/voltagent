import Link from "@docusaurus/Link";
import { HtmlClassNameProvider, PageMetadata, ThemeClassNames } from "@docusaurus/theme-common";
import { BlogHead, BlogIntro } from "@site/src/components/nre-landing/BlogChrome";
import BlogLayout from "@theme/BlogLayout";
import SearchMetadata from "@theme/SearchMetadata";
import clsx from "clsx";
import React from "react";

export default function BlogTagsListPage({ tags }) {
  const allTags = tags || [];

  return (
    <HtmlClassNameProvider
      className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogTagsListPage)}
    >
      <PageMetadata title="All Tags" />
      <SearchMetadata tag="blog_tags_list" />
      <BlogLayout cta>
        <BlogHead title="All Topics">
          <BlogIntro />
        </BlogHead>
        <div className="nre-blog-topics">
          {allTags.map((tag) => (
            <Link key={tag.permalink} to={tag.permalink} className="nre-blog-topics__cell">
              <span className="nre-blog-topics__row">
                <h2 className="nre-heading-sm">{tag.label}</h2>
                <span className="nre-tag">
                  {tag.count} {tag.count === 1 ? "post" : "posts"}
                </span>
              </span>
              <span className="nre-body-md nre-muted">View all posts about {tag.label}</span>
            </Link>
          ))}
        </div>
      </BlogLayout>
    </HtmlClassNameProvider>
  );
}
