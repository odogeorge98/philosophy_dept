import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from '../styles/News.module.css';

type NewsItem = {
  id: number;
  tag?: string | null;
  date?: string | null;
  title: string;
  description: string;
  excerpt?: string;
  author?: string | null;
  imageUrl?: string | null;
};

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
const FALLBACK_IMAGE = '/placeholder.png';

// Helper to resolve image URLs returned from backend
const resolveImageUrl = (image?: string | null) => {
  if (!image) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(image)) return image;
  let normalized = image.replace(/^\/+/, '');
  if (!/^uploads\//i.test(normalized)) normalized = `uploads/${normalized}`;
  return `${API_BASE}/${normalized}`;
};

// Helper to create a brief excerpt from description
const createContentPreview = (description: string, maxLength = 120) => {
  if (!description) return '';
  const plainText = description.replace(/<[^>]*>/g, '');
  if (plainText.length <= maxLength) return plainText;
  return plainText.substring(0, maxLength) + '...';
};

const NewsPage: React.FC = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`${API_BASE}/api/news`);
        if (!res.ok) throw new Error('Failed to fetch news');
        const data: NewsItem[] = await res.json();
        
        // Enhance news items with content preview
        const enhancedData = data.map(item => ({
          ...item,
          excerpt: createContentPreview(item.description)
        }));
        
        setNews(enhancedData);
        setError(null);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };
    fetchNews();
  }, []);

  // Filter news based on search query
  const filtered = news.filter(n =>
    (n.title || '').toLowerCase().includes(query.toLowerCase()) ||
    (n.description || '').toLowerCase().includes(query.toLowerCase()) ||
    (n.author || '').toLowerCase().includes(query.toLowerCase())
  );

  const featured = filtered.slice(0, 3);
  const latest = filtered.slice(3);

  if (isLoading) {
    return (
      <div className={styles.newsPage}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading news...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.newsPage}>
        <div className={styles.errorContainer}>
          <h2>Unable to Load News</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className={styles.retryButton}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.newsPage}>
      <header className={styles.newsHeader}>
        <div className={styles.headerOverlay}>
          <div className={styles.headerContent}>
            <h1 className={styles.newsTitle}>
              Philosophy Department News & Events
            </h1>
            <p className={styles.headerSubtitle}>
              Stay updated with the latest happenings in our department
            </p>
            <div className={styles.searchContainer}>
              <input
                type="text"
                placeholder="Search news, events, faculty..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={styles.searchInput}
              />
              <button className={styles.searchButton}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 极速赛车开奖直播 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className={styles.newsContainer}>
        <section className={styles.featuredStories}>
          <h2 className={styles.sectionTitle}>Featured Stories</h2>
          <div className={styles.storiesGrid}>
            {featured.length === 0 && (
              <div className={styles.emptyState}>
                <p>No featured stories found.</p>
              </div>
            )}
            {featured.map((item) => (
              <div className={styles.storyCard} key={item.id}>
                <div className={styles.imageContainer}>
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.title}
                    className={styles.storyImage}
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                  />
                  <div className={styles.overlayContent}>
                    {item.tag && <div className={styles.storyTag}>{item.tag}</div>}
                    {item.date && <div className={styles.storyDate}>{item.date}</div>}
                  </div>
                </div>
                <div className={styles.storyContent}>
                  <h3 className={styles.storyTitle}>{item.title}</h3>
                  <p className={styles.contentPreview}>
                    {item.excerpt}
                  </p>
                  <Link to={`/news/${item.id}`} className={styles.readMore}>
                    Read More →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.latestNews}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Latest News</h2>
            <div className={styles.divider} />
          </div>

          <div className={styles.newsGrid}>
            {latest.length === 0 && (
              <div className={styles.emptyState}>
                <p>No news items found.</p>
              </div>
            )}
            {latest.map((item) => (
              <div className={styles.newsCard} key={item.id}>
                <div className={styles.newsImageContainer}>
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.title}
                    className={styles.newsImage}
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                  />
                </div>
                <div className={styles.newsContent}>
                  {item.date && <div className={styles.newsDate}>{item.date}</div>}
                  <h3 className={styles.newsHeading}>{item.title}</h3>
                  <p className={styles.contentPreview}>
                    {item.excerpt}
                  </p>
                  <div className={styles.newsFooter}>
                    {item.author && <p className={styles.newsAuthor}>by {item.author}</p>}
                    <Link to={`/news/${item.id}`} className={styles.readMore}>
                      Read More →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default NewsPage;