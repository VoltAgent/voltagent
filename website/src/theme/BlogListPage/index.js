import { translate } from "@docusaurus/Translate";
import { HtmlClassNameProvider, PageMetadata, ThemeClassNames } from "@docusaurus/theme-common";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import {
  BlogHead,
  BlogIntro,
  BlogPager,
  BlogTagBar,
} from "@site/src/components/nre-landing/BlogChrome";
import BlogLayout from "@theme/BlogLayout";
import BlogPostItems from "@theme/BlogPostItems";
import SearchMetadata from "@theme/SearchMetadata";
import clsx from "clsx";
import React from "react";

function BlogListPageMetadata(props) {
  const { metadata } = props;
  const {
    siteConfig: { title: siteTitle },
  } = useDocusaurusContext();
  const { blogDescription, blogTitle, permalink } = metadata;
  const isBlogOnlyMode = permalink === "/";
  const title = isBlogOnlyMode ? siteTitle : blogTitle;
  return (
    <>
      <PageMetadata title={title} description={blogDescription} />
      <SearchMetadata tag="blog_posts_list" />
    </>
  );
}

/** "Newer Entries" and "Older Entries", drawn only when the list has more pages. */
export function BlogListPager({ metadata }) {
  const { previousPage, nextPage } = metadata;
  return (
    <BlogPager
      ariaLabel={translate({
        id: "theme.blog.paginator.navAriaLabel",
        message: "Blog list page navigation",
        description: "The ARIA label for the blog pagination",
      })}
      newer={
        previousPage && {
          to: previousPage,
          label: translate({
            id: "theme.blog.paginator.newerEntries",
            message: "Newer Entries",
            description: "The label used to navigate to the newer blog posts page (previous page)",
          }),
        }
      }
      older={
        nextPage && {
          to: nextPage,
          label: translate({
            id: "theme.blog.paginator.olderEntries",
            message: "Older Entries",
            description: "The label used to navigate to the older blog posts page (next page)",
          }),
        }
      }
    />
  );
}

function BlogListPageContent(props) {
  const { metadata, items } = props;
  const allTags = metadata.allTags || [];

  return (
    <BlogLayout cta>
      <BlogHead title="AI Engineering">
        <BlogIntro />
      </BlogHead>
      <BlogTagBar tags={allTags} />
      <BlogPostItems items={items} lead={metadata.page === 1} />
      <BlogListPager metadata={metadata} />
    </BlogLayout>
  );
}

export default function BlogListPage(props) {
  return (
    <HtmlClassNameProvider
      className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogListPage)}
    >
      <BlogListPageMetadata {...props} />
      <BlogListPageContent {...props} />
    </HtmlClassNameProvider>
  );
}
