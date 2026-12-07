import Link from "@docusaurus/Link";
import React from "react";
import { formatBlogDate } from "../nre-landing/BlogChrome";
import { SectionHead } from "../nre-landing/SectionHead";

/*
 * Three hand-picked posts as a section of a page drawn in the DESIGN.md
 * system. Render it inside `NreShell` / `.nre-page`; it brings its own styles
 * through the blog chrome import.
 */

// Function to extract date from slug directory format (YYYY-MM-DD-...)
const getDateFromSlugDir = (slugDir: string): string => {
  const dateMatch = slugDir.match(/^(\d{4}-\d{2}-\d{2})/);
  return dateMatch ? dateMatch[1] : new Date().toISOString().split("T")[0]; // Fallback to today
};

// Function to truncate text after specified number of words
const truncateByWords = (text: string, wordCount = 12): string => {
  const words = text.split(" ");
  if (words.length <= wordCount) return text;
  return `${words.slice(0, wordCount).join(" ")}...`;
};

// TODO: Ideally, fetch blog post data dynamically or from a build step
// instead of hardcoding it here. Author details should also be linked more robustly.
type BlogPost = {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  author: {
    name: string;
    avatar: string;
  };
  slug: string;
};

const REAL_POSTS: BlogPost[] = [
  {
    id: "1",
    title: "LLM Evaluation - Measuring AI Model Performance",
    excerpt:
      "Learn practical approaches to evaluate large language models, from automatic metrics to human assessment.",
    date: getDateFromSlugDir("2025-07-20-llm-evaluation"),
    author: {
      name: "Necati Ozmen",
      avatar: "https://avatars.githubusercontent.com/u/18739364?v=4",
    },
    slug: "llm-evaluation",
  },
  {
    id: "2",
    title: "Vector Databases and LLM's - Why They Need Each Other",
    excerpt:
      "Understanding how vector databases and LLMs work together, why they complement each other.",
    date: getDateFromSlugDir("2025-09-08-vector-databases-llms"),
    author: {
      name: "Necati Ozmen",
      avatar: "https://avatars.githubusercontent.com/u/18739364?v=4",
    },
    slug: "vector-database",
  },
  {
    id: "3",
    title: "LLM Guardrails - Safe and Secure AI",
    excerpt:
      "Discover practical ways to make your AI applications safer and more reliable with LLM guardrails.",
    date: getDateFromSlugDir("2025-08-07-llm-guardrails"),
    author: {
      name: "Omer Aplak",
      avatar: "https://avatars.githubusercontent.com/u/1110414?v=4",
    },
    slug: "llm-guardrails",
  },
];

export const FeaturedBlog = () => {
  return (
    <section className="nre-section nre-blog">
      <SectionHead
        kicker="Blog"
        title="All about AI Agents"
        sub="We are sharing our knowledge about AI Agents."
      >
        <Link to="/blog" className="nre-btn nre-btn--sm nre-btn--outline nre-blog-featured__all">
          Read all posts
        </Link>
      </SectionHead>
      <div className="nre-blog-grid nre-blog-grid--3">
        {REAL_POSTS.map((post) => (
          <article key={post.id} className="nre-blog-card nre-blog-item">
            <div className="nre-blog-item__body">
              <p className="nre-blog-item__meta">
                <span>Article</span>
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
              </p>
              <h3 className="nre-blog-item__title">
                <a href={`/blog/${post.slug}/`} target="_blank" rel="noreferrer">
                  {truncateByWords(post.title, 7)}
                </a>
              </h3>
              <p className="nre-blog-item__desc">{truncateByWords(post.excerpt, 10)}</p>
              <p className="nre-blog-item__foot">
                <span className="nre-blog-item__author">
                  <img src={post.author.avatar} alt="" loading="lazy" />
                  {post.author.name}
                </span>
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
