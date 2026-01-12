// src/pages/NewsDetail.tsx
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import styles from '../styles/NewsDetail.module.css';

type NewsItem = {
  id: number | string;
  title: string;
  date: string;
  author?: string;
  excerpt?: string;
  body?: string;      // This will now be populated by the backend
  imageUrl?: string;
  tag?: string;
};

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
const PLACEHOLDER = '/placeholder.png';

const resolveImageUrl = (img?: string | null) => {
  if (!img) return PLACEHOLDER;
  if (/^https?:\/\//i.test(img)) return img;
  let normalized = String(img).replace(/^\/+/, '');
  if (!/^uploads\//i.test(normalized)) normalized = `uploads/${normalized}`;
  return `${API_BASE}/${normalized}`;
};

const FALLBACK_NEWS: NewsItem = {
  id: 'local-1',
  title: 'Department Hosts Ethics in AI Conference',
  date: 'October 15, 2025',
  author: 'Department News',
  imageUrl: '/resources/img1.jpg',
  tag: 'Symposium',
  excerpt:
    'The Department of Philosophy hosted its annual symposium, drawing scholars from across the globe to discuss the ethical implications of artificial intelligence.',
  body:
    `<p>The annual Ethics in AI conference gathered scholars, students and industry experts to discuss practical and philosophical implications of current AI systems. Sessions ranged from algorithmic fairness to global governance frameworks.</p>
     <p>Key highlights included:</p>
     <ul>
       <li>A panel on algorithmic accountability in modern systems.</li>
       <li>In-depth case studies on the use of AI in healthcare and law.</li>
       <li>Interactive workshops on AI ethics pedagogy for university-level courses.</li>
     </ul>
     <p>The event concluded with a keynote from Dr. Anya Nkachi on "Consciousness in the Machine Age," which sparked a vibrant debate among attendees. For more resources and recordings of the sessions, please contact the department office.</p>`
};

const NewsDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [article, setArticle] = useState<NewsItem | null>(null);
  const [related, setRelated] = useState<NewsItem[]>([]);
  const [recent, setRecent] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch main article
  useEffect(() => {
    let mounted = true;
    const fetchArticle = async () => {
      setLoading(true);
      setError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        if (!id) throw new Error('Invalid article ID');
        const res = await fetch(`${API_BASE}/api/news/${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error(`Server responded ${res.status}`);
        const data = await res.json();
        if (mounted) setArticle(data);
      } catch (err) {
        console.warn('Failed to fetch article from API, using fallback', err);
        if (mounted) {
          setArticle(FALLBACK_NEWS);
          setError(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchArticle();
    return () => { mounted = false; };
  }, [id]);

  // Fetch related & recent once article loaded
  useEffect(() => {
    let mounted = true;
    const fetchLists = async () => {
      if (!article) return;
      try {
        const relatedQuery = article.tag ? `tag=${encodeURIComponent(article.tag)}` : 'limit=5';
        const relatedRes = await fetch(`${API_BASE}/api/news?${relatedQuery}`);
        if (relatedRes.ok) {
          const items: NewsItem[] = await relatedRes.json();
          if (mounted) setRelated(items.filter(it => String(it.id) !== String(article.id)).slice(0, 3));
        }

        const recentRes = await fetch(`${API_BASE}/api/news?limit=5`);
        if (recentRes.ok) {
          const items = await recentRes.json();
          if (mounted) setRecent(items || []);
        }
      } catch (err) {
        console.warn('Failed to fetch related/recent news', err);
      }
    };

    fetchLists();
    return () => { mounted = false; };
  }, [article]);

  const renderBody = () => {
    if (!article?.body) return <p className={styles.emptyBody}>This article content is not available.</p>;
    const looksLikeHTML = /<\/?[a-z][\s\S]*>/i.test(article.body);
    if (looksLikeHTML) {
      return <div className={styles.articleBody} dangerouslySetInnerHTML={{ __html: article.body }} />;
    }
    return (
      <div className={styles.articleBody}>
        {article.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
      </div>
    );
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingShell}>
          <div className={styles.loader} aria-hidden />
          <div className={styles.loadingText}>Loading article…</div>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className={styles.page}>
        <div className={styles.errorState}>
          <h2>Article Not Found</h2>
          <p>Sorry, we couldn't find the article you were looking for.</p>
          <Link to="/news" className={styles.backLink}>← Back to All News</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <nav className={styles.breadcrumbs}>
          <Link to="/news" className={styles.backLink}>← Back to All News</Link>
        </nav>

        <article className={styles.heroGrid} aria-labelledby="article-title">
          <header className={styles.heroCard}>
            <div className={styles.metaRow}>
              <span className={styles.tagPill}>{article.tag || 'News'}</span>
              <time dateTime={article.date} className={styles.dateText}>{article.date}</time>
            </div>

            <h1 id="article-title" className={styles.title}>{article.title}</h1>

            <div className={styles.byline}>
              {article.author && <span className={styles.author}>By {article.author}</span>}
              <button
                className={styles.ctaButton}
                onClick={() => {
                  // example CTA — could open contact modal or navigate
                  navigate('/contact');
                }}
              >
                Contact Department
              </button>
            </div>

            <p className={styles.lede}>{article.excerpt}</p>

            <div className={styles.heroActions}>
              <a
                className={styles.sharePrimary}
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${window.location.href}`}
                target="_blank" rel="noreferrer"
                aria-label="Share on Twitter"
              >
                Share
              </a>
              <button className={styles.saveButton} onClick={() => alert('Saved to reading list')}>
                Save
              </button>
            </div>
          </header>

          <figure className={styles.heroImageWrapper}>
            <img
              className={styles.heroImage}
              src={resolveImageUrl(article.imageUrl)}
              alt={article.title}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = PLACEHOLDER; }}
            />
          </figure>
        </article>

        <div className={styles.contentGrid}>
          <main className={styles.main}>
            {renderBody()}

            <div className={styles.articleFooter}>
              <div className={styles.shareLabel}>Share this article</div>
              <div className={styles.shareButtons}>
                <a
                  className={styles.shareBtn}
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${window.location.href}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Twitter
                </a>
                <a
                  className={styles.shareBtn}
                  href={`https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Facebook
                </a>
                <a
                  className={styles.shareBtn}
                  href={`https://www.linkedin.com/shareArticle?mini=true&url=${window.location.href}&title=${article.title}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  LinkedIn
                </a>
              </div>
            </div>

            {related.length > 0 && (
              <section className={styles.relatedSection} aria-labelledby="related-heading">
                <h3 id="related-heading">Related News</h3>
                <div className={styles.relatedList}>
                  {related.map(r => (
                    <Link to={`/news/${r.id}`} key={r.id} className={styles.relatedItem}>
                      <div className={styles.relatedThumb}>
                        <img src={resolveImageUrl(r.imageUrl)} alt={r.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = PLACEHOLDER; }} />
                      </div>
                      <div className={styles.relatedInfo}>
                        <h4>{r.title}</h4>
                        <time>{r.date}</time>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </main>

          <aside className={styles.sidebar}>
            <div className={styles.widget}>
              <h4 className={styles.widgetTitle}>Recent News</h4>
              <ul className={styles.recentList}>
                {recent.map(r => (
                  <li key={r.id} className={styles.recentListItem}>
                    <Link to={`/news/${r.id}`} className={styles.recentLink}>
                      <div className={styles.recentThumb}>
                        <img src={resolveImageUrl(r.imageUrl)} alt={r.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = PLACEHOLDER; }} />
                      </div>
                      <div className={styles.recentMeta}>
                        <span className={styles.recentTitle}>{r.title}</span>
                        <time className={styles.recentDate}>{r.date}</time>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

    
          </aside>
        </div>
      </div>
    </div>
  );
};

export default NewsDetail;
