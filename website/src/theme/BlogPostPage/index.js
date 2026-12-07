import React from "react";

import { translate } from "@docusaurus/Translate";
import { HtmlClassNameProvider, ThemeClassNames } from "@docusaurus/theme-common";
import { BlogPostProvider, useBlogPost } from "@docusaurus/theme-common/internal";
import { BlogPostPageView, SimilarBlogs } from "@site/src/components/blog/blog-post-page";
import { BlogPager } from "@site/src/components/nre-landing/BlogChrome";
import BlogLayout from "@theme/BlogLayout";
import BlogPostPageMetadata from "@theme/BlogPostPage/Metadata";
import Unlisted from "@theme/Unlisted";
import clsx from "clsx";

function BlogPostPageContent({ children }) {
  const { metadata, toc } = useBlogPost();
  const { nextItem, prevItem, frontMatter, unlisted } = metadata;
  const {
    hide_table_of_contents: hideTableOfContents,
    toc_min_heading_level: tocMinHeadingLevel,
    toc_max_heading_level: tocMaxHeadingLevel,
  } = frontMatter;

  return (
    <BlogLayout>
      {unlisted && (
        <div className="nre-blog-notice">
          <Unlisted />
        </div>
      )}

      <BlogPostPageView
        toc={!hideTableOfContents && toc.length > 0 ? toc : undefined}
        minHeadingLevel={tocMinHeadingLevel}
        maxHeadingLevel={tocMaxHeadingLevel}
      >
        {children}
      </BlogPostPageView>

      <SimilarBlogs />

      <BlogPager
        ariaLabel={translate({
          id: "theme.blog.post.paginator.navAriaLabel",
          message: "Blog post page navigation",
          description: "The ARIA label for the blog posts pagination",
        })}
        newer={
          prevItem && {
            to: prevItem.permalink,
            title: prevItem.title,
            label: translate({
              id: "theme.blog.post.paginator.newerPost",
              message: "Newer Post",
              description: "The blog post button label to navigate to the newer/previous post",
            }),
          }
        }
        older={
          nextItem && {
            to: nextItem.permalink,
            title: nextItem.title,
            label: translate({
              id: "theme.blog.post.paginator.olderPost",
              message: "Older Post",
              description: "The blog post button label to navigate to the older/next post",
            }),
          }
        }
      />
    </BlogLayout>
  );
}

export default function BlogPostPage(props) {
  const BlogPostContent = props.content;
  return (
    <BlogPostProvider content={props.content} isBlogPostPage>
      <HtmlClassNameProvider
        className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogPostPage)}
      >
        <BlogPostPageMetadata />
        <BlogPostPageContent>
          <BlogPostContent />
        </BlogPostPageContent>
      </HtmlClassNameProvider>
    </BlogPostProvider>
  );
}
