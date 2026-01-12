import React, { useState, useEffect, useRef } from 'react';
import aboutStyles from '../styles/About.module.css';
import homeStyles from '../styles/HomePage.module.css';
import VCImage from '../resources/OIP.jpg';
import heroImage from '../resources/hero.png';

interface Leader {
  id: number;
  type: string;
  name: string;
  title: string;
  bio: string;
  department: string;
  imageUrl: string | null;
}

interface Alumni {
  id: number;
  name: string;
  graduationYear: number;
  currentPosition: string;
  achievement: string;
  imageUrl: string | null;
}

const alumniData: Alumni[] = [
  {
    id: 1,
    name: "Dr. Ngozi Adichie",
    graduationYear: 1998,
    currentPosition: "Chief Ethics Officer, UN",
    achievement: "Pioneered ethical frameworks for AI governance",
    imageUrl: VCImage,
  },
  {
    id: 2,
    name: "Prof. Kwame Mensah",
    graduationYear: 1987,
    currentPosition: "Professor of African Philosophy",
    achievement: "Author of 'Ubuntu and Modern Ethics'",
    imageUrl: VCImage,
  },
  {
    id: 3,
    name: "Chinwe Okafor",
    graduationYear: 2005,
    currentPosition: "Supreme Court Justice",
    achievement: "Youngest appointee to Nigeria's Supreme Court",
    imageUrl: VCImage,
  },
  {
    id: 4,
    name: "Dr. Tunde Adebayo",
    graduationYear: 2010,
    currentPosition: "Tech Entrepreneur",
    achievement: "Founded Africa's first ethical AI startup",
    imageUrl: VCImage,
  },
];

// Demo leaders to use when server is offline or returns invalid content
const demoLeaders: Leader[] = [
  {
    id: 101,
    type: 'past_hod',
    name: 'Dr. Laoye (Demo)',
    title: 'Past Head of Department',
    bio: 'One of the founding heads, remembered for building an inclusive curriculum.',
    department: 'Philosophy',
    imageUrl: VCImage,
  },
  {
    id: 102,
    type: 'past_hod',
    name: 'Prof. N.S.S. Iwe (Demo)',
    title: 'Past Head of Department',
    bio: 'Led important academic reforms during the 1980s and 1990s.',
    department: 'Philosophy',
    imageUrl: VCImage,
  },
  {
    id: 201,
    type: 'university',
    name: 'Prof. Adebola (Demo)',
    title: 'Vice Chancellor (Demo)',
    bio: 'Champion of research and student welfare.',
    department: 'University Administration',
    imageUrl: VCImage,
  },
  {
    id: 301,
    type: 'faculty',
    name: 'Prof. Chinenye (Demo)',
    title: 'Dean, Faculty of Arts (Demo)',
    bio: 'Committed to cross-disciplinary collaboration.',
    department: 'Faculty of Arts',
    imageUrl: VCImage,
  },
  {
    id: 401,
    type: 'department',
    name: 'Dr. Emeka (Demo)',
    title: 'Senior Lecturer (Demo)',
    bio: 'Known for excellent student mentorship and extensive publications.',
    department: 'Philosophy & Leadership Studies',
    imageUrl: VCImage,
  }
];

// BASE URL for backend (adjust via env if needed)
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
// Fallback image placed in frontend public folder (public/placeholder.png)
const FALLBACK_IMAGE = '/placeholder.png';

// Helper to resolve image URLs:
// - if full URL (http/https) -> return as-is
// - if relative or filename -> make it point to `${API_BASE}/uploads/<file-or-path>`
const resolveImageUrl = (imageUrl?: string | null) => {
  if (!imageUrl) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  let normalized = imageUrl.replace(/^\/+/, ''); // remove leading slashes
  if (!/^(uploads\/)/i.test(normalized)) {
    normalized = `uploads/${normalized}`;
  }
  return `${API_BASE}/${normalized}`;
};

// Pie chart component
const PieChart: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Department statistics data
  const stats = {
    undergraduates: 1420,
    phd: 286,
    professors: 74
  };

  const total = stats.undergraduates + stats.phd + stats.professors;

  // Calculate percentages
  const percentages = {
    undergraduates: Math.round((stats.undergraduates / total) * 100),
    phd: Math.round((stats.phd / total) * 100),
    professors: Math.round((stats.professors / total) * 100)
  };

  // Color scheme
  const colors = {
    undergraduates: '#4e79a7',
    phd: '#f28e2c',
    professors: '#e15759'
  };

  // Draw the pie chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // support high DPI displays
    const ratio = window.devicePixelRatio || 1;
    const width = 300;
    const height = 300;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(ratio, ratio);

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw pie slices
    let startAngle = 0;

    // Undergraduates slice
    const undergradAngle = (percentages.undergraduates / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + undergradAngle);
    ctx.closePath();
    ctx.fillStyle = colors.undergraduates;
    ctx.fill();
    startAngle += undergradAngle;

    // PhD slice
    const phdAngle = (percentages.phd / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + phdAngle);
    ctx.closePath();
    ctx.fillStyle = colors.phd;
    ctx.fill();
    startAngle += phdAngle;

    // Professors slice
    const profAngle = (percentages.professors / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + profAngle);
    ctx.closePath();
    ctx.fillStyle = colors.professors;
    ctx.fill();

    // Draw center hole for donut effect
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius * 0.5, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = 'white';
    ctx.fill();

    // Draw center text
    ctx.fillStyle = '#2c3e50';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Total', centerX, centerY - 10);
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.fillText(total.toString(), centerX, centerY + 15);
  }, [percentages, colors, total]);

  return (
    <div className={aboutStyles['pie-chart-container']}>
      <div className={aboutStyles['chart-header']}>
        <h2 className={aboutStyles['chart-title']}>Department Composition</h2>
        <p className={aboutStyles['chart-subtitle']}>Academic Year 2025/2026</p>
      </div>

      <div className={aboutStyles['chart-content']}>
        <div className={aboutStyles['chart-canvas']}>
          <canvas ref={canvasRef} width={300} height={300} />
        </div>

        <div className={aboutStyles['chart-legend']}>
          <div className={aboutStyles['legend-item']}>
            <div className={aboutStyles['legend-color']} style={{ backgroundColor: colors.undergraduates }}></div>
            <div className={aboutStyles['legend-info']}>
              <span className={aboutStyles['legend-label']}>Undergraduates</span>
              <div className={aboutStyles['legend-values']}>
                <span className={aboutStyles['legend-value']}>{stats.undergraduates}</span>
                <span className={aboutStyles['legend-percentage']}>{percentages.undergraduates}%</span>
              </div>
            </div>
          </div>

          <div className={aboutStyles['legend-item']}>
            <div className={aboutStyles['legend-color']} style={{ backgroundColor: colors.phd }}></div>
            <div className={aboutStyles['legend-info']}>
              <span className={aboutStyles['legend-label']}>PhD Students</span>
              <div className={aboutStyles['legend-values']}>
                <span className={aboutStyles['legend-value']}>{stats.phd}</span>
                <span className={aboutStyles['legend-percentage']}>{percentages.phd}%</span>
              </div>
            </div>
          </div>

          <div className={aboutStyles['legend-item']}>
            <div className={aboutStyles['legend-color']} style={{ backgroundColor: colors.professors }}></div>
            <div className={aboutStyles['legend-info']}>
              <span className={aboutStyles['legend-label']}>Professors</span>
              <div className={aboutStyles['legend-values']}>
                <span className={aboutStyles['legend-value']}>{stats.professors}</span>
                <span className={aboutStyles['legend-percentage']}>{percentages.professors}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={aboutStyles['chart-insight']}>
        <div className={aboutStyles['insight-card']}>
          <h3>Student-to-Professor Ratio</h3>
          <p>{Math.round((stats.undergraduates + stats.phd) / stats.professors)}:1</p>
        </div>
        <div className={aboutStyles['insight-card']}>
          <h3>Graduate Percentage</h3>
          <p>{Math.round((stats.phd / (stats.undergraduates + stats.phd)) * 100)}%</p>
        </div>
      </div>
    </div>
  );
};

const About: React.FC = () => {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  // make sure the ref array accepts null entries
  const timelineItemsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const fetchLeaders = async () => {
      try {
        setIsLoading(true);
        setError(null);
        setIsDemo(false);

        // Use absolute URL in development, relative in production
        const apiUrl = process.env.NODE_ENV === 'development'
          ? 'http://localhost:5000/api/leaders'
          : '/api/leaders';

        const response = await fetch(apiUrl, { cache: 'no-store' });

        // Check content type before parsing
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          // fallback to demo
          console.warn('Leaders API returned non-JSON content; using demo data.');
          setLeaders(demoLeaders);
          setIsDemo(true);
          setError(null);
          return;
        }

        if (!response.ok) {
          // if server responded but with error status, fallback to demo
          console.warn(`Leaders API responded with status ${response.status}; using demo data.`);
          setLeaders(demoLeaders);
          setIsDemo(true);
          setError(null);
          return;
        }

        const data = await response.json();

        // Basic validation: ensure array
        if (!Array.isArray(data) || data.length === 0) {
          console.warn('Leaders API returned empty or invalid data; using demo data.');
          setLeaders(demoLeaders);
          setIsDemo(true);
        } else {
          setLeaders(data);
          setIsDemo(false);
        }
      } catch (err) {
        // Network error or other unexpected error: use demo content
        console.error('Error fetching leaders (using demo data):', err);
        setLeaders(demoLeaders);
        setIsDemo(true);
        setError(null); // keep UI clean — page will show demo content
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaders();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(aboutStyles.visible);
          }
        });
      },
      { threshold: 0.2 }
    );

    timelineItemsRef.current.forEach((item) => {
      if (item) observer.observe(item);
    });

    return () => {
      timelineItemsRef.current.forEach((item) => {
        if (item) observer.unobserve(item);
      });
    };
  }, []);

  // Filter leaders by type
  const getLeadersByType = (type: string) => {
    return leaders.filter(leader => leader.type === type);
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className={`${aboutStyles['about-page']} ${homeStyles['home-page']}`}>
        <div className={aboutStyles.loadingOverlay}>
          <div className={aboutStyles.spinner}></div>
          <p>Loading leadership information...</p>
        </div>
      </div>
    );
  }

  // Render error state (only if you want to block rendering; here we keep rendering demo content)
  // But if there's a hard error we still show demo content below. So we only show a simple error banner if error exists.
  // (Note: setError is kept null in fetch error path so this remains unobtrusive.)

  return (
    <div className={`${aboutStyles['about-page']} ${homeStyles['home-page']}`}>
      {/* Hero Section */}
      <section
        className={aboutStyles['about-hero']}
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className={aboutStyles['hero-overlay']}>
          <div className={aboutStyles['hero-content']}>
            <h1>About Our Department</h1>
            <p>Exploring the fundamental questions of human existence since 1975</p>
          </div>
        </div>
      </section>

      {/* Small offline/demo banner (keeps styling minimal so existing styles remain unchanged) */}
      {isDemo && (
        <div
          style={{
            maxWidth: '1200px',
            margin: '12px auto',
            padding: '10px 14px',
            borderRadius: 8,
            background: 'rgba(255, 243, 205, 0.95)',
            border: '1px solid rgba(245, 196, 57, 0.25)',
            color: '#6b4f00',
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <strong>Offline / Demo Mode:</strong>
          <span>Could not reach the server — showing demo leadership data so the page remains functional.</span>
          <button
            style={{
              marginLeft: 'auto',
              background: 'transparent',
              border: '1px solid rgba(0,0,0,0.08)',
              padding: '6px 10px',
              borderRadius: 6,
              cursor: 'pointer'
            }}
            onClick={() => window.location.reload()}
            title="Retry fetching from server"
          >
            Retry
          </button>
        </div>
      )}

      {/* Mission & Vision */}
      <section className={aboutStyles['mission-section']}>
        <div className={`${aboutStyles['container2']} ${homeStyles.container}`}>
          <div className={aboutStyles['mission-content']}>
            <div className={aboutStyles['mission-text']}>
              <div className={aboutStyles['section-header']}>
                <h2 className={aboutStyles['section-title']}>Vision & Mission Statement</h2>
                <div className={aboutStyles.divider} />
              </div>
              <div className={aboutStyles['mission-cards']}>
                <div className={aboutStyles['mission-card']}>
                  <div className={aboutStyles['card-icon']}>
                    <svg viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
                    </svg>
                  </div>
                  <div className={aboutStyles['card-content']}>
                    <h3>Our Vision</h3>
                    <p>
                     To produce virtuous graduates who excel globally, rooted in philosophy education and values, contribute to leadership at the national, regional and global levels, and foster culture of excellence.
                    </p>
                  </div>
                </div>
                <div className={aboutStyles['mission-card']}>
                  <div className={aboutStyles['card-icon']}>
                    <svg viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
                    </svg>
                  </div>
                  <div className={aboutStyles['card-content']}>
                    <h3>Our Mission</h3>
                    <p>
                      Fostering an academic environment where tomorrow's leaders are trained to leverage on philosophy and leadership education to provide critical and strategic leadership in a challenging global environment. 
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className={aboutStyles['mission-visual']}>
              <div className={aboutStyles['visual-container']}>
                <div className={aboutStyles['floating-shapes']}>
                  <div className={`${aboutStyles.shape} ${aboutStyles.circle}`} />
                  <div className={`${aboutStyles.shape} ${aboutStyles.triangle}`} />
                  <div className={`${aboutStyles.shape} ${aboutStyles.square}`} />
                </div>
                <div className={aboutStyles['image-wrapper']}>
                  <div className={aboutStyles['image-frame']} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={aboutStyles.hodStatementSection}>
        <div className={aboutStyles.hodContainer}>
          <div className={aboutStyles.hodImageContainer}>
            <img src={VCImage} alt="Head of Department" className={aboutStyles.hodImage} />
            <div className={aboutStyles.hodInfo}>
              <h3 className={aboutStyles.hodName}>Prof. Anya Nkachi</h3>
              <p className={aboutStyles.hodTitle}>Head of Philosophy Department</p>
            </div>
          </div>
          <div className={aboutStyles.statementContainer}>
            <div className={aboutStyles.quoteMark}>"</div>
            <blockquote className={aboutStyles.statementText}>
              Philosophy is not just an academic discipline; it's a way of engaging with the world. 
              In our department, we cultivate thinkers who question assumptions, challenge conventions, 
              and develop nuanced perspectives on life's most profound questions. Our diverse community 
              of scholars explores the rich tapestry of human thought while addressing contemporary global 
              challenges. We pride ourselves on creating an environment where rigorous analysis meets 
              compassionate understanding.
            </blockquote>
            <div className={aboutStyles.signature}>
              <span className={aboutStyles.signatureLine}></span>
              <span className={aboutStyles.signatureName}>Prof. Anya Nkachi</span>
            </div>
            <button className={aboutStyles.readBioButton}>
              Read Full Bio
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className={aboutStyles['values-section']}>
        <div className={`${aboutStyles.container} ${homeStyles.container}`}><br/>
          <h2>Strategic Goals </h2>
          <div className={aboutStyles.divider} />
          <div className={aboutStyles['values-grid']}>
            <div className={aboutStyles['value-card']}>
              <div className={aboutStyles['value-icon']}><i className="fas fa-brain" /></div>
              <h3>Critical Thinking</h3>
              <p>To train students who understands the basic issues of human existence and who understand that the purpose of learning is to be molded into sound moral human beings. </p>
            </div>
            <div className={aboutStyles['value-card']}>
              <div className={aboutStyles['value-icon']}><i className="fas fa-hands-helping" /></div>
              <h3>Ethical Engagement</h3>
              <p>To train students to develop critical thinking skills to enable them handle and analyze critical human situations that may confront them in their personal life or in the work place.   </p>
            </div>
            <div className={aboutStyles['value-card']}>
              <div className={aboutStyles['value-icon']}><i className="fas fa-globe-africa" /></div>
              <h3>Cultural Diversity</h3>
              <p>To educate students to become broadminded and develop global perspectives to issues in the continent and the world at large. </p>
            </div>
            <div className={aboutStyles['value-card']}>
              <div className={aboutStyles['value-icon']}><i className="fas fa-lightbulb" /></div>
              <h3>Intellectual Curiosity</h3>
              <p>To train students to become good leaders of organizations, community and society who are capable of solving human challenges in ethically useful ways.  </p>
            </div>

          </div>
        </div>
      </section>

      {/* History Section */}
      <section className={aboutStyles['history-section']}>
        <div className={`${aboutStyles.container1} ${homeStyles.container}`}>
          <h2>Our History</h2>
          <div className={aboutStyles.divider} />
          <div className={aboutStyles.timeline}>

            <div
              ref={el => { timelineItemsRef.current[0] = el; }}
              className={aboutStyles['timeline-item']}
            >
              <div className={aboutStyles['timeline-year']}>1975/1976</div>
              <div className={aboutStyles['timeline-content']}>
                <h3>Department Founded</h3>
                <p>
                  The Department of Philosophy and Leadership Studies at the University of Calabar took off during the 1975/1976 Academic Session. This was when the University of Calabar gained autonomy as a full-fledged institution, and no longer the Education Faculty of the University of Nigeria, Nsukka. Initially, it was called Department of Philosophy and Religious Studies. For three years of its inception, the Department ran a combined honours degree in Philosophy and Religious Studies. Heads of the Department in order of succession were: Dr. Laoye, Dr. M. O. Ene, Prof. N.S.S. Iwe, Dr. Ekarika, Prof. E. M. Uka, Dr. E. B. Udoh, Rev.Fr. Prof. Innocent I. Asouzu, Prof. Friday Mbon, Prof. Chris O. Ijiomah, and Prof. Princewill I. Alozie.
                </p>
              </div>
            </div>

            <div
              ref={el => { timelineItemsRef.current[1] = el; }}
              className={aboutStyles['timeline-item']}
            >
              <div className={aboutStyles['timeline-year']}>2010</div>
              <div className={aboutStyles['timeline-content']}>
                <h3>Department Split</h3>
                <p>
                  In 2010, the Senate of the University of Calabar approved of the splitting of the Department into two independent Departments in 2010. Consequently, the hitherto twin department is now known as the Department of Philosophy and the Department of Religious and Cultural Studies respectively. The Heads of the Department of Philosophy were: Prof. Andrew F. Uduigwomen, Prof. Godfrey O. Ozumba, Prof. (Mrs.) Dorothy Nwanyinma Oluwagbemi-Jacob, Prof. Kyrian Ayiba Ojong, Prof. Chinenye Leo Ochulor, Prof. Asira E. Asira, and Prof. John O. Inyang.
                </p>
              </div>
            </div>

            <div
              ref={el => { timelineItemsRef.current[2] = el; }}
              className={aboutStyles['timeline-item']}
            >
              <div className={aboutStyles['timeline-year']}>2025</div>
              <div className={aboutStyles['timeline-content']}>
                <h3>Renaming Approved</h3>
                <p>
                  In September 18th 2025, the 251st Senate of the University of Calabar approved its renaming as the Department of Philosophy and Leadership Studies with Prof. John Ofem Inyang as its incumbent Head.
                </p>
              </div>
            </div>

            <div
              ref={el => { timelineItemsRef.current[3] = el; }}
              className={aboutStyles['timeline-item']}
            >
              <div className={aboutStyles['timeline-year']}>Present</div>
              <div className={aboutStyles['timeline-content']}>
                <h3>Programmes & Service Role</h3>
                <p>
                  The Department has been offering courses in undergraduate and postgraduate programmes including B.A., M.A. and PhD. The Department of Philosophy and Leadership Studies is equally a service Department in the University. Since the introduction of General Studies Courses by the National Universities Commission (NUC) the General Studies Courses Philosophy & Logic (GSS 211/212) and History and Philosophy of Science (GSS 131/132) had been domiciled in the Department. Currently, Philosophy, Logic & Human Existence (GST 212) is domiciled in the Department. Lecturers in the Department are also involved in teaching the four Faculty wide courses in the University.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Academic Leaders */}
      <section className={aboutStyles['academic-leaders']}>
        <div className={`${aboutStyles['leadership-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['leadership-header']}>
            <h2 className={aboutStyles['leadership-title']}>Past Head of Department</h2>
            <div className={aboutStyles['title-divider']} />
            <p className={aboutStyles['leadership-subtitle']}>
              Meet our distinguished academic leaders guiding the Philosophy Department
            </p>
          </div>
          <div className={aboutStyles['leaders-grid']}>
            {getLeadersByType('past_hod').map((leader) => (
              <div className={aboutStyles['leader-profile']} key={leader.id}>
                <div className={aboutStyles['leader-img-container']}>
                  <img
                    src={leader.imageUrl ? resolveImageUrl(leader.imageUrl) : VCImage}
                    alt={leader.name}
                    className={aboutStyles['leader-photo']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                  />
                  <span className={aboutStyles['leader-department']}>
                    {leader.department}
                  </span>
                </div>
                <div className={aboutStyles['leader-details']}>
                  <h3 className={aboutStyles['leader-name']}>{leader.name}</h3>
                  <p className={aboutStyles['leader-position']}>{leader.title}</p>
                  <p className={aboutStyles['leader-bio']}>{leader.bio}</p>
                  <button className={aboutStyles['contact-button']}>
                    Contact
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* University Leadership */}
      <section className={aboutStyles['academic-leaders']}>
        <div className={`${aboutStyles['leadership-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['leadership-header']}>
            <h2 className={aboutStyles['leadership-title']}>University Leadership</h2>
            <div className={aboutStyles['title-divider']} />
            <p className={aboutStyles['leadership-subtitle']}>
              Meet our distinguished academic leaders guiding the University Of Calabar
            </p>
          </div>
          <div className={aboutStyles['leaders-grid']}>
            {getLeadersByType('university').map((leader) => (
              <div className={aboutStyles['leader-profile']} key={leader.id}>
                <div className={aboutStyles['leader-img-container']}>
                  <img
                    src={leader.imageUrl ? resolveImageUrl(leader.imageUrl) : VCImage}
                    alt={leader.name}
                    className={aboutStyles['leader-photo']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                  />
                  <span className={aboutStyles['leader-department']}>
                    {leader.department}
                  </span>
                </div>
                <div className={aboutStyles['leader-details']}>
                  <h3 className={aboutStyles['leader-name']}>{leader.name}</h3>
                  <p className={aboutStyles['leader-position']}>{leader.title}</p>
                  <p className={aboutStyles['leader-bio']}>{leader.bio}</p>
                  <button className={aboutStyles['contact-button']}>
                    Contact
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Faculty Leadership */}
      <section className={aboutStyles['academic-leaders']}>
        <div className={`${aboutStyles['leadership-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['leadership-header']}>
            <h2 className={aboutStyles['leadership-title']}>Faculty Leadership</h2>
            <div className={aboutStyles['title-divider']} />
            <p className={aboutStyles['leadership-subtitle']}>
              Meet our distinguished academic leaders guiding the University Of Calabar
            </p>
          </div>
          <div className={aboutStyles['leaders-grid']}>
            {getLeadersByType('faculty').map((leader) => (
              <div className={aboutStyles['leader-profile']} key={leader.id}>
                <div className={aboutStyles['leader-img-container']}>
                  <img
                    src={leader.imageUrl ? resolveImageUrl(leader.imageUrl) : VCImage}
                    alt={leader.name}
                    className={aboutStyles['leader-photo']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                  />
                  <span className={aboutStyles['leader-department']}>
                    {leader.department}
                  </span>
                </div>
                <div className={aboutStyles['leader-details']}>
                  <h3 className={aboutStyles['leader-name']}>{leader.name}</h3>
                  <p className={aboutStyles['leader-position']}>{leader.title}</p>
                  <p className={aboutStyles['leader-bio']}>{leader.bio}</p>
                  <button className={aboutStyles['contact-button']}>
                    Contact
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Departmental Leadership */}
      <section className={aboutStyles['academic-leaders']}>
        <div className={`${aboutStyles['leadership-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['leadership-header']}>
            <h2 className={aboutStyles['leadership-title']}>Departmental Leadership</h2>
            <div className={aboutStyles['title-divider']} />
            <p className={aboutStyles['leadership-subtitle']}>
              Meet our distinguished academic leaders guiding the University Of Calabar
            </p>
          </div>
          <div className={aboutStyles['leaders-grid']}>
            {getLeadersByType('department').map((leader) => (
              <div className={aboutStyles['leader-profile']} key={leader.id}>
                <div className={aboutStyles['leader-img-container']}>
                  <img
                    src={leader.imageUrl ? resolveImageUrl(leader.imageUrl) : VCImage}
                    alt={leader.name}
                    className={aboutStyles['leader-photo']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                  />
                  <span className={aboutStyles['leader-department']}>
                    {leader.department}
                  </span>
                </div>
                <div className={aboutStyles['leader-details']}>
                  <h3 className={aboutStyles['leader-name']}>{leader.name}</h3>
                  <p className={aboutStyles['leader-position']}>{leader.title}</p>
                  <p className={aboutStyles['leader-bio']}>{leader.bio}</p>
                  <button className={aboutStyles['contact-button']}>
                    Contact
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Department Statistics Pie Chart */}
      <section className={aboutStyles['department-stats']}>
        <PieChart />
      </section>

      {/* Testimonials */}
      <section className={aboutStyles['testimonials-section']}>
        <div className={`${aboutStyles.container} ${homeStyles.container}`}>
          <h2>What Our Students Say</h2>
          <div className={aboutStyles.divider} />
          <div className={aboutStyles['testimonials-grid']}>
            <div className={aboutStyles['testimonial-card']}>
              <div className={aboutStyles['testimonial-text']}>
                "The Philosophy Department transformed how I think about the world. The faculty's dedication to student success is unparalleled."
              </div>
              <div className={aboutStyles['testimonial-author']}>
                <div className={aboutStyles['author-image']} />
                <div className={aboutStyles['author-info']}>
                  <h4>Chiamaka Eze</h4>
                  <p>PhD Candidate</p>
                </div>
              </div>
            </div>
            <div className={aboutStyles['testimonial-card']}>
              <div className={aboutStyles['testimonial-text']}>
                "Studying philosophy here gave me critical thinking skills that have been invaluable in my legal career."
              </div>
              <div className={aboutStyles['testimonial-author']}>
                <div className={aboutStyles['author-image']} />
                <div className={aboutStyles['author-info']}>
                  <h4>Biodun Adewale</h4>
                  <p>Alumnus, Class of 2010</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Notable Alumni Section */}
      <section className={aboutStyles['alumni-section']}>
        <div className={`${aboutStyles['alumni-container']} ${homeStyles.container}`}>
          <div className={aboutStyles['alumni-header']}>
            <h2 className={aboutStyles['alumni-title']}>Notable Alumni</h2>
            <div className={aboutStyles['title-divider']} />
            <p className={aboutStyles['alumni-subtitle']}>
              Distinguished graduates making an impact across various fields
            </p>
          </div>
          <div className={aboutStyles['alumni-grid']}>
            {alumniData.map((alumnus) => (
              <div
                className={aboutStyles['alumni-card']}
                key={alumnus.id}
              >
                <div className={aboutStyles['alumni-img-container']}>
                  <img
                    src={alumnus.imageUrl ? resolveImageUrl(alumnus.imageUrl) : VCImage}
                    alt={alumnus.name}
                    className={aboutStyles['alumni-photo']}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = VCImage; }}
                  />
                  <span className={aboutStyles['alumni-year']}>
                    Class of {alumnus.graduationYear}
                  </span>
                </div>
                <div className={aboutStyles['alumni-details']}>
                  <h3 className={aboutStyles['alumni-name']}>{alumnus.name}</h3>
                  <p className={aboutStyles['alumni-position']}>{alumnus.currentPosition}</p>
                  <div className={aboutStyles['achievement-badge']}>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2L15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2z" />
                    </svg>
                    <span>{alumnus.achievement}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
