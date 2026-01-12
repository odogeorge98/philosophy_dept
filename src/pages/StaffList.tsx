// src/components/About.tsx
import React, { useEffect, useState } from 'react';
import aboutStyles from '../styles/About.module.css';
import homeStyles from '../styles/HomePage.module.css';
import VCImage from '../resources/OIP.jpg';
import heroImage from '../resources/hero.png';

const RAW_API_BASE = process.env.REACT_APP_API_BASE;
const API_BASE = RAW_API_BASE ? String(RAW_API_BASE).replace(/\/+$/, '') : '';

interface StaffMember {
  id: number;
  name: string;
  title?: string | null;
  bio?: string | null;
  research_group?: string | null;
  department?: string | null;
  imageUrl?: string | null;
  email?: string | null;
  office?: string | null;
  phone?: string | null;
  website?: string | null; // optional if your DB includes website
}

/**
 * Return an absolute URL for an image or fallback to VCImage.
 * - If the DB provides an absolute URL, return it.
 * - If a relative path is provided (e.g. "/uploads/xyz.jpg" or "uploads/xyz.jpg"),
 *   prefix with API_BASE if available, otherwise keep relative.
 */
const resolveImageUrl = (img?: string | null) => {
  if (!img) return VCImage;
  const s = String(img);
  if (/^https?:\/\//i.test(s)) return s;
  if (API_BASE) return `${API_BASE}/${s.replace(/^\/+/, '')}`;
  return s.startsWith('/') ? s : `/${s.replace(/^\/+/, '')}`;
};

/**
 * Build href for website field:
 * - If the DB stored a full absolute URL use it unchanged as the href.
 * - If stored a relative path and API_BASE is available, prefix it so the link works.
 * - For display we strip the backend host if it matches API_BASE or request host,
 *   keeping only the path (so the visible text doesn't show "http://localhost:5000").
 */
const buildSiteHref = (raw?: string | null) => {
  if (!raw) return null;
  const s = String(raw);
  if (/^https?:\/\//i.test(s)) return s;
  if (API_BASE) return `${API_BASE}/${s.replace(/^\/+/, '')}`;
  return s.startsWith('/') ? s : `/${s.replace(/^\/+/, '')}`;
};

const displaySiteText = (raw?: string | null) => {
  if (!raw) return '';
  const s = String(raw);
  if (API_BASE && s.startsWith(API_BASE)) {
    return s.replace(API_BASE, '') || '/';
  }
  try {
    const u = new URL(s);
    // show only pathname + query so user doesn't see backend host
    return `${u.pathname}${u.search || ''}` || '/';
  } catch {
    // not absolute URL or invalid — keep raw but strip any leading protocol/host if present
    return s.replace(/^https?:\/\/[^/]+/i, '') || s;
  }
};

const StaffList: React.FC = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStaff = async () => {
      setLoading(true);
      setError(null);

      // Try these in order:
      const candidates = [
        ...(API_BASE ? [`${API_BASE}/api/staff`] : []),
        '/api/staff', // works with CRA proxy
        'http://localhost:5000/api/staff', // explicit local fallback
      ].filter(Boolean) as string[];

      let lastError: any = null;

      for (const url of candidates) {
        try {
          const res = await fetch(url, { credentials: 'same-origin' });

          const ct = (res.headers.get('content-type') || '').toLowerCase();

          // if we got HTML (index.html) or some other non-json, throw descriptive error
          if (!ct.includes('application/json')) {
            let preview = '';
            try {
              preview = (await res.text()).slice(0, 400).replace(/\n/g, ' ');
            } catch {}
            throw new Error(
              `Non-JSON response from ${url} (content-type: ${ct || 'unknown'}). Preview: ${preview ||
                '[empty]'}`
            );
          }

          if (!res.ok) {
            // try to parse structured error
            const body = await res.json().catch(() => null);
            throw new Error(body?.error || `HTTP ${res.status} from ${url}`);
          }

          const data = await res.json();

          if (!Array.isArray(data)) {
            throw new Error(`Unexpected API shape from ${url} — expected an array`);
          }

          const formatted = data.map((s: any) => ({
            id: Number(s.id),
            name: s.name || 'Unnamed',
            title: s.title || s.subtitle || '',
            bio: s.bio || '',
            research_group: s.research_group || null,
            department: s.research_group || s.department || 'Philosophy Department',
            imageUrl: s.imageUrl || s.image || null,
            email: s.email || null,
            office: s.office || null,
            phone: s.phone || null,
            website: s.website || s.websiteUrl || s.link || null,
          })) as StaffMember[];

          if (!mounted) return;
          setStaff(formatted);
          setError(null);
          setLoading(false);
          return;
        } catch (err) {
          lastError = err;
          // try next candidate
        }
      }

      if (!mounted) return;
      setStaff([]);
      setError(lastError instanceof Error ? lastError.message : String(lastError));
      setLoading(false);
    };

    fetchStaff();

    return () => {
      mounted = false;
    };
  }, []);

  const handleContactClick = (member: StaffMember) => {
    if (member.email) {
      window.location.href = `mailto:${member.email}`;
      return;
    }
    const details = [
      member.title ? `Title: ${member.title}` : null,
      member.department ? `Department: ${member.department}` : null,
      member.office ? `Office: ${member.office}` : null,
      member.phone ? `Phone: ${member.phone}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    alert(details || 'Contact information is not available.');
  };

  return (
    <div className={`${aboutStyles['about-page']} ${homeStyles['home-page']}`}><br/><br/>
      <section
        className={aboutStyles['about-hero']}
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className={aboutStyles['hero-overlay']}>
          <div className={aboutStyles['hero-content']}>
            <h1>Meet the erudite scholars of the Philosophy Department</h1>
            <p className={aboutStyles['hero-sub']}>
              Profiles, research interests and contact details for faculty and lecturers
            </p>
          </div>
        </div>
      </section>

      <section className={aboutStyles['academic-leaders']}>
        <div className={`${aboutStyles['leadership-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['leadership-header']}>
            <h2 className={aboutStyles['leadership-title']}>Academic Staff List</h2>
            <div className={aboutStyles['title-divider']} />
          </div>

          {loading && (
            <div className={aboutStyles['leaders-grid']}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={`${aboutStyles['leader-profile']} ${aboutStyles.skeletonCard}`}>
                  <div className={aboutStyles['leader-img-container']}>
                    <div className={aboutStyles['skeleton-image']} />
                    <span className={aboutStyles['leader-department']}>Loading…</span>
                  </div>
                  <div className={aboutStyles['leader-details']}>
                    <div className={aboutStyles['skeleton-line']} style={{ width: '55%' }} />
                    <div className={aboutStyles['skeleton-line']} style={{ width: '40%', marginTop: 8 }} />
                    <div className={aboutStyles['skeleton-paragraph']} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className={aboutStyles['error-container']}>
              <p><strong>Unable to load staff:</strong> {error}</p>
              <p style={{ color: '#666', marginTop: 8 }}>
                Common fixes:
                <ul style={{ marginTop: 6 }}>
                  <li>Ensure your backend (server.js) is running (default port 5000).</li>
                  <li>
                    Set <code>REACT_APP_API_BASE</code> in your frontend <code>.env</code> to your backend base URL
                    (for example <code>http://localhost:5000</code>) and restart the dev server.
                  </li>
                  <li>Or add a proxy to <code>package.json</code>: <code>"proxy": "http://localhost:5000"</code>.</li>
                </ul>
              </p>
            </div>
          )}

          {!loading && !error && (
            <div className={aboutStyles['leaders-grid']}>
              {staff.map((member) => (
                <div className={aboutStyles['leader-profile']} key={member.id}>
                  <div className={aboutStyles['leader-img-container']}>
                    <img
                      src={resolveImageUrl(member.imageUrl)}
                      alt={member.name || 'Staff photo'}
                      className={aboutStyles['leader-photo']}
                      loading="lazy"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                    />
                    <span className={aboutStyles['leader-department']}>
                      {member.department || 'Philosophy'}
                    </span>
                  </div>

                  <div className={aboutStyles['leader-details']}>
                    <h3 className={aboutStyles['leader-name']}>{member.name}</h3>
                    <p className={aboutStyles['leader-position']}>{member.title}</p>
                    <p className={aboutStyles['leader-bio']}>{member.bio}</p>

                    <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center' }}>
                      <button
                        className={aboutStyles['contact-button']}
                        onClick={() => handleContactClick(member)}
                        aria-label={`Contact ${member.name}`}
                      >
                        Contact
                      </button>

                      {/* {member.email && (
                        <a
                          className={aboutStyles['email-button']}
                          href={`mailto:${member.email}`}
                          aria-label={`Email ${member.name}`}
                          title={`Email ${member.name}`}
                        >
                          Email
                        </a>
                      )} */}

                      {member.website && (
                        <a
                          className={aboutStyles['profile-link']}
                          href={buildSiteHref(member.website) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={member.website}
                        >
                          {displaySiteText(member.website)}
                        </a>
                      )}

                     <a href={`/staff/${member.id}`} className={`${aboutStyles['profile-link']} ${aboutStyles['viewProfileBtn']}`}>View Profile →</a>

                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default StaffList;
