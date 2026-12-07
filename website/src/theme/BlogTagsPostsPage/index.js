import { translate } from "@docusaurus/Translate";
import {
  HtmlClassNameProvider,
  PageMetadata,
  ThemeClassNames,
  usePluralForm,
} from "@docusaurus/theme-common";
import { BlogHead, BlogIntro, BlogTagBar } from "@site/src/components/nre-landing/BlogChrome";
import BlogLayout from "@theme/BlogLayout";
import { BlogListPager } from "@theme/BlogListPage";
import BlogPostItems from "@theme/BlogPostItems";
import SearchMetadata from "@theme/SearchMetadata";
import Unlisted from "@theme/Unlisted";
import clsx from "clsx";
import React from "react";

// Very simple pluralization: probably good enough for now
function useBlogPostsPlural() {
  const { selectMessage } = usePluralForm();
  return (count) =>
    selectMessage(
      count,
      translate(
        {
          id: "theme.blog.post.plurals",
          description:
            'Pluralized label for "{count} posts". Use as much plural forms (separated by "|") as your language support (see https://www.unicode.org/cldr/cldr-aux/charts/34/supplemental/language_plural_rules.html)',
          message: "One post|{count} posts",
        },
        { count },
      ),
    );
}

function useBlogTagsPostsPageTitle(tag) {
  const blogPostsPlural = useBlogPostsPlural();
  return translate(
    {
      id: "theme.blog.tagTitle",
      description: "The title of the page for a blog tag",
      message: '{nPosts} tagged with "{tagName}"',
    },
    { nPosts: blogPostsPlural(tag.count), tagName: tag.label },
  );
}

function BlogTagsPostsPageMetadata({ tag }) {
  const title = useBlogTagsPostsPageTitle(tag);
  return (
    <>
      <PageMetadata title={title} />
      <SearchMetadata tag="blog_tags_posts" />
    </>
  );
}

function BlogTagsPostsPageContent({ tag, items, listMetadata, tags }) {
  const title = useBlogTagsPostsPageTitle(tag);
  const allTags = tags?.allTags || [];

  return (
    <BlogLayout cta>
      {tag.unlisted && (
        <div className="nre-blog-notice">
          <Unlisted />
        </div>
      )}
      <BlogHead title={title}>
        <BlogIntro />
      </BlogHead>
      <BlogTagBar tags={allTags} active={tag.label} />
      <BlogPostItems items={items} />
      <BlogListPager metadata={listMetadata} />
    </BlogLayout>
  );
}

export default function BlogTagsPostsPage(props) {
  const { tags = [], ...rest } = props;
  return (
    <HtmlClassNameProvider
      className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogTagPostListPage)}
    >
      <BlogTagsPostsPageMetadata {...rest} />
      <BlogTagsPostsPageContent {...rest} tags={tags} />
    </HtmlClassNameProvider>
  );
}
