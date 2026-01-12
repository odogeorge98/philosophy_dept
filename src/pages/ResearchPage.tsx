// src/pages/ResearchPage.tsx
import React, { useEffect, useState } from 'react';
import styles from '../styles/ResearchPage.module.css';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
const FALLBACK_IMAGE = '/placeholder.png';

interface Publication {
  id: number;
  title: string;
  date?: string | null;
  type?: string | null;
  badge?: string | null;
  excerpt?: string | null;
  author?: string | null;
  imageUrl?: string | null;
  link?: string | null;      // <-- use exactly what DB sends
  staff_id?: number | string | undefined;
  staff_name?: string | null;
  createdAt?: string | null;
}

/* Minimal other types (kept for full page rendering) */
interface Grant { id:number; title:string; organization:string; period:string; status:'active'|'completed'; amount:string; description:string; }
interface Innovation { id:number; title:string; author:string; date:string; excerpt:string; icon:string; }
interface Partner { id:number; name:string; logoUrl:string; description:string; stats:{label:string;value:string}[]; link:string; }
interface ResearchFocus { id:number; title:string; description:string; icon:string; }
interface ResearchGroup { id:number; name:string; description:string; leader:string; members:number; link:string; icon:string; }

/* small dummy data for other page sections (unchanged) */
const dummyGrants: Grant[] = [
  { id: 1, title: 'AI & Society Fellowship', organization: 'Global Thinkers Fund', period: '2025–2026', status: 'active', amount: '$50,000', description: 'Supports research on AI integration in African societies.' },
  { id: 2, title: 'Philosophy Research Grant', organization: 'Humanities Trust', period: '2024–2025', status: 'completed', amount: '$30,000', description: 'Funded studies in classical ethics and contemporary applications.' },
  { id: 3, title: 'Decolonizing Knowledge Systems', organization: 'African Research Council', period: '2025–2027', status: 'active', amount: '$75,000', description: 'Examining colonial impacts on African philosophical traditions.' },
];

const dummyInnovations: Innovation[] = [
  { id: 1, title: 'Quantum Mind Hypothesis', author: 'Dr. Alice Brown', date: '2025-04-10', excerpt: 'Proposes a quantum basis for consciousness with African metaphysical perspectives.', icon: '🧠' },
  { id: 2, title: 'Blockchain for Knowledge Sharing', author: 'Prof. Bob Green', date: '2025-03-22', excerpt: 'Using distributed ledgers to preserve and share indigenous philosophical resources.', icon: '🔗' },
];

const dummyPartners: Partner[] = [
  { id: 1, name: 'African Philosophy Institute', logoUrl: 'https://source.unsplash.com/random/120x120?institution', description: 'A leading center for African philosophical research.', stats: [{ label: 'Projects', value: '28+' }, { label: 'Publications', value: '150+' }], link: '#' },
  { id: 2, name: 'Tech Ethics Lab', logoUrl: 'https://source.unsplash.com/random/120x120?lab', description: 'Focuses on ethical implications of new technologies in Africa.', stats: [{ label: 'Studies', value: '15' }, { label: 'Grants', value: '8' }], link: '#' },
];

const researchFocuses: ResearchFocus[] = [
  { id: 1, title: "African Philosophy", description: "Exploring traditional and contemporary African thought systems and their relevance in the modern world.", icon: "🌍" },
  { id: 2, title: "Ethics & Society", description: "Examining moral frameworks for social justice, governance, and community development in African contexts.", icon: "⚖️" },
  { id: 3, title: "Philosophy of Science", description: "Investigating epistemological foundations of scientific knowledge with African perspectives.", icon: "🔬" },
  { id: 4, title: "Metaphysics & Consciousness", description: "Studying fundamental questions of reality, existence, and human consciousness.", icon: "🌀" },
];

const researchGroups: ResearchGroup[] = [
  { id: 1, name: "African Thought Research Group", description: "Dedicated to preserving and advancing indigenous African philosophical traditions.", leader: "Prof. Ngozi Chukwu", members: 15, link: "#", icon: "📜" },
  { id: 2, name: "Ethics and Technology Forum", description: "Examining ethical implications of emerging technologies in African societies.", leader: "Dr. Femi Adebayo", members: 12, link: "#", icon: "🤖" },
  { id: 3, name: "Philosophy of Education Unit", description: "Developing philosophical foundations for educational reforms in Nigeria.", leader: "Prof. Ibrahim Musa", members: 10, link: "#", icon: "🎓" },
];

const truncate = (text?: string | null, max = 180) => {
  if (!text) return '';
  const plain = String(text).replace(/<[^>]*>/g, '');
  return plain.length <= max ? plain : plain.slice(0, max).trim() + '...';
};

const ResearchPage: React.FC = () => {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [pubLoading, setPubLoading] = useState(false);
  const [pubError, setPubError] = useState<string | null>(null);

  const [filter, setFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // 3x3 grid => 9 per page
  const perPage = 9;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setPubLoading(true);
        setPubError(null);
        const res = await fetch(`${API_BASE}/api/publications`);
        if (!res.ok) throw new Error(`Server error ${res.status}`);
        const data: any[] = await res.json();

        // Map server response safely (avoid ?? mixing with ||)
        const mapped: Publication[] = (data || []).map((p: any) => ({
          id: Number(p.id),
          title: p.title || 'Untitled',
          date: p.year || p.date || p.createdAt || null,
          type: p.journal || null,
          badge: p.badge || null,
          excerpt: truncate(p.description || p.excerpt || '', 200),
          author: p.staff_name || p.staff || p.author || null,
          imageUrl: p.imageUrl ? String(p.imageUrl) : null,
          link: p.link || p.url || null, // TAKE exactly what's stored in DB (no host rewriting)
          staff_id: p.staff_id || undefined,
          staff_name: p.staff_name || p.staff || null,
          createdAt: p.createdAt || null,
        }));

        if (!mounted) return;
        setPublications(mapped);
        setCurrentPage(1);
      } catch (err) {
        console.error('Load publications failed', err);
        if (!mounted) return;
        setPubError(err instanceof Error ? err.message : 'Failed to load publications');
        setPublications([]);
      } finally {
        if (mounted) setPubLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, []);

  // Filtering/searching
  const filtered = publications.filter(pub => {
    const filterMatch = filter === 'All' || (pub.type === filter);
    const q = searchTerm.trim().toLowerCase();
    const queryMatch = !q || (pub.title && pub.title.toLowerCase().includes(q)) || (pub.excerpt && pub.excerpt.toLowerCase().includes(q)) || (pub.author && pub.author.toLowerCase().includes(q));
    return filterMatch && queryMatch;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const startIndex = (currentPage - 1) * perPage;
  const currentPubs = filtered.slice(startIndex, startIndex + perPage);

  // Ensure current page remains valid if filtered list shrinks
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  // IMPORTANT: open exactly the string returned by DB (no API_BASE or host added)
  const handleView = (link?: string | null) => {
    if (!link) {
      alert('No link available for this publication.');
      return;
    }
    // If the link is provided, open it as-is.
    // If it's a path like "/uploads/abc.pdf", it will open relative to current origin.
    // If it's a full URL (https://...), it will open that host.
    try {
      window.open(link, '_blank', 'noopener,noreferrer');
    } catch {
      // fallback: attempt to navigate
      window.location.href = link;
    }
  };

  return (
    <div className={styles['research-page-container']}>
      <main className={styles['research-main-content']}>
        {/* Header */}
        <header className={styles['research-header']}>
          <div className={styles['research-header-overlay']}>
            <h1>Philosophy Research at University of Calabar</h1>
            <p>Advancing knowledge through critical inquiry and African philosophical perspectives</p>
          </div>
        </header>

        {/* other sections unchanged (focuses / groups) */}
        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <div>
              <h2 className={styles['section-title']}>Research Focus Areas</h2>
              <p className={styles['section-subtitle']}>Core philosophical domains we specialize in</p>
            </div>
          </div>
          <div className={styles['focus-grid']}>
            {researchFocuses.map(f => (
              <div key={f.id} className={styles['focus-card']}>
                <div className={styles['focus-icon']}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <div>
              <h2 className={styles['section-title']}>Research Groups</h2>
              <p className={styles['section-subtitle']}>Collaborative teams advancing philosophical inquiry</p>
            </div>
          </div>
          <div className={styles['groups-grid']}>
            {researchGroups.map(g => (
              <div key={g.id} className={styles['group-card']}>
                <div className={styles['group-header']}>
                  <div className={styles['group-icon']}>{g.icon}</div>
                  <div>
                    <h3>{g.name}</h3>
                    <div className={styles['group-meta']}>
                      <span>Led by: {g.leader}</span>
                      <span>{g.members} members</span>
                    </div>
                  </div>
                </div>
                <p>{g.description}</p>
                <a href={g.link} className={styles['group-link']}>View Group</a>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- PUBLICATIONS (UPDATED) ---------- */}
        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <div>
              <h2 className={styles['section-title']}>Recent Publications</h2>
              <p className={styles['section-subtitle']}>Selected publications from our faculty and researchers</p>
            </div>

            <div className={styles['section-filter']}>
              <select value={filter} onChange={e => { setFilter(e.target.value); setCurrentPage(1); }}>
                <option value="All">All</option>
                <option value="Journal Article">Journal Article</option>
                <option value="Conference Paper">Conference Paper</option>
                <option value="Book Chapter">Book Chapter</option>
              </select>

              <div className={styles['search-box']}>
                <input
                  type="text"
                  placeholder="Search titles…"
                  value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                />
                <button aria-label="search">🔍</button>
              </div>
            </div>
          </div>

          {pubLoading && (
            <div className={styles['publications-grid']}>
              {Array.from({ length: perPage }).map((_, i) => <div key={i} className={styles['skeleton']} />)}
            </div>
          )}

          {pubError && <div className={styles['errorBox']}>Error fetching publications: {pubError}</div>}

          {!pubLoading && !pubError && (
            <>
              <div className={styles['publications-grid']}>
                {currentPubs.length === 0 && <p>No publications found.</p>}
                {currentPubs.map(pub => (
                  <article key={pub.id} className={styles['publication-card']}>
                    <div className={styles['pub-image-container']}>
                      <img src={pub.imageUrl || FALLBACK_IMAGE} alt={pub.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} />
                      {pub.type && <span className={styles['pub-type']}>{pub.type}</span>}
                    </div>

                    <div className={styles['pub-content']}>
                      <div className={styles['pub-meta']}>
                        <span className={styles['pub-date']}>{pub.date ? String(pub.date).slice(0,10) : ''}</span>
                        {pub.badge && <span className={styles['pub-badge']}>{pub.badge}</span>}
                      </div>

                      <h3>{pub.title}</h3>
                      <p>{pub.excerpt}</p>

                      <div className={styles['pub-author']}><strong>Author:</strong> {pub.author || 'Department'}</div>

                      <div className={styles['pub-actions']}>
                        <button className={styles['view-btn']} onClick={() => handleView(pub.link)}>{pub.link ? 'View' : 'View'}</button>
                        <a className={styles['details-link']} href={`/publications/${pub.id}`}>Details</a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination with numeric page buttons */}
              {totalPages > 1 && (
                <div className={styles['pagination-container']}>
                  <div className={styles['pagination-info']}>
                    Showing {Math.min(perPage, total - startIndex)} of {total} publications
                  </div>

                  <div className={styles['pagination-controls']}>
                    <button
                      className={`${styles['pagination-button']}`}
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      aria-label="Previous"
                    >
                      ‹ Prev
                    </button>

                    <span className={styles['page-label']}>Page</span>

                    {Array.from({ length: totalPages }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          className={`${styles['pagination-button']} ${page === currentPage ? styles['active'] : ''}`}
                          onClick={() => setCurrentPage(page)}
                          aria-current={page === currentPage ? 'page' : undefined}
                        >
                          {page}
                        </button>
                      );
                    })}

                    <button
                      className={`${styles['pagination-button']}`}
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      aria-label="Next"
                    >
                      Next ›
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Grants / Innovations / Partnerships (unchanged layout) */}
        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <h2 className={styles['section-title']}>Grants & Fellowships</h2>
            <p className={styles['section-subtitle']}>Current and completed research funding</p>
          </div>
          <div className={styles['grants-list-container']}>
            {dummyGrants.map(grant => (
              <div key={grant.id} className={styles['grant-item']}>
                <span className={`${styles['grant-status']} ${styles[grant.status]}`}>{grant.status === 'active' ? 'Active' : 'Completed'}</span>
                <div className={styles['grant-details']}>
                  <h3>{grant.title}</h3>
                  <div className={styles['grant-meta']}>
                    <span className={styles['grant-org']}>{grant.organization}</span>
                    <span className={styles['grant-period']}>{grant.period}</span>
                  </div>
                  <p className={styles['grant-desc']}>{grant.description}</p>
                </div>
                <div className={styles['grant-amount']}>{grant.amount}</div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <h2 className={styles['section-title']}>Innovations & Theories</h2>
            <p className={styles['section-subtitle']}>Novel philosophical frameworks and concepts</p>
          </div>
          <div className={styles['innovations-grid-container']}>
            {dummyInnovations.map(item => (
              <div key={item.id} className={styles['innovation-card']}>
                <div className={styles['innovation-icon']}><div className={styles['icon-circle']}>{item.icon}</div></div>
                <div className={styles['innovation-content']}>
                  <h3>{item.title}</h3>
                  <p>{item.excerpt}</p>
                  <div className={styles['innovation-meta']}>
                    <span className={styles['innovation-author']}>{item.author}</span>
                    <span>{item.date}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles['research-section']}>
          <div className={styles['section-header']}>
            <h2 className={styles['section-title']}>Collaborations & Partnerships</h2>
            <p className={styles['section-subtitle']}>Institutions we work with globally</p>
          </div>
          <div className={styles['partnerships-grid']}>
            {dummyPartners.map(partner => (
              <div key={partner.id} className={styles['partner-card']}>
                <div className={styles['partner-logo-container']}>
                  <img src={partner.logoUrl} alt={partner.name} className={styles['partner-logo']} />
                </div>
                <div className={styles['partner-info']}>
                  <h3>{partner.name}</h3>
                  <p className={styles['partner-desc']}>{partner.description}</p>
                  <div className={styles['partner-stats']}>
                    {partner.stats.map((s, i) => (
                      <div key={i} className={styles['stat-item']}>
                        <span className={styles['stat-value']}>{s.value}</span>
                        <span className={styles['stat-label']}>{s.label}</span>
                      </div>
                    ))}
                  </div>
                  <a href={partner.link} className={styles['partner-link']}>Visit Website</a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default ResearchPage;
