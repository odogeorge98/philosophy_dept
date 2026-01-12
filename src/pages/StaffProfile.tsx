// src/components/StaffProfile.tsx
import React, { useEffect, useState } from "react";
import styles from "../styles/StaffProfile.module.css";
import VCImage from "../resources/OIP.jpg";

type Publication = {
  id: number;
  staff_id?: number | null;
  title: string;
  description?: string | null;
  journal?: string | null;
  year?: number | null;
  link?: string | null;
  imageUrl?: string | null;
};

type Student = {
  id: number;
  staff_id?: number | null;
  name: string;
  program?: string | null;
  status?: string;
  degree_type?: string;
  email?: string | null;
  started_year?: number | null;
  graduated_year?: number | null;
  thesis_title?: string | null;
};

type Staff = {
  id: number;
  name: string;
  title?: string;
  subtitle?: string;
  bio?: string;
  phone?: string;
  office?: string;
  office_hours?: string;
  research_group?: string;
  tagline?: string;
  imageUrl?: string | null;
  publications_count?: number;
  h_index?: number;
  citations?: number;
  research_interests?: string[] | string;
  publications?: Publication[];
  featuredPublications?: Publication[];
  students?: Student[];
};

const RAW_API_BASE = process.env.REACT_APP_API_BASE;
const API_BASE = RAW_API_BASE ? String(RAW_API_BASE).replace(/\/+$/, '') : '';

const FALLBACK_IMAGE = VCImage;

const resolveImageUrl = (image?: string | null) => {
  if (!image) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(String(image))) return String(image);
  const normalized = String(image).replace(/^\/+/, "");
  if (API_BASE) return `${API_BASE}/${normalized}`;
  return `/${normalized}`;
};

const safeParseInterests = (v: any): string[] => {
  if (v === null || typeof v === "undefined") return [];
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

const getStaffIdFromUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("id");
    if (q) return q;
  } catch {}
  // fallback: try path /staff/:id
  try {
    const path = window.location.pathname || "";
    const parts = path.split("/").filter(Boolean);
    const idx = parts.findIndex((p) => p.toLowerCase() === "staff");
    if (idx >= 0 && parts.length > idx + 1) return parts[idx + 1];
  } catch {}
  return "1";
};

const tryFetchJson = async (url: string) => {
  try {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("application/json")) return null;
    return await res.json();
  } catch {
    return null;
  }
};

const StaffProfile: React.FC = () => {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = getStaffIdFromUrl();

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        // try API_BASE and fallbacks
        const bases = API_BASE ? [API_BASE, ''] : ['', 'http://localhost:5000'];
        let rawStaff: any | null = null;

        for (const base of bases) {
          const url = base ? `${base}/api/staff/${id}` : `/api/staff/${id}`;
          try {
            const res = await fetch(url, { credentials: "same-origin" });
            const ct = (res.headers.get("content-type") || "").toLowerCase();
            if (!ct.includes("application/json")) {
              const preview = await res.text().catch(() => "");
              throw new Error(`Non-JSON response from ${url}. Preview: ${preview.slice(0,200)}`);
            }
            if (!res.ok) {
              const body = await res.json().catch(() => null);
              throw new Error(body?.error || `HTTP ${res.status} from ${url}`);
            }
            rawStaff = await res.json();
            break;
          } catch (e) {
            // try next base
          }
        }

        if (!rawStaff) throw new Error("Failed to fetch staff details from API");

        const interests = safeParseInterests(rawStaff.research_interests);
        const staffImage = rawStaff.imageUrl ? resolveImageUrl(rawStaff.imageUrl) : null;

        // publications
        let publications: Publication[] = [];
        if (Array.isArray(rawStaff.publications) && rawStaff.publications.length > 0) {
          publications = rawStaff.publications.map((p: any) => ({ ...p, imageUrl: p.imageUrl ? resolveImageUrl(p.imageUrl) : null }));
        } else {
          // fallback attempt endpoints
          const pubs = await tryFetchJson(API_BASE ? `${API_BASE}/api/staff/${rawStaff.id}/publications` : `/api/staff/${rawStaff.id}/publications`);
          if (Array.isArray(pubs)) {
            publications = pubs.map((p: any) => ({ ...p, imageUrl: p.imageUrl ? resolveImageUrl(p.imageUrl) : null }));
          } else {
            const allPubs = await tryFetchJson(API_BASE ? `${API_BASE}/api/publications` : `/api/publications`);
            if (Array.isArray(allPubs)) {
              publications = allPubs
                .filter((pp: any) => String(pp.staff_id) === String(rawStaff.id))
                .map((p: any) => ({ ...p, imageUrl: p.imageUrl ? resolveImageUrl(p.imageUrl) : null }));
            }
          }
        }

        // featured
        const featuredPublications = Array.isArray(rawStaff.featuredPublications) && rawStaff.featuredPublications.length > 0
          ? rawStaff.featuredPublications.map((p: any) => ({ ...p, imageUrl: p.imageUrl ? resolveImageUrl(p.imageUrl) : null }))
          : publications.slice(0, 6);

        // students
        let students: Student[] = Array.isArray(rawStaff.students) ? rawStaff.students : [];
        if (students.length === 0) {
          const s = await tryFetchJson(API_BASE ? `${API_BASE}/api/staff/${rawStaff.id}/students` : `/api/staff/${rawStaff.id}/students`);
          if (Array.isArray(s)) students = s;
        }

        const publications_count = Number(rawStaff.publications_count ?? publications.length ?? 0);

        const normalized: Staff = {
          id: rawStaff.id,
          name: rawStaff.name,
          title: rawStaff.title,
          subtitle: rawStaff.subtitle ?? "",
          bio: rawStaff.bio ?? "",
          phone: rawStaff.phone ?? "",
          office: rawStaff.office ?? "",
          office_hours: rawStaff.office_hours ?? "",
          research_group: rawStaff.research_group ?? "",
          tagline: rawStaff.tagline ?? "",
          imageUrl: staffImage ?? null,
          publications_count,
          h_index: Number(rawStaff.h_index ?? 0),
          citations: Number(rawStaff.citations ?? 0),
          research_interests: interests,
          publications,
          featuredPublications,
          students,
        };

        setStaff(normalized);
      } catch (err: any) {
        console.error("StaffProfile fetch error:", err);
        setError(err?.message || "Failed to load profile");
        setStaff(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const id = hash.replace("#", "");
      const el = document.getElementById(id);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 120);
    }
  }, []);

  if (loading) return <div className={styles["staff-profile"]}><p>Loading profile…</p></div>;
  if (error) return <div className={styles["staff-profile"]}><p>Error: {error}</p></div>;
  if (!staff) return <div className={styles["staff-profile"]}><p>No staff data found.</p></div>;

  const { name, title, subtitle, bio, phone, office, office_hours, research_group, tagline, imageUrl, publications_count, h_index, citations, publications = [], featuredPublications = [], students = [] } = staff;

  const displayImage = imageUrl || FALLBACK_IMAGE;

  const handleContactClick = () => {
    const details = [
      title ? `Title: ${title}` : null,
      research_group ? `Research group: ${research_group}` : null,
      office ? `Office: ${office}` : null,
      phone ? `Phone: ${phone}` : null,
      office_hours ? `Office hours: ${office_hours}` : null,
    ].filter(Boolean).join('\n');

    alert(details || 'Contact information is not available.');
  };

  return (
    <div className={styles["staff-profile"]}>
      <br /><br /><br />
      <header className={styles["profile-header"]}>
        <div className={styles["header-content"]}>
          <div className={styles["profile-overview"]}>
            <div className={styles["profile-image-container"]}>
              <img src={displayImage} alt={name || "Staff"} className={styles["profile-image"]}
                   onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} />
              <div className={styles["profile-badge"]}>{title || "Professor"}</div>
            </div>

            <div className={styles["profile-info"]}>
              <h1>{name}</h1>
              <h2>{title}</h2>
              <h3>{subtitle}</h3>

              <div className={styles["profile-stats"]}>
                <div className={styles["stat-item"]}>
                  <div className={styles["stat-value"]}>{publications_count ?? publications.length}</div>
                  <div className={styles["stat-label"]}>Publications</div>
                </div>
                <div className={styles["stat-item"]}>
                  <div className={styles["stat-value"]}>{h_index ?? 0}</div>
                  <div className={styles["stat-label"]}>H-index</div>
                </div>
                <div className={styles["stat-item"]}>
                  <div className={styles["stat-value"]}>{citations ?? 0}</div>
                  <div className={styles["stat-label"]}>Citations</div>
                </div>
              </div>

              <div className={styles["contact-info"]}>
                {/* Email removed per request */}
                <div className={styles["contact-item"]}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
                    <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
                  </svg>
                  <span>{/* email intentionally removed */ "—"}</span>
                </div>
                <button className={styles["contact-btn"]} onClick={handleContactClick}>
                  Contact {name?.split(" ")[0] || "Dr."}
                </button>
              </div>
            </div>
          </div>

          <div className={styles["profile-tagline"]}>
            <p>{tagline || "Bridging ancient wisdom with contemporary thought."}</p>
          </div>
        </div>
      </header>

      <main className={styles["profile-container"]}>
        <div className={styles["profile-content"]}>
          <div className={styles["profile-column"]}>
            <section id="about" className={styles["about-section"]}>
              <h2 className={styles["section-title"]}>About</h2>
              <div className={styles["section-content"]}>
                <p>{bio || "No biography available."}</p>
                <div className={styles["about-details"]}>
                  <div className={styles["detail-item"]}><span>Research Group:</span><span>{research_group || "—"}</span></div>
                  <div className={styles["detail-item"]}><span>Office:</span><span>{office || "—"}</span></div>
                  <div className={styles["detail-item"]}><span>Office Hours:</span><span>{office_hours || "—"}</span></div>
                </div>
              </div>
            </section>

            <section id="research-interests" className={styles["research-section"]}>
              <h2 className={styles["section-title"]}>Research Interests</h2>
              <div className={styles["interests-grid"]}>
                {(Array.isArray(staff.research_interests) && staff.research_interests.length > 0)
                  ? (staff.research_interests as string[]).map((r, idx) => (
                    <div key={idx} className={styles["interest-card"]}><div className={styles["interest-icon"]}>•</div><h3>{r}</h3></div>
                  ))
                  : <>
                      <div className={styles["interest-card"]}><div className={styles["interest-icon"]}>🌍</div><h3>African Ethics</h3></div>
                      <div className={styles["interest-card"]}><div className={styles["interest-icon"]}>📜</div><h3>Postcolonial Philosophy</h3></div>
                    </>
                }
              </div>
            </section>

            <section id="supervised-students" className={styles["students-section"]}>
              <h2 className={styles["section-title"]}>Supervised Students</h2>
              <div className={styles["students-grid"]}>
                {students.length === 0 && <p>No students listed.</p>}

                {students.filter(s => s.degree_type === 'PhD').map(s => (
                  <div key={s.id} className={styles["student-card"]}>
                    <div className={styles["student-avatar"]}>{(s.name || 'U').slice(0,1)}</div>
                    <div className={styles["student-info"]}>
                      <h3>{s.name}</h3>
                      <p>{s.program}</p>
                      <span className={`${styles["status"]} ${s.status === 'completed' ? styles["completed"] : styles["candidate"]}`}>{s.status}</span>
                    </div>
                  </div>
                ))}

                {students.filter(s => s.degree_type === 'MSc').map(s => (
                  <div key={s.id} className={styles["student-card"]}>
                    <div className={styles["student-avatar"]}>{(s.name || 'U').slice(0,1)}</div>
                    <div className={styles["student-info"]}>
                      <h3>{s.name}</h3>
                      <p>{s.program}</p>
                      <span className={`${styles["status"]} ${s.status === 'completed' ? styles["completed"] : styles["candidate"]}`}>{s.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className={styles["profile-column"]}>
            <section id="featured-publications" className={styles["publications-section"]}>
              <div className={styles["section-header"]}><h2 className={styles["section-title"]}>Featured Publications</h2></div>

              <div className={styles["publications-grid"]}>
                { (featuredPublications.length || publications.length) === 0 ? <p>No publications listed.</p> :
                  (featuredPublications.length > 0 ? featuredPublications : publications.slice(0,6)).map(pub => (
                    <div key={pub.id} className={styles["publication-card"]}>
                      <div className={styles["pub-image"]} style={{ backgroundImage: `url(${pub.imageUrl || 'https://images.unsplash.com/photo-1495640388908-05fa85288e61?ixlib=rb-4.0.3'})` }} />
                      <div className={styles["pub-content"]}>
                        <div className={styles["pub-type"]}>{pub.journal || 'Publication'}</div>
                        <h3>{pub.title}</h3>
                        <p>{pub.description}</p>
                        <div className={styles["pub-meta"]}><span>{pub.journal}</span><span>{pub.year}</span></div>

                        {/* IMPORTANT: use the link entered during publication creation directly */}
                        <a href={pub.link || '#'} className={styles["read-more"]} target={pub.link ? "_blank" : undefined} rel={pub.link ? "noopener noreferrer" : undefined}>
                          Read Full Article →
                        </a>
                      </div>
                    </div>
                  ))
                }
              </div>

              <div className={styles["publications-all-button-container"]}>
                <button className={styles["philo-view-all-button"]}>View all {publications_count ?? publications.length} publications</button>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StaffProfile;
