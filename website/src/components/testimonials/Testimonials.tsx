// @ts-ignore
import tweetsData from "@site/.docusaurus/fetch-tweets-plugin/default/tweets.json";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArticleCard } from "./ArticleCard";
import { DiscordMessage } from "./DiscordMessage";
import { LinkedInMessage } from "./LinkedInMessage";
import { LinkedInPost } from "./LinkedInPost";
import { StaticTweet } from "./StaticTweet";
import {
  articles,
  discordMessages,
  linkedInMessages,
  linkedInPosts,
  testimonialTweetIds,
} from "./data";

// Seamless infinite scroll CSS with calculated values
const scrollAnimation = `
  @keyframes seamlessScrollLeft {
    0% {
      transform: translateX(0);
    }
    100% {
      transform: translateX(-50%);
    }
  }

  @keyframes seamlessScrollRight {
    0% {
      transform: translateX(-50%);
    }
    100% {
      transform: translateX(0);
    }
  }

  .seamless-scroll-left {
    animation: seamlessScrollLeft 80s linear infinite;
    will-change: transform;
  }

  .seamless-scroll-right {
    animation: seamlessScrollRight 100s linear infinite;
    will-change: transform;
  }

  .seamless-scroll-articles {
    animation: seamlessScrollLeft 60s linear infinite;
    will-change: transform;
  }

  .animation-paused {
    animation-play-state: paused;
  }

  /* Pause animations when not visible to save performance */
  .animations-disabled .seamless-scroll-left,
  .animations-disabled .seamless-scroll-right,
  .animations-disabled .seamless-scroll-articles {
    animation-play-state: paused;
  }

  @media (pointer: coarse) {
    .seamless-scroll-left {
      animation-duration: 120s;
    }
    
    .seamless-scroll-right {
      animation-duration: 140s;
    }

    .seamless-scroll-articles {
      animation-duration: 100s;
    }
  }

  /* Reduce animations on low-performance devices */
  @media (prefers-reduced-motion: reduce) {
    .seamless-scroll-left,
    .seamless-scroll-right,
    .seamless-scroll-articles {
      animation-duration: 200s;
    }
  }
`;

export function Testimonials() {
  // Tweets data is loaded via static import

  // Animation control states for each row
  const [isTweetsRowPaused, setIsTweetsRowPaused] = useState(false);
  const [isDiscordRowPaused, setIsDiscordRowPaused] = useState(false);
  const [isArticlesRowPaused, setIsArticlesRowPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);

  // Refs for each scrolling row
  const tweetsRowRef = useRef<HTMLDivElement>(null);
  const discordRowRef = useRef<HTMLDivElement>(null);
  const articlesRowRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Intersection Observer to pause animations when not visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 },
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // ResizeObserver to monitor content height changes
  useEffect(() => {
    if (!contentRef.current || !isVisible) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const height = entry.contentRect.height;
        if (height > 0) {
          setLockedHeight(height);
        }
      }
    });

    resizeObserver.observe(contentRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [isVisible]);

  // Create mixed content for seamless scrolling
  const mixedContent = [];
  const maxLength = Math.max(testimonialTweetIds.length, linkedInPosts.length);

  for (let i = 0; i < maxLength; i++) {
    if (i < testimonialTweetIds.length) {
      mixedContent.push({
        type: "tweet" as const,
        id: testimonialTweetIds[i],
        key: `tweet-${testimonialTweetIds[i]}`,
      });
    }

    if (i < linkedInPosts.length) {
      mixedContent.push({
        type: "linkedin" as const,
        data: linkedInPosts[i],
        key: `linkedin-${linkedInPosts[i].id}`,
      });
    }
  }

  // Create mixed Discord/LinkedIn messages content
  const mixedDiscordContent = [];
  const maxDiscordLength = Math.max(discordMessages.length, linkedInMessages.length);

  for (let i = 0; i < maxDiscordLength; i++) {
    if (i < discordMessages.length) {
      mixedDiscordContent.push({
        type: "discord" as const,
        data: discordMessages[i],
        key: `discord-${discordMessages[i].username}-${i}`,
      });
    }

    if (i < linkedInMessages.length) {
      mixedDiscordContent.push({
        type: "linkedinmsg" as const,
        data: linkedInMessages[i],
        key: `linkedinmsg-${linkedInMessages[i].id}`,
      });
    }
  }

  // Minimal duplication - just one copy for seamless effect
  const seamlessMixedContent = [...mixedContent, ...mixedContent];
  const seamlessMixedDiscordContent = [...mixedDiscordContent, ...mixedDiscordContent];
  const seamlessArticles = [...articles, ...articles];

  // Event handlers for tweets row (scrolling left)
  const handleTweetsRowTouchStart = useCallback(() => setIsTweetsRowPaused(true), []);
  const handleTweetsRowTouchEnd = useCallback(() => setIsTweetsRowPaused(false), []);
  const handleTweetsRowMouseEnter = useCallback(() => setIsTweetsRowPaused(true), []);
  const handleTweetsRowMouseLeave = useCallback(() => setIsTweetsRowPaused(false), []);

  // Event handlers for discord row (scrolling right)
  const handleDiscordRowTouchStart = useCallback(() => setIsDiscordRowPaused(true), []);
  const handleDiscordRowTouchEnd = useCallback(() => setIsDiscordRowPaused(false), []);
  const handleDiscordRowMouseEnter = useCallback(() => setIsDiscordRowPaused(true), []);
  const handleDiscordRowMouseLeave = useCallback(() => setIsDiscordRowPaused(false), []);

  // Event handlers for articles row (scrolling left)
  const handleArticlesRowTouchStart = useCallback(() => setIsArticlesRowPaused(true), []);
  const handleArticlesRowTouchEnd = useCallback(() => setIsArticlesRowPaused(false), []);
  const handleArticlesRowMouseEnter = useCallback(() => setIsArticlesRowPaused(true), []);
  const handleArticlesRowMouseLeave = useCallback(() => setIsArticlesRowPaused(false), []);

  // Add touch event listeners
  useEffect(() => {
    // Tweets row listeners
    const tweetsElement = tweetsRowRef.current;
    if (tweetsElement) {
      tweetsElement.addEventListener("touchstart", handleTweetsRowTouchStart, {
        passive: true,
      });
      tweetsElement.addEventListener("touchend", handleTweetsRowTouchEnd, {
        passive: true,
      });
    }

    // Discord row listeners
    const discordElement = discordRowRef.current;
    if (discordElement) {
      discordElement.addEventListener("touchstart", handleDiscordRowTouchStart, { passive: true });
      discordElement.addEventListener("touchend", handleDiscordRowTouchEnd, {
        passive: true,
      });
    }

    // Articles row listeners
    const articlesElement = articlesRowRef.current;
    if (articlesElement) {
      articlesElement.addEventListener("touchstart", handleArticlesRowTouchStart, {
        passive: true,
      });
      articlesElement.addEventListener("touchend", handleArticlesRowTouchEnd, {
        passive: true,
      });
    }

    return () => {
      // Clean up tweets row listeners
      if (tweetsElement) {
        tweetsElement.removeEventListener("touchstart", handleTweetsRowTouchStart);
        tweetsElement.removeEventListener("touchend", handleTweetsRowTouchEnd);
      }

      // Clean up discord row listeners
      if (discordElement) {
        discordElement.removeEventListener("touchstart", handleDiscordRowTouchStart);
        discordElement.removeEventListener("touchend", handleDiscordRowTouchEnd);
      }

      // Clean up articles row listeners
      if (articlesElement) {
        articlesElement.removeEventListener("touchstart", handleArticlesRowTouchStart);
        articlesElement.removeEventListener("touchend", handleArticlesRowTouchEnd);
      }
    };
  }, [
    handleTweetsRowTouchStart,
    handleTweetsRowTouchEnd,
    handleDiscordRowTouchStart,
    handleDiscordRowTouchEnd,
    handleArticlesRowTouchStart,
    handleArticlesRowTouchEnd,
  ]);

  return (
    <div ref={containerRef} className={`relative ${!isVisible ? "animations-disabled" : ""}`}>
      {/* Header with full-width background */}
      <div className="w-full bg-[#101010] relative z-10 landing-xs:py-10 landing-md:py-10">
        <div className="max-w-9xl xs:px-4 lg:px-8 mx-auto">
          <div className="text-left max-w-xl mx-4">
            <p className="landing-xs:text-sm landing-md:text-lg landing-xs:mb-2 landing-md:mb-4 font-semibold  text-[#b8b3b0] tracking-wide uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-main-emerald inline-block" />
              Fast Growing Community
            </p>
            <h2 className="mt-1 landing-xs:text-2xl landing-md:text-4xl landing-xs:mb-2 !mb-0 landing-md:mb-4 landing-xs:font-normal landing-md:font-normal text-white sm:text-5xl sm:tracking-tight mb-0">
              What are they saying?
            </h2>
          </div>
        </div>
      </div>

      <div className="max-w-9xl xs:px-4   lg:px-8 mx-auto landing-xs:mb-16 landing-md:mb-36 mt-12">
        <style>{scrollAnimation}</style>

        {/* Use locked height to preserve layout space and prevent layout shifts when the content is unmounted */}
        <div style={{ height: lockedHeight ? `${lockedHeight}px` : "800px" }}>
          {/* Only render animations if component is visible */}
          {isVisible && (
            <div ref={contentRef}>
              {/* Tweets Row - Scrolling Left */}
              <div className="relative mb-1 ">
                <div
                  ref={tweetsRowRef}
                  className="flex overflow-hidden"
                  style={{
                    width: "100%",
                    maxWidth: "100%",
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    WebkitOverflowScrolling: "touch",
                    WebkitMaskImage:
                      "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                    maskImage:
                      "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                  }}
                  onMouseEnter={handleTweetsRowMouseEnter}
                  onMouseLeave={handleTweetsRowMouseLeave}
                >
                  <div
                    className={`flex space-x-6 py-4 seamless-scroll-left ${
                      isTweetsRowPaused ? "animation-paused" : ""
                    }`}
                  >
                    {seamlessMixedContent
                      .filter((item) => {
                        // Filter out tweets that don't exist or are missing required data
                        if (item.type === "tweet") {
                          const tweet = tweetsData?.[item.id];
                          return tweet?.id_str && tweet.user;
                        }
                        return true;
                      })
                      .map((item, index) => (
                        <div key={`${item.key}-${index}`} className="flex-shrink-0 w-80">
                          {item.type === "tweet" ? (
                            <StaticTweet tweet={tweetsData?.[item.id]} />
                          ) : (
                            <LinkedInPost
                              profileImage={item.data.profileImage}
                              name={item.data.name}
                              title={item.data.title}
                              content={item.data.content}
                              url={item.data.url}
                            />
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Discord Messages Row - Scrolling Right */}
              <div className="relative mb-1">
                <div
                  ref={discordRowRef}
                  className="flex overflow-hidden"
                  style={{
                    width: "100%",
                    maxWidth: "100%",
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    WebkitOverflowScrolling: "touch",
                    WebkitMaskImage:
                      "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                    maskImage:
                      "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                  }}
                  onMouseEnter={handleDiscordRowMouseEnter}
                  onMouseLeave={handleDiscordRowMouseLeave}
                >
                  <div
                    className={`flex space-x-6 py-4 seamless-scroll-right ${
                      isDiscordRowPaused ? "animation-paused" : ""
                    }`}
                  >
                    {seamlessMixedDiscordContent.map((item, index) => (
                      <div key={`${item.key}-${index}`} className="flex-shrink-0 w-80">
                        {item.type === "discord" ? (
                          <DiscordMessage
                            username={item.data.username}
                            discriminator={item.data.discriminator}
                            message={item.data.message}
                            timestamp={item.data.timestamp}
                          />
                        ) : (
                          <LinkedInMessage
                            username={item.data.username}
                            title={item.data.title}
                            message={item.data.message}
                            timestamp={item.data.timestamp}
                            avatar={item.data.avatar}
                            url={item.data.url}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Articles Section */}
              <div className="mt-1">
                <div className="relative">
                  <div
                    ref={articlesRowRef}
                    className="flex overflow-hidden"
                    style={{
                      width: "100%",
                      maxWidth: "100%",
                      scrollbarWidth: "none",
                      msOverflowStyle: "none",
                      WebkitOverflowScrolling: "touch",
                      WebkitMaskImage:
                        "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                      maskImage:
                        "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                    }}
                    onMouseEnter={handleArticlesRowMouseEnter}
                    onMouseLeave={handleArticlesRowMouseLeave}
                  >
                    <div
                      className={`flex space-x-6 py-4 seamless-scroll-articles ${
                        isArticlesRowPaused ? "animation-paused" : ""
                      }`}
                    >
                      {seamlessArticles.map((article, index) => (
                        <div
                          key={`article-${article.title.replace(/\s+/g, "-").toLowerCase()}-${index}`}
                          className="flex-shrink-0 w-80"
                        >
                          <ArticleCard
                            title={article.title}
                            coverImage={article.coverImage}
                            excerpt={article.excerpt}
                            author={article.author}
                            publication={(article as any).publication}
                            date={(article as any).date}
                            readTime={(article as any).readTime}
                            url={article.url}
                            type={article.type}
                            videoId={article.videoId}
                            channel={(article as any).channel}
                            views={(article as any).views}
                            duration={(article as any).duration}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
