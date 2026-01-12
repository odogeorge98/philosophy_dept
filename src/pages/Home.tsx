// src/components/HomePage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Lottie from 'lottie-react';
import styles from '../styles/HomePage.module.css';

import campusImage1 from '../resources/R.jpg';
import campusImage2 from '../resources/img1.jpg';
import campusImage3 from '../resources/img3.jpg';
import VCImage from '../resources/OIP.jpg';

import newsImg1 from '../resources/image1.png';
import newsImg2 from '../resources/image2.png';
import newsImg3 from '../resources/image3.png';

import whyIcon from '../resources/seo-report.png';
import globeIcon from '../resources/megaphone.png';
import gradIcon from '../resources/graduation-cap.png';
import bookIcon from '../resources/team.png';
import arrowIcon from '../resources/right-arrow.png';

import thumb1 from '../resources/book.jpg';
import thumb2 from '../resources/book.jpg';
import thumb3 from '../resources/book.jpg';
import thumb4 from '../resources/book.jpg';

// Lottie files (now using .json extension)
import diplomaticService from '../resources/banks.json';
import military from '../resources/military.json';
import petroleum from '../resources/fac.json';
import banks from '../resources/banking.json';
import publicRelation from '../resources/relation.json';
import publicService from '../resources/work.json';
import nonGovernmental from '../resources/community.json';

interface Highlight {
  thumb: string;
  title: string;
  author: string;
  desc: string;
  link: string;
}

interface Feature {
  icon: string;
  title: string;
  description: string;
}

const features: Feature[] = [
  { icon: whyIcon, title: 'Why study at Philosophy?', description: '"Shape Your Future with Us" Study at a university renowned for academic excellence, cultural diversity, and an innovative learning environment.' },
  { icon: globeIcon, title: 'Global Collaborations', description: '"Collaborate with world-renowned institutions and enjoy access to international learning and research opportunities."' },
  { icon: gradIcon, title: 'Graduate Admissions', description: '"Unlock your potential with advanced degrees tailored to meet global standards and your career aspirations."' },
  { icon: bookIcon, title: 'Scholarships & fees', description: '"Benefit from affordable tuition and a wide range of scholarships designed to support your academic journey."' },
];

interface Leader {
  id: number;
  type?: string;
  name: string;
  title: string;
  bio: string;
  department: string;
  imageUrl?: string | null;
}

interface NewsItem {
  id: number | string;
  title: string;
  date?: string;
  excerpt?: string;
  image?: string;
  imageUrl?: string;
  body?: string;
  author?: string;
}

interface DepartmentStats {
  undergraduates: number;
  msc: number;
  phd: number;
  professors: number;
}

type HeroSlide = { image: string; title: string; buttonText: string };

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
const FALLBACK_IMAGE = '/placeholder.png';

const resolveImageUrl = (imageUrl?: string | null) => {
  if (!imageUrl) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  let normalized = String(imageUrl).replace(/^\/+/, '');
  if (!/^(uploads\/)/i.test(normalized)) {
    normalized = `uploads/${normalized}`;
  }
  return `${API_BASE}/${normalized}`;
};

const truncateText = (text: string, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// Normalize Lottie import shapes (handles cases where bundle wraps JSON under `default`)
const resolveLottieData = (a: any) => {
  if (!a) return null;
  if (a.default && (Array.isArray(a.default.layers) || typeof a.default.v === 'string')) return a.default;
  if (Array.isArray(a.layers) || typeof a.v === 'string') return a;
  return null;
};

const isValidLottie = (a: any) => !!resolveLottieData(a);

interface PieChartProps {
  stats: DepartmentStats;
}

const PieChart: React.FC<PieChartProps> = ({ stats }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = stats.undergraduates + stats.msc + stats.phd + stats.professors;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const percentages = {
      undergraduates: total > 0 ? (stats.undergraduates / total) * 100 : 0,
      msc: total > 0 ? (stats.msc / total) * 100 : 0,
      phd: total > 0 ? (stats.phd / total) * 100 : 0,
      professors: total > 0 ? (stats.professors / total) * 100 : 0
    };

    const colors = {
      undergraduates: '#4e79a7',
      msc: '#f28e2c',
      phd: '#e15759',
      professors: '#76b7b2'
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    let startAngle = 0;
    const drawSlice = (percent: number, color: string) => {
      const angle = (percent / 100) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, startAngle + angle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      startAngle += angle;
    };

    drawSlice(percentages.undergraduates, colors.undergraduates);
    drawSlice(percentages.msc, colors.msc);
    drawSlice(percentages.phd, colors.phd);
    drawSlice(percentages.professors, colors.professors);

    // center hole
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius * 0.5, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = 'white';
    ctx.fill();

    ctx.fillStyle = '#2c3e50';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Total', centerX, centerY - 10);
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.fillText(total.toString(), centerX, centerY + 15);
  }, [stats, total]);

  return (
    <div className={styles['pie-chart-container']}>
      <div className={styles['chart-header']}>
        <h2 className={styles['chart-title']}>Department Composition</h2>
        <p className={styles['chart-subtitle']}>Academic Year 2025/2026</p>
      </div>

      <div className={styles['chart-content']}>
        <div className={styles['chart-canvas']}>
          <canvas ref={canvasRef} width={300} height={300} />
        </div>

        <div className={styles['chart-legend']}>
          <div className={styles['legend-item']}>
            <div className={styles['legend-color']} style={{ backgroundColor: '#4e79a7' }} />
            <div className={styles['legend-info']}>
              <span className={styles['legend-label']}>Undergraduates</span>
              <div className={styles['legend-values']}>
                <span className={styles['legend-value']}>{stats.undergraduates}</span>
                <span className={styles['legend-percentage']}>{total > 0 ? Math.round((stats.undergraduates / total) * 100) : 0}%</span>
              </div>
            </div>
          </div>

          <div className={styles['legend-item']}>
            <div className={styles['legend-color']} style={{ backgroundColor: '#f28e2c' }} />
            <div className={styles['legend-info']}>
              <span className={styles['legend-label']}>MSc Students</span>
              <div className={styles['legend-values']}>
                <span className={styles['legend-value']}>{stats.msc}</span>
                <span className={styles['legend-percentage']}>{total > 0 ? Math.round((stats.msc / total) * 100) : 0}%</span>
              </div>
            </div>
          </div>

          <div className={styles['legend-item']}>
            <div className={styles['legend-color']} style={{ backgroundColor: '#e15759' }} />
            <div className={styles['legend-info']}>
              <span className={styles['legend-label']}>PhD Students</span>
              <div className={styles['legend-values']}>
                <span className={styles['legend-value']}>{stats.phd}</span>
                <span className={styles['legend-percentage']}>{total > 0 ? Math.round((stats.phd / total) * 100) : 0}%</span>
              </div>
            </div>
          </div>

          <div className={styles['legend-item']}>
            <div className={styles['legend-color']} style={{ backgroundColor: '#76b7b2' }} />
            <div className={styles['legend-info']}>
              <span className={styles['legend-label']}>Professors</span>
              <div className={styles['legend-values']}>
                <span className={styles['legend-value']}>{stats.professors}</span>
                <span className={styles['legend-percentage']}>{total > 0 ? Math.round((stats.professors / total) * 100) : 0}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles['chart-insight']}>
        <div className={styles['insight-card']}>
          <h3>Student-to-Professor Ratio</h3>
          <p>{stats.professors > 0 ? Math.round((stats.undergraduates + stats.msc + stats.phd) / stats.professors) : 0}:1</p>
        </div>
        <div className={styles['insight-card']}>
          <h3>Graduate Percentage</h3>
          <p>{stats.undergraduates + stats.msc + stats.phd > 0 ? Math.round(((stats.msc + stats.phd) / (stats.undergraduates + stats.msc + stats.phd)) * 100) : 0}%</p>
        </div>
      </div>
    </div>
  );
};

const HomePage: React.FC = () => {
  const heroSlides: HeroSlide[] = [
    { image: campusImage1, title: 'Cultivating Critical Minds for a Complex World.', buttonText: 'Explore Our Programs' },
    { image: campusImage2, title: 'Where Philosophy Meets Modern Challenges.', buttonText: 'View Faculty Profiles' },
    { image: campusImage3, title: "Shaping Tomorrow's Thought Leaders Today.", buttonText: 'Discover Research' },
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setCurrentSlide(i => (i + 1) % heroSlides.length), 4000);
    return () => clearInterval(iv);
  }, []);

  const [fetchedLeaders, setFetchedLeaders] = useState<Leader[]>([]);
  const [fetchedLoading, setFetchedLoading] = useState(false);
  const [fetchedError, setFetchedError] = useState<string | null>(null);

  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [highlightsLoading, setHighlightsLoading] = useState(false);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);

  const [departmentStats, setDepartmentStats] = useState<DepartmentStats>({
    undergraduates: 0,
    msc: 0,
    phd: 0,
    professors: 0
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchLeaders = async () => {
      try {
        setFetchedLoading(true);
        const apiUrl = process.env.NODE_ENV === 'development' ? `${API_BASE}/api/leaders` : '/api/leaders';
        const res = await fetch(apiUrl);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await res.text();
          throw new Error(`Invalid response: ${text.slice(0, 100)}`);
        }
        if (!res.ok) throw new Error(`Failed to fetch leaders: ${res.status} ${res.statusText}`);
        const data: Leader[] = await res.json();
        setFetchedLeaders(Array.isArray(data) ? data : []);
        setFetchedError(null);
      } catch (err) {
        console.error('Error fetching leaders:', err);
        setFetchedError(err instanceof Error ? err.message : 'An error occurred while fetching leaders');
      } finally {
        setFetchedLoading(false);
      }
    };

    fetchLeaders();
  }, []);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setNewsLoading(true);
        const apiUrl = process.env.NODE_ENV === 'development' ? `${API_BASE}/api/news` : '/api/news';
        const res = await fetch(apiUrl);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await res.text();
          throw new Error(`Invalid news response: ${text.slice(0, 100)}`);
        }
        if (!res.ok) throw new Error(`Failed to fetch news: ${res.status} ${res.statusText}`);
        const data: NewsItem[] = await res.json();
        setNews(Array.isArray(data) ? data : []);
        setNewsError(null);
      } catch (err) {
        console.error('Error fetching news:', err);
        setNews([]);
        setNewsError(err instanceof Error ? err.message : 'Unable to load news');
      } finally {
        setNewsLoading(false);
      }
    };

    fetchNews();
  }, []);

  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        setStatsLoading(true);
        const apiUrl = process.env.NODE_ENV === 'development' ? `${API_BASE}/api/statistics` : '/api/statistics';
        const res = await fetch(apiUrl);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await res.text();
          throw new Error(`Invalid response: ${text.slice(0, 100)}`);
        }
        if (!res.ok) throw new Error(`Failed to fetch statistics: ${res.status} ${res.statusText}`);
        const data: DepartmentStats = await res.json();
        setDepartmentStats(data && typeof data === 'object' ? data : { undergraduates: 0, msc: 0, phd: 0, professors: 0 });
        setStatsError(null);
      } catch (err) {
        console.error('Error fetching statistics:', err);
        setStatsError(err instanceof Error ? err.message : 'An error occurred while fetching statistics');
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStatistics();
  }, []);

  useEffect(() => {
    const fetchHighlights = async () => {
      try {
        setHighlightsLoading(true);
        const candidateUrl = process.env.NODE_ENV === 'development' ? `${API_BASE}/api/publications?limit=4` : '/api/publications?limit=4';
        const res = await fetch(candidateUrl);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await res.text();
          throw new Error(`Invalid publications response: ${text.slice(0, 100)}`);
        }
        if (!res.ok) throw new Error(`Failed to fetch publications: ${res.status} ${res.statusText}`);
        const pubsRaw = await res.json();
        const pubsArray: any[] = Array.isArray(pubsRaw) ? pubsRaw : (pubsRaw && Array.isArray((pubsRaw as any).data) ? (pubsRaw as any).data : []);
        const pubs = pubsArray.slice(0, 4);
        const mapped: Highlight[] = pubs.map((p: any) => ({
          thumb: p.imageUrl ? resolveImageUrl(p.imageUrl) : thumb1,
          title: p.title || 'Untitled',
          author: p.staff_name || p.author || 'Staff',
          desc: p.description || p.journal || '',
          link: p.link ? p.link : `/publications/${p.id}`
        }));
        setHighlights(mapped);
        setHighlightsError(null);
      } catch (err) {
        console.error('Error fetching research highlights:', err);
        setHighlights([]);
        setHighlightsError(err instanceof Error ? err.message : 'Unable to load highlights');
      } finally {
        setHighlightsLoading(false);
      }
    };

    fetchHighlights();
  }, []);

  const getLeadersByType = (type: string) => fetchedLeaders.filter(l => l.type === type);

  const openNewsDetail = (id: number | string) => {
    navigate(`/news/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const STATIC_NEWS: NewsItem[] = [
    { id: 'static-1', title: 'Department Hosts Ethics in AI Conference', date: 'October 15, 2025', excerpt: 'The Philosophy Department successfully hosted its annual conference focusing on the ethical implications of artificial intelligence.', image: newsImg1 },
    { id: 'static-2', title: 'New Philosophy Journal Launched', date: 'October 8, 2025', excerpt: 'Our department has launched a new peer-reviewed journal focusing on African philosophical traditions.', image: newsImg2 },
    { id: 'static-3', title: 'Professor Wins Prestigious Award', date: 'September 28, 2025', excerpt: "Dr. Anya Nkachi has received the International Philosophy Award for her groundbreaking work in metaphysics.", image: newsImg3 },
  ];

  const STATIC_HIGHLIGHTS: Highlight[] = [
    { thumb: thumb1, title: 'Epistemology of Testimony in Digital Age', author: 'Dr. Adaora Obi', desc: 'This project investigates how trust and knowledge acquisition are shaped by digital platforms and social media.', link: '/research/epistemology' },
    { thumb: thumb2, title: 'African Philosophy and Decolonial Thought', author: 'Prof. Jide Okoro', desc: 'Exploring indigenous African philosophical systems and their contributions to global decolonial discourse.', link: '/research/african-philosophy' },
    { thumb: thumb3, title: 'Consciousness and Quantum Mechanics', author: 'Dr. Biodun Adewale', desc: 'A theoretical inquiry into the intersection of quantum physics and the philosophy of mind, examining non-reductive views.', link: '/research/quantum-consciousness' },
    { thumb: thumb4, title: 'The Ethics of Climate Change Migration', author: 'Ms. Chiamaka Eze (PhD Candidate)', desc: 'Examining the moral obligations of states and international bodies towards populations displaced by climate disruptions.', link: '/research/climate-migration' },
  ];

  const highlightsToShow = highlightsLoading ? STATIC_HIGHLIGHTS : (highlights.length ? highlights : STATIC_HIGHLIGHTS);
  const newsToShow = newsLoading ? [] : (news.length ? news : STATIC_NEWS);

  // Lottie animations array
  const careerProspects = [
    { title: 'Diplomatic Service', description: 'To serve as a diplomat, an officer in the external affairs ministry, a strategist in the different areas of foreign services.', animation: diplomaticService },
    { title: 'Military and Paramilitary Forces', description: 'To understand the latent purposes of warfare, diplomacy, the psychology of international relations and internal security including community policing.', animation: military },
    { title: 'Petroleum Sector', description: 'To work in the personnel departments and other strategic positions that require high corporate leadership and administration.', animation: petroleum },
    { title: 'Banks', description: 'To be good managers, trustworthy and morally sound, and as such, can work in the bank, especially in the personnel and management divisions.', animation: banks },
    { title: 'Public Relation Companies and Advertising Agencies', description: 'From available facts, performs excellently in public relations and the advertising business, owing to his training on how to draw distinctions between what is fallacious and what is genuine.', animation: publicRelation },
    { title: 'Public Service', description: 'To provide critical and strategic leadership in executive and legislative branches of the government, including in the bureaucracy.', animation: publicService },
    { title: 'Non-Governmental Organizations', description: 'Our graduates are trained to understand the purposes of NGOs, can work with the NGOs, or may establish an NGO for the pursuit of specialized ideals in the society. NGOs attract subventions, funds and aids from government and foreign bodies to solve societal problems.', animation: nonGovernmental }
  ];

  return (
    <div className={styles['home-page']}>
      {/* Hero Section */}
      <header className={styles.hero}>
        {heroSlides.map((slide, i) => (
          <div
            key={i}
            className={`${styles.slide} ${i === currentSlide ? styles.active : ''}`}
            style={{
              backgroundImage: `url(${slide.image})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            } as React.CSSProperties}
          >
            <div className={styles.overlay} />
            <div className={styles.content}>
              <h3 className={styles['hero__title']}>{slide.title}</h3>
        
            </div>
          </div>
        ))}
      </header>

      <main className={styles.container}>
        <section className={styles['features-section']}>
          <div className={styles['features-container']}>
            {features.map((f, i) => (
              <div key={i} className={styles['feature-card']}>
                <img src={f.icon} alt="" className={styles['feature-icon']} />
                <h3 className={styles['feature-title']}>{f.title}</h3>
                <p className={styles['feature-desc']}>{f.description}</p>
                <button className={styles['feature-btn']}>
                  <img src={arrowIcon} alt="→" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.hodStatementSection}>
          <div className={styles.hodContainer}>
            <div className={styles.hodImageContainer}>
              <img src={VCImage} alt="Head of Department" className={styles.hodImage} />
              <div className={styles.hodInfo}>
                <h3 className={styles.hodName}>Prof. John Ofem Inyang</h3>
                <p className={styles.hodTitle}>Head of Philosophy Department</p>
              </div>
            </div>
            <div className={styles.statementContainer}>
              <div className={styles.quoteMark}>“</div>
              <blockquote className={styles.statementText}>
                Philosophy is not just an academic discipline; it's a way of engaging with the world. 
                In our department, we cultivate thinkers who question assumptions, challenge conventions, 
                and develop nuanced perspectives on life's most profound questions. Our diverse community 
                of scholars explores the rich tapestry of human thought while addressing contemporary global 
                challenges. We pride ourselves on creating an environment where rigorous analysis meets 
                compassionate understanding.
              </blockquote>
              <div className={styles.signature}>
                <span className={styles.signatureLine}></span>
                <span className={styles.signatureName}>Prof. John Ofem Inyang</span>
              </div>
            </div>
          </div>
        </section>

        <section className={styles['research-highlights']}>
          <div className={styles['rh-container']}>
            <h2 className={styles.head}>Research Highlights</h2>
            <div className={styles['rh-grid']}>
              {highlightsLoading && <p>Loading research highlights...</p>}
              {!highlightsLoading && highlightsError && <p className={styles['error-text']}>{highlightsError}</p>}

              {highlightsToShow.map((h, i) => (
                <div key={i} className={styles['rh-card']}>
                  <div className={styles['rh-thumb']}>
                    <img src={h.thumb} alt={h.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = thumb1; }} />
                  </div>
                  <h3 className={styles['rh-title']}>{h.title}</h3>
                  <p className={styles['rh-author']}>{h.author}</p>
                  <p className={styles['rh-desc']}>{h.desc}</p>
                  <a href={h.link} className={styles['rh-learn']}>Learn More</a>
                </div>
              ))}
            </div>

            <div className={styles['view-more-container']}>
             <a href="https://example.com" target="_blank" rel="noopener noreferrer"  className={styles['no-underline']}>
  <button className={styles['view-more-btn']}>
    View More Researches
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="M12 5l7 7-7 7" />
    </svg>
  </button>
</a>
            </div>
          </div>
        </section>

        <section className={styles['department-stats']}>
          {statsLoading && <p>Loading department statistics...</p>}
          {!statsLoading && statsError && <p className={styles['error-text']}>{statsError}</p>}
          {!statsLoading && !statsError && <PieChart stats={departmentStats} />}
        </section>

        <section className={styles['academic-leaders']}>
          <div className={`${styles['leadership-container']} ${styles.container}`}>
            <div className={styles['leadership-header']}>
              <h2 className={styles['leadership-title']}>Departmental Leadership</h2>
              <div className={styles['title-divider']} />
              <p className={styles['leadership-subtitle']}>Meet our distinguished academic leaders guiding the University Of Calabar</p>
            </div>
            <div className={styles['leaders-grid']}>
              {fetchedLoading && <p>Loading departmental leadership...</p>}
              {!fetchedLoading && fetchedError && <p className={styles['error-text']}>{fetchedError}</p>}
              {!fetchedLoading && !fetchedError && getLeadersByType('department').map((leader) => (
                <div className={styles['leader-profile']} key={leader.id}>
                  <div className={styles['leader-img-container']}>
                    <img
                      src={leader.imageUrl ? resolveImageUrl(leader.imageUrl) : VCImage}
                      alt={leader.name}
                      className={styles['leader-photo']}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                    />
                    <span className={styles['leader-department']}>{leader.department}</span>
                  </div>
                  <div className={styles['leader-details']}>
                    <h3 className={styles['leader-name']}>{leader.name}</h3>
                    <p className={styles['leader-position']}>{leader.title}</p>
                    <p className={styles['leader-bio']}>{leader.bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles['career-prospects']}>
          <div className={styles['career-container']}>
            <div className={styles['career-header']}>
              <h2 className={styles['career-title']}>Career Prospects</h2>
              <p className={styles['career-subtitle']}>A well-trained Philosophy graduate should be a versatile and utility person who can use his ideas for self-development and human progress.</p>
            </div>
            <div className={styles['career-grid']}>
              {careerProspects.map((prospect, index) => {
                const anim = resolveLottieData(prospect.animation);
                return (
                  <div key={index} className={styles['career-card']}>
                    <div className={styles['career-animation']}>
                      {anim ? (
                        <Lottie animationData={anim} loop style={{ width: 300, height: 300 }} />
                      ) : (
                        <div style={{ width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src={thumb1} alt="fallback" style={{ maxWidth: '100%', maxHeight: '100%' }} />
                        </div>
                      )}
                    </div>
                    <h3 className={styles['career-card-title']}>{prospect.title}</h3>
                    <p className={styles['career-card-desc']}>{prospect.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className={styles['news-section']}>
          <div className={styles['news-container']}>
            <div className={styles['section-header']}>
              <h2 className={styles['section-title']}>Department News</h2>
              <div className={styles.divider}></div>
              <p className={styles['section-subtitle']}>Stay updated with the latest happenings in our department</p>
            </div>

            <div className={styles['news-grid']}>
              {newsLoading && <p>Loading news...</p>}
              {!newsLoading && newsError && <p className={styles['error-text']}>{newsError}</p>}

              {!newsLoading && newsToShow.map((item) => (
                <div className={styles['news-card']} key={item.id}>
                  <img
                    src={item.image || item.imageUrl ? resolveImageUrl(item.image || item.imageUrl) : newsImg1}
                    alt={item.title}
                    className={styles['news-image']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = newsImg1; }}
                  />
                  <div className={styles['news-content']}>
                    <span className={styles['news-date']}>{item.date || ''}</span>
                    <h4 className={styles['news-title']}>{item.title}</h4>
                    <p className={styles['news-excerpt']}>{truncateText(item.excerpt || '', 100)}</p>
                    <button className={styles['news-link']} onClick={() => openNewsDetail(item.id)}>Read Full Story</button>
                  </div>
                </div>
              ))}
            </div>

          <div
  className={styles['view-all']}
  style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center', // vertical center
          // full viewport height — remove if you don't want vertical centering
  }}
>
  <a href="/news" style={{ textDecoration: 'none' }}>
    <button
      className={styles['view-all-btn']}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
    >
      View All News <i className="fas fa-arrow-right" />
    </button>
  </a>
</div>

          </div>
        </section>
      </main>
    </div>
  );
};

export default HomePage;