// Updated AdminPage.tsx (complete code, with events tab added)
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from '../styles/admin.module.css';

type ToastType = 'success' | 'error' | 'info';

interface Publication {
  id?: number | string;
  staff_id?: number | null;
  staff_name?: string | null;
  title: string;
  journal?: string | null;
  year?: number | string | null;
  link?: string | null;
  description?: string | null;
  imageUrl?: string | null;
}

interface Student {
  id?: number | string;
  staff_id?: number | null;
  supervisor_name?: string | null;
  name: string;
  program?: string | null;
  degree_type?: 'PhD' | 'MSc';
  status?: 'candidate' | 'completed' | 'alumni' | 'withdrawn';
  email?: string | null;
  started_year?: number | null;
  graduated_year?: number | null;
  thesis_title?: string | null;
}

interface Staff {
  id: number;
  name: string;
  title?: string;
  imageUrl?: string | null;
  research_group?: string | null;

  // extra used fields
  subtitle?: string | null;
  bio?: string | null;
  email?: string | null;
  office?: string | null;
  office_hours?: string | null;
  h_index?: number | null;
  citations?: number | null;
  publications_count?: number | null;
  tagline?: string | null;
  research_interests?: string[] | string | null;
}

interface Lecturer {
  id: number;
  name: string;
  subtitle?: string | null;
  bio?: string | null;
  email?: string | null;
  phone?: string | null;
  office?: string | null;
  imageUrl?: string | null;
  research_interests?: string[];
  publications?: Publication[];
}

interface Leader { id: number; type: string; name: string; title: string; bio?: string | null; department?: string | null; imageUrl?: string | null; }
interface NewsItem { id: number; tag?: string | null; date?: string | null; title: string; description: string; author?: string | null; imageUrl?: string | null; }

// ---- Form-specific types (avoid null in inputs) ----
type PublicationForm = {
  id?: number | string;
  staff_id: number | null;
  title: string;
  journal: string;
  year: string;
  link: string;
  description: string;
  imageUrl?: string | null;
};

type StudentForm = {
  id?: number | string;
  staff_id: number | null;
  name: string;
  program: string;
  degree_type: 'PhD' | 'MSc';
  status: 'candidate' | 'completed' | 'alumni' | 'withdrawn';
  email: string;
  started_year: number | null;
  graduated_year: number | null;
  thesis_title: string;
};

// Add interface for department statistics
interface DepartmentStats {
  id?: number;
  undergraduates: number;
  msc: number;
  phd: number;
  professors: number;
  updated_at?: string;
}

// Add interface for Event
interface Event {
  id?: number;
  type: 'conference' | 'workshop' | 'fair' | 'announcement';
  title: string;
  date: string;
  time?: string;
  location?: string;
  description: string;
  status?: string;
  category?: string;
}

const AdminPage: React.FC = () => {
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
  const FALLBACK_IMAGE = '/placeholder.png';

  // global states
  const [activeTab, setActiveTab] = useState<'dashboard' | 'staff' | 'lecturers' | 'leaders' | 'news' | 'publications' | 'students' | 'statistics' | 'events'>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Toasts
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<ToastType>('info');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => { return () => { if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current); }; }, []);

  const showToast = (message: string, type: ToastType = 'info', timeout = 4000) => {
    setToastMessage(message); setToastType(type);
    if (toastTimerRef.current) { window.clearTimeout(toastTimerRef.current); toastTimerRef.current = null; }
    toastTimerRef.current = window.setTimeout(() => { setToastMessage(null); toastTimerRef.current = null; }, timeout);
  };

  const resolveImageUrl = (imageUrl?: string | null) => {
    if (!imageUrl) return FALLBACK_IMAGE;
    if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
    let normalized = imageUrl.replace(/^\/+/, '');
    if (!/^(uploads\/)/i.test(normalized)) normalized = `uploads/${normalized}`;
    return `${API_BASE}/${normalized}`;
  };

  // ===================== STAFF =====================
  const [staff, setStaff] = useState<Staff[]>([]);
  const [staffSimple, setStaffSimple] = useState<Staff[]>([]); // id + name for selects
  const [currentStaff, setCurrentStaff] = useState<Staff | null>(null);
  const [staffForm, setStaffForm] = useState({
    name: '', title: '', subtitle: '', bio: '', email: '', office: '', office_hours: '', research_group: '', h_index: 0, citations: 0, publications_count: 0, tagline: '', research_interests: ''
  });
  const [staffImageFile, setStaffImageFile] = useState<File | null>(null);
  const [staffPreviewUrl, setStaffPreviewUrl] = useState<string | null>(null);

  // ===================== PUBLICATIONS =====================
  const [publications, setPublications] = useState<Publication[]>([]);
  const [currentPublication, setCurrentPublication] = useState<Publication | null>(null);
  const [publicationForm, setPublicationForm] = useState<PublicationForm>({
    staff_id: null,
    title: '',
    journal: '',
    year: '',
    link: '',
    description: '',
  });
  const [publicationImageFile, setPublicationImageFile] = useState<File | null>(null);
  const [publicationPreviewUrl, setPublicationPreviewUrl] = useState<string | null>(null);

  // ===================== STUDENTS =====================
  const [students, setStudents] = useState<Student[]>([]);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState<StudentForm>({
    staff_id: null,
    name: '',
    program: '',
    degree_type: 'PhD',
    status: 'candidate',
    email: '',
    started_year: null,
    graduated_year: null,
    thesis_title: '',
  });

  // ===================== LECTURERS =====================
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [currentLecturer, setCurrentLecturer] = useState<Lecturer | null>(null);
  const [lecturerForm, setLecturerForm] = useState({ name: '', subtitle: '', bio: '', email: '', phone: '', office: '', research_interests: '' });
  const [lecturerImageFile, setLecturerImageFile] = useState<File | null>(null);
  const [lecturerPreviewUrl, setLecturerPreviewUrl] = useState<string | null>(null);
  const [lecturerPublications, setLecturerPublications] = useState<Publication[]>([]);

  // details modal
  const [showLecturerDetails, setShowLecturerDetails] = useState(false);
  const [selectedLecturer, setSelectedLecturer] = useState<Lecturer | null>(null);

  // ===================== LEADERS =====================
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [currentLeader, setCurrentLeader] = useState<Leader | null>(null);
  const [leaderForm, setLeaderForm] = useState({ type: 'past_hod', name: '', title: '', department: '', bio: '' });
  const [leaderImageFile, setLeaderImageFile] = useState<File | null>(null);
  const [leaderPreviewUrl, setLeaderPreviewUrl] = useState<string | null>(null);

  // ===================== NEWS =====================
  const [news, setNews] = useState<NewsItem[]>([]);
  const [currentNews, setCurrentNews] = useState<NewsItem | null>(null);
  const [newsForm, setNewsForm] = useState({ tag: '', date: '', title: '', description: '', author: '' });
  const [newsImageFile, setNewsImageFile] = useState<File | null>(null);
  const [newsPreviewUrl, setNewsPreviewUrl] = useState<string | null>(null);

  // ===================== STATISTICS =====================
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats>({
    undergraduates: 0,
    msc: 0,
    phd: 0,
    professors: 0
  });

  // ===================== EVENTS =====================
  const [events, setEvents] = useState<Event[]>([]);
  const [currentEvent, setCurrentEvent] = useState<Event | null>(null);
  const [eventForm, setEventForm] = useState({
    type: 'conference' as 'conference' | 'workshop' | 'fair' | 'announcement',
    title: '',
    date: '',
    time: '',
    location: '',
    description: '',
    status: '',
    category: ''
  });

  // Fetchers when switching tabs
  useEffect(() => {
    if (activeTab === 'staff') fetchStaff();
    if (activeTab === 'lecturers') fetchLecturers();
    if (activeTab === 'leaders') fetchLeaders();
    if (activeTab === 'news') fetchNews();
    if (activeTab === 'publications') fetchPublications();
    if (activeTab === 'students') fetchStudents();
    if (activeTab === 'statistics') fetchStatistics();
    if (activeTab === 'events') fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // fetch staff simple list on mount (for selects)
  useEffect(() => {
    fetchStaffSimple();
    // also fetch counts for dashboard
    fetchLecturers();
    fetchLeaders();
    fetchNews();
    fetchStatistics();
    fetchEvents();  // Added for events count in dashboard
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- STAFF CRUD ----------
  const fetchStaff = async () => {
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/staff`);
      if (!res.ok) throw new Error('Failed to load staff');
      const data = await res.json();
      setStaff(data || []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Error fetching staff'); }
    finally { setIsLoading(false); }
  };

  const fetchStaffSimple = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/staff/simple`);
      if (!res.ok) throw new Error('Failed to load staff list');
      const data = await res.json();
      setStaffSimple(data || []);
    } catch (err) {
      console.warn('Could not fetch staff simple list', err);
    }
  };

  const handleStaffImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const f = e.target.files[0];
    setStaffImageFile(f);
    setStaffPreviewUrl(URL.createObjectURL(f));
  };

  const resetStaffForm = () => {
    setCurrentStaff(null);
    setStaffForm({ name: '', title: '', subtitle: '', bio: '', email: '', office: '', office_hours: '', research_group: '', h_index: 0, citations: 0, publications_count: 0, tagline: '', research_interests: '' });
    setStaffImageFile(null); setStaffPreviewUrl(null);
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('name', staffForm.name);
      fd.append('title', staffForm.title);
      fd.append('subtitle', staffForm.subtitle);
      fd.append('bio', staffForm.bio);
      fd.append('email', staffForm.email);
      fd.append('office', staffForm.office);
      fd.append('office_hours', staffForm.office_hours);
      fd.append('research_group', staffForm.research_group);
      fd.append('h_index', String(staffForm.h_index));
      fd.append('citations', String(staffForm.citations));
      fd.append('publications_count', String(staffForm.publications_count));
      fd.append('tagline', staffForm.tagline);
      fd.append('research_interests', staffForm.research_interests);

      if (staffImageFile) fd.append('image', staffImageFile);
      else if (currentStaff?.imageUrl) fd.append('currentImage', currentStaff.imageUrl || '');

      const url = currentStaff ? `${API_BASE}/api/staff/${currentStaff.id}` : `${API_BASE}/api/staff`;
      const method = currentStaff ? 'PUT' : 'POST';
      const res = await fetch(url, { method, body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      if (currentStaff) {
        setStaff(prev => prev.map(s => (s.id === result.id ? result : s)));
        showToast('Staff updated', 'success');
      } else {
        setStaff(prev => [result, ...prev]);
        showToast('Staff created', 'success');
      }
      resetStaffForm();
      fetchStaffSimple();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) { const msg = err instanceof Error ? err.message : 'Error saving staff'; setError(msg); showToast(msg, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditStaff = (s: Staff) => {
    setCurrentStaff(s);
    setStaffForm({
      name: s.name || '',
      title: s.title || '',
      subtitle: s.subtitle ?? '',
      bio: s.bio ?? '',
      email: s.email ?? '',
      office: s.office ?? '',
      office_hours: s.office_hours ?? '',
      research_group: s.research_group ?? '',
      h_index: s.h_index ?? 0,
      citations: s.citations ?? 0,
      publications_count: s.publications_count ?? 0,
      tagline: s.tagline ?? '',
      research_interests: Array.isArray((s as any).research_interests) ? (s as any).research_interests.join(', ') : ((s as any).research_interests || ''),
    });
    setStaffPreviewUrl(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteStaff = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this staff member?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/staff/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setStaff(prev => prev.filter(s => s.id !== id));
      fetchStaffSimple();
      showToast('Staff deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting staff';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- PUBLICATIONS CRUD ----------
  const fetchPublications = async () => {
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/publications`);
      if (!res.ok) throw new Error('Failed to load publications');
      const data = await res.json();
      setPublications(data || []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Error fetching publications'); }
    finally { setIsLoading(false); }
  };

  const handlePublicationImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const f = e.target.files[0];
    setPublicationImageFile(f);
    setPublicationPreviewUrl(URL.createObjectURL(f));
  };

  const resetPublicationForm = () => {
    setCurrentPublication(null);
    setPublicationForm({ staff_id: null, title: '', journal: '', year: '', link: '', description: '' });
    setPublicationImageFile(null);
    setPublicationPreviewUrl(null);
  };

  const handlePublicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      if (!publicationForm.staff_id) throw new Error('Please choose a staff (supervisor/owner) for this publication');
      const fd = new FormData();
      fd.append('staff_id', String(publicationForm.staff_id));
      fd.append('title', publicationForm.title || '');
      fd.append('journal', publicationForm.journal || '');
      fd.append('year', String(publicationForm.year || ''));
      fd.append('link', publicationForm.link || '');
      fd.append('description', publicationForm.description || '');

      if (publicationImageFile) fd.append('image', publicationImageFile);
      // choose endpoint
      let res: Response;
      if (currentPublication) {
        // update
        res = await fetch(`${API_BASE}/api/publications/${currentPublication.id}`, { method: 'PUT', body: fd });
      } else {
        // create
        res = await fetch(`${API_BASE}/api/publications`, { method: 'POST', body: fd });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      if (currentPublication) {
        setPublications(prev => prev.map(p => (p.id === result.id ? result : p)));
        showToast('Publication updated', 'success');
      } else {
        setPublications(prev => [result, ...prev]);
        showToast('Publication created', 'success');
      }
      resetPublicationForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) { const msg = err instanceof Error ? err.message : 'Error saving publication'; setError(msg); showToast(msg, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditPublication = (p: Publication) => {
    setCurrentPublication(p);
    setPublicationForm({
      id: p.id,
      staff_id: (p.staff_id as any) || null,
      title: p.title || '',
      journal: p.journal ?? '',
      year: p.year ? String(p.year) : '',
      link: p.link ?? '',
      description: p.description ?? '',
    });
    setPublicationPreviewUrl(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePublication = async (id?: number | string) => {
    if (!id) return;
    if (!window.confirm('Delete this publication?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/publications/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setPublications(prev => prev.filter(p => p.id !== id));
      showToast('Publication deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting publication';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- STUDENTS CRUD ----------
  const fetchStudents = async () => {
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/students`);
      if (!res.ok) throw new Error('Failed to load students');
      const data = await res.json();
      setStudents(data || []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Error fetching students'); }
    finally { setIsLoading(false); }
  };

  const resetStudentForm = () => {
    setCurrentStudent(null);
    setStudentForm({
      staff_id: null,
      name: '',
      program: '',
      degree_type: 'PhD',
      status: 'candidate',
      email: '',
      started_year: null,
      graduated_year: null,
      thesis_title: '',
    });
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      if (!studentForm.staff_id) throw new Error('Please assign a supervisor (staff) first');
      const payload: any = {
        staff_id: studentForm.staff_id,
        name: studentForm.name,
        program: studentForm.program,
        status: studentForm.status,
        degree_type: studentForm.degree_type,
        email: studentForm.email,
        started_year: studentForm.started_year || null,
        graduated_year: studentForm.graduated_year || null,
        thesis_title: studentForm.thesis_title || null,
      };

      let res: Response;
      if (currentStudent) {
        res = await fetch(`${API_BASE}/api/students/${currentStudent.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      } else {
        res = await fetch(`${API_BASE}/api/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      if (currentStudent) {
        setStudents(prev => prev.map(s => (s.id === result.id ? result : s)));
        showToast('Student updated', 'success');
      } else {
        setStudents(prev => [result, ...prev]);
        showToast('Student created', 'success');
      }
      resetStudentForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) { const msg = err instanceof Error ? err.message : 'Error saving student'; setError(msg); showToast(msg, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditStudent = (s: Student) => {
    setCurrentStudent(s);
    setStudentForm({
      id: s.id,
      staff_id: s.staff_id || null,
      name: s.name || '',
      program: s.program ?? '',
      degree_type: s.degree_type ?? 'PhD',
      status: s.status ?? 'candidate',
      email: s.email ?? '',
      started_year: s.started_year ?? null,
      graduated_year: s.graduated_year ?? null,
      thesis_title: s.thesis_title ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteStudent = async (id?: number | string) => {
    if (!id) return;
    if (!window.confirm('Delete this student?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/students/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setStudents(prev => prev.filter(s => s.id !== id));
      showToast('Student deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting student';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- LECTURERS ----------
  const fetchLecturers = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/lecturers`);
      if (!res.ok) throw new Error('Failed to load lecturers');
      const data = await res.json();
      setLecturers(data || []);
    } catch (err) { console.warn('fetchLecturers:', err); }
  };

  const handleLecturerImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const f = e.target.files[0]; setLecturerImageFile(f); setLecturerPreviewUrl(URL.createObjectURL(f));
  };

  const resetLecturerForm = () => {
    setCurrentLecturer(null);
    setLecturerForm({ name: '', subtitle: '', bio: '', email: '', phone: '', office: '', research_interests: '' });
    setLecturerImageFile(null); setLecturerPreviewUrl(null); setLecturerPublications([]);
  };

  const handleLecturerSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      if (!lecturerForm.name) throw new Error('Name is required');
      const fd = new FormData();
      fd.append('name', lecturerForm.name);
      fd.append('subtitle', lecturerForm.subtitle);
      fd.append('bio', lecturerForm.bio);
      fd.append('email', lecturerForm.email);
      fd.append('phone', lecturerForm.phone);
      fd.append('office', lecturerForm.office);
      // Append publications as JSON string (server accepts publications JSON)
      fd.append('publications', JSON.stringify(lecturerPublications || []));
      fd.append('research_interests', lecturerForm.research_interests || '');

      if (lecturerImageFile) fd.append('image', lecturerImageFile);
      else if (currentLecturer?.imageUrl) fd.append('currentImage', currentLecturer.imageUrl || '');

      let res: Response;
      if (currentLecturer) {
        res = await fetch(`${API_BASE}/api/lecturers/${currentLecturer.id}`, { method: 'PUT', body: fd });
      } else {
        res = await fetch(`${API_BASE}/api/lecturers`, { method: 'POST', body: fd });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      // Refresh lecturers list (server returns created/updated lecturer)
      await fetchLecturers();
      if (currentLecturer) showToast('Lecturer updated', 'success');
      else showToast('Lecturer created', 'success');
      resetLecturerForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving lecturer';
      setError(msg); showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteLecturer = async (id: number) => {
    if (!window.confirm('Delete this lecturer?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/lecturers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchLecturers();
      showToast('Lecturer deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting lecturer';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- LEADERS ----------
  const fetchLeaders = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/leaders`);
      if (!res.ok) throw new Error('Failed to load leaders');
      const data = await res.json();
      setLeaders(data || []);
    } catch (err) { console.warn('fetchLeaders', err); }
  };

  const handleLeaderImageChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (!e.target.files || !e.target.files[0]) return; const f = e.target.files[0]; setLeaderImageFile(f); setLeaderPreviewUrl(URL.createObjectURL(f)); };

  const resetLeaderForm = () => { setCurrentLeader(null); setLeaderForm({ type: 'past_hod', name: '', title: '', department: '', bio: '' }); setLeaderImageFile(null); setLeaderPreviewUrl(null); };

  const handleLeaderSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      const { type, name, title, department, bio } = leaderForm;
      if (!type || !name || !title || !bio || !department) {
        throw new Error('Missing required fields');
      }
      const fd = new FormData();
      fd.append('type', type);
      fd.append('name', name);
      fd.append('title', title);
      fd.append('department', department);
      fd.append('bio', bio);

      if (leaderImageFile) fd.append('image', leaderImageFile);
      else if (currentLeader?.imageUrl) fd.append('currentImage', currentLeader.imageUrl || '');

      let res: Response;
      if (currentLeader) {
        res = await fetch(`${API_BASE}/api/leaders/${currentLeader.id}`, { method: 'PUT', body: fd });
      } else {
        res = await fetch(`${API_BASE}/api/leaders`, { method: 'POST', body: fd });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      await fetchLeaders();
      if (currentLeader) showToast('Leader updated', 'success'); else showToast('Leader created', 'success');
      resetLeaderForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving leader';
      setError(msg); showToast(msg, 'error');
    } finally { setIsLoading(false); }
  };

  const handleDeleteLeader = async (id: number) => {
    if (!window.confirm('Delete this leader?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/leaders/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchLeaders();
      showToast('Leader deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting leader';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- NEWS ----------
  const fetchNews = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/news`);
      if (!res.ok) throw new Error('Failed to load news');
      const data = await res.json();
      setNews(data || []);
    } catch (err) { console.warn('fetchNews', err); }
  };

  const handleNewsImageChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (!e.target.files || !e.target.files[0]) return; const f = e.target.files[0]; setNewsImageFile(f); setNewsPreviewUrl(URL.createObjectURL(f)); };

  const resetNewsForm = () => { setCurrentNews(null); setNewsForm({ tag: '', date: '', title: '', description: '', author: '' }); setNewsImageFile(null); setNewsPreviewUrl(null); };

  const handleNewsSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      if (!newsForm.title || !newsForm.description) throw new Error('Title and description required');
      const fd = new FormData();
      fd.append('tag', newsForm.tag || '');
      fd.append('date', newsForm.date || '');
      fd.append('title', newsForm.title);
      fd.append('description', newsForm.description);
      fd.append('author', newsForm.author || '');

      if (newsImageFile) fd.append('image', newsImageFile);
      else if (currentNews?.imageUrl) fd.append('currentImage', currentNews.imageUrl || '');

      let res: Response;
      if (currentNews) {
        res = await fetch(`${API_BASE}/api/news/${currentNews.id}`, { method: 'PUT', body: fd });
      } else {
        res = await fetch(`${API_BASE}/api/news`, { method: 'POST', body: fd });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      await fetchNews();
      if (currentNews) showToast('News updated', 'success'); else showToast('News created', 'success');
      resetNewsForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving news';
      setError(msg); showToast(msg, 'error');
    } finally { setIsLoading(false); }
  };

  const handleDeleteNews = async (id: number) => {
    if (!window.confirm('Delete this news item?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/news/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchNews();
      showToast('News deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting news';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- STATISTICS ----------
  const fetchStatistics = async () => {
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/statistics`);
      if (!res.ok) throw new Error('Failed to load statistics');
      const data = await res.json();
      setDepartmentStats(data || {
        undergraduates: 0,
        msc: 0,
        phd: 0,
        professors: 0
      });
    } catch (err) { 
      setError(err instanceof Error ? err.message : 'Error fetching statistics'); 
      showToast('Error fetching statistics', 'error');
    } finally { setIsLoading(false); }
  };

  const handleStatisticsSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/statistics`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(departmentStats)
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      
      showToast('Statistics updated successfully', 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving statistics';
      setError(msg); showToast(msg, 'error');
    } finally { setIsLoading(false); }
  };

  // ---------- EVENTS CRUD ----------
  const fetchEvents = async () => {
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/events`);
      if (!res.ok) throw new Error('Failed to load events');
      const data = await res.json();
      setEvents(data || []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Error fetching events'); }
    finally { setIsLoading(false); }
  };

  const resetEventForm = () => {
    setCurrentEvent(null);
    setEventForm({
      type: 'conference',
      title: '',
      date: '',
      time: '',
      location: '',
      description: '',
      status: '',
      category: ''
    });
  };

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsLoading(true); setError('');
    try {
      const payload = {
        type: eventForm.type,
        title: eventForm.title,
        date: eventForm.date,
        description: eventForm.description,
        time: eventForm.type !== 'announcement' ? eventForm.time : null,
        location: eventForm.type !== 'announcement' ? eventForm.location : null,
        status: eventForm.type !== 'announcement' ? eventForm.status : null,
        category: eventForm.type === 'announcement' ? eventForm.category : null,
      };

      let res: Response;
      if (currentEvent) {
        res = await fetch(`${API_BASE}/api/events/${currentEvent.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`${API_BASE}/api/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Operation failed');
      }
      const result = await res.json();
      if (currentEvent) {
        setEvents(prev => prev.map(ev => (ev.id === result.id ? result : ev)));
        showToast('Event updated', 'success');
      } else {
        setEvents(prev => [result, ...prev]);
        showToast('Event created', 'success');
      }
      resetEventForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving event';
      setError(msg); showToast(msg, 'error');
    } finally { setIsLoading(false); }
  };

  const handleEditEvent = (ev: Event) => {
    setCurrentEvent(ev);
    setEventForm({
      type: ev.type,
      title: ev.title || '',
      date: ev.date || '',
      time: ev.time || '',
      location: ev.location || '',
      description: ev.description || '',
      status: ev.status || '',
      category: ev.category || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteEvent = async (id?: number) => {
    if (!id) return;
    if (!window.confirm('Delete this event?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/events/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setEvents(prev => prev.filter(ev => ev.id !== id));
      showToast('Event deleted', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error deleting event';
      setError(msg); showToast(msg, 'error');
    }
  };

  // ---------- helpers ----------
  const staffOptions = staffSimple.map(s => ({ id: s.id, name: s.name }));

  // render UI (kept your layout/markup)
  return (
    <div className={styles.dashboardContainer}>
      
      <div className={styles.sidebar}>
        <div className={styles.sidebarHeader}><h2>Philosophy Department</h2><p>Admin Dashboard</p></div>
        <nav className={styles.sidebarNav}>
          <button className={`${styles.navItem} ${activeTab === 'dashboard' ? styles.active : ''}`} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
          <button className={`${styles.navItem} ${activeTab === 'staff' ? styles.active : ''}`} onClick={() => setActiveTab('staff')}>Staff Profiles</button>
          <button className={`${styles.navItem} ${activeTab === 'lecturers' ? styles.active : ''}`} onClick={() => setActiveTab('lecturers')}>Lecturer Profiles</button>
          <button className={`${styles.navItem} ${activeTab === 'publications' ? styles.active : ''}`} onClick={() => setActiveTab('publications')}>Publications</button>
          <button className={`${styles.navItem} ${activeTab === 'students' ? styles.active : ''}`} onClick={() => setActiveTab('students')}>Students</button>
          <button className={`${styles.navItem} ${activeTab === 'leaders' ? styles.active : ''}`} onClick={() => setActiveTab('leaders')}>Manage Leaders</button>
          <button className={`${styles.navItem} ${activeTab === 'news' ? styles.active : ''}`} onClick={() => setActiveTab('news')}>Manage News</button>
          <button className={`${styles.navItem} ${activeTab === 'statistics' ? styles.active : ''}`} onClick={() => setActiveTab('statistics')}>Statistics</button>
          <button className={`${styles.navItem} ${activeTab === 'events' ? styles.active : ''}`} onClick={() => setActiveTab('events')}>Manage Events</button>
        </nav>
        <div className={styles.sidebarFooter}><Link to="/" className={styles.logoutBtn}>Back to Main Site</Link></div>
      </div>

      <div className={styles.mainContent}>
        <div className={styles.toastWrapper} aria-live="polite" aria-atomic="true">
          {toastMessage && <div className={`${styles.toast} ${toastType === 'success' ? styles.toastSuccess : ''} ${toastType === 'error' ? styles.toastError : ''}`} role="status">{toastMessage}<button className={styles.toastClose} onClick={() => setToastMessage(null)}>×</button></div>}
        </div>

        {activeTab === 'dashboard' && (
          <div><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>Dashboard</h1>
            {/* <p>Welcome to the admin dashboard. Use the sidebar to manage staff, lecturers, leaders, news, publications and students.</p> */}
            <div className={styles.quickStats}>
              <div className={styles.statCard}><strong>{staff.length}</strong><span>Staff</span></div>
              <div className={styles.statCard}><strong>{lecturers.length}</strong><span>Lecturers</span></div>
              <div className={styles.statCard}><strong>{leaders.length}</strong><span>Leaders</span></div>
              <div className={styles.statCard}><strong>{news.length}</strong><span>News</span></div>
              <div className={styles.statCard}><strong>{publications.length}</strong><span>Publications</span></div>
              <div className={styles.statCard}><strong>{students.length}</strong><span>Students</span></div>
              <div className={styles.statCard}><strong>{events.length}</strong><span>Events</span></div>
              <div className={styles.statCard}><strong>{departmentStats.undergraduates + departmentStats.msc + departmentStats.phd}</strong><span>Total Students</span></div>
            </div>
          </div>
        )}

        {/* STAFF tab UI */}
        {activeTab === 'staff' && (
          <div className={styles.staffTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentStaff ? 'Edit Staff Profile' : 'Create Staff Profile'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleStaffSubmit} className={styles.formCard}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Full Name *</label><input value={staffForm.name} onChange={e => setStaffForm(prev => ({ ...prev, name: e.target.value }))} required /></div>
                <div className={styles.formGroup}><label>Title *</label><input value={staffForm.title} onChange={e => setStaffForm(prev => ({ ...prev, title: e.target.value }))} required /></div>
              </div>
              <div className={styles.formGroup}><label>Subtitle/Position</label><input value={staffForm.subtitle} onChange={e => setStaffForm(prev => ({ ...prev, subtitle: e.target.value }))} /></div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Email</label><input type="email" value={staffForm.email} onChange={e => setStaffForm(prev => ({ ...prev, email: e.target.value }))} /></div>
                <div className={styles.formGroup}><label>Office</label><input value={staffForm.office} onChange={e => setStaffForm(prev => ({ ...prev, office: e.target.value }))} /></div>
                <div className={styles.formGroup}><label>Office Hours</label><input value={staffForm.office_hours} onChange={e => setStaffForm(prev => ({ ...prev, office_hours: e.target.value }))} /></div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>H-Index</label><input type="number" value={staffForm.h_index} onChange={e => setStaffForm(prev => ({ ...prev, h_index: parseInt(e.target.value || '0') }))} /></div>
                <div className={styles.formGroup}><label>Citations</label><input type="number" value={staffForm.citations} onChange={e => setStaffForm(prev => ({ ...prev, citations: parseInt(e.target.value || '0') }))} /></div>
                <div className={styles.formGroup}><label>Publications Count</label><input type="number" value={staffForm.publications_count} onChange={e => setStaffForm(prev => ({ ...prev, publications_count: parseInt(e.target.value || '0') }))} /></div>
              </div>
              <div className={styles.formGroup}><label>Tagline</label><textarea value={staffForm.tagline} onChange={e => setStaffForm(prev => ({ ...prev, tagline: e.target.value }))} rows={2}></textarea></div>
              <div className={styles.formGroup}><label>Research Interests (comma separated)</label><textarea value={staffForm.research_interests} onChange={e => setStaffForm(prev => ({ ...prev, research_interests: e.target.value }))} rows={2} placeholder="e.g. African Ethics, Logic"></textarea></div>
              <div className={styles.formGroup}><label>Biography</label><textarea value={staffForm.bio} onChange={e => setStaffForm(prev => ({ ...prev, bio: e.target.value }))} rows={6}></textarea></div>
              <div className={styles.formGroup}>
                <label>Profile Image</label>
                <input type="file" accept="image/*" onChange={handleStaffImageChange} />
                {(staffPreviewUrl || currentStaff?.imageUrl) && (
                  <div className={styles.imagePreview}><img src={staffPreviewUrl || resolveImageUrl(currentStaff?.imageUrl)} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                )}
              </div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentStaff ? 'Updating...' : 'Creating...') : (currentStaff ? 'Update Staff' : 'Create Staff')}</button>
                {currentStaff && <button type="button" className={styles.secondaryBtn} onClick={resetStaffForm}>Cancel</button>}
              </div>
            </form>

            <div className={styles.staffList}>
              <h2>Staff Members</h2>
              {staff.length === 0 && <p>No staff members added yet.</p>}
              {staff.map(s => (
                <div key={s.id} className={styles.staffCard}>
                  <div className={styles.staffImage}><img src={resolveImageUrl(s.imageUrl)} alt={s.name} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                  <div className={styles.staffInfo}>
                    <h4>{s.name}</h4>
                    <p>{s.title}</p>
                    <p className={styles.small}>{s.research_group}</p>
                    <div className={styles.cardActions}>
                      <button onClick={() => handleEditStaff(s)}>Edit</button>
                      <button onClick={() => handleDeleteStaff(s.id)}>Delete</button>
                      <Link to={`/staff/${s.id}`} target="_blank">View Profile</Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PUBLICATIONS tab */}
        {activeTab === 'publications' && (
          <div className={styles.publicationsTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentPublication ? 'Edit Publication' : 'Create Publication'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handlePublicationSubmit} className={styles.formCard}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Staff (link publication to)</label>
                  <select value={publicationForm.staff_id ?? ''} onChange={e => setPublicationForm(prev => ({ ...prev, staff_id: e.target.value ? Number(e.target.value) : null }))} required>
                    <option value="">-- select staff --</option>
                    {staffOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup}><label>Title *</label><input value={publicationForm.title} onChange={e => setPublicationForm(prev => ({ ...prev, title: e.target.value }))} required /></div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Journal</label><input value={publicationForm.journal ?? ''} onChange={e => setPublicationForm(prev => ({ ...prev, journal: e.target.value }))} /></div>
                <div className={styles.formGroup}><label>Year</label><input value={publicationForm.year as any} onChange={e => setPublicationForm(prev => ({ ...prev, year: e.target.value }))} /></div>
              </div>
              <div className={styles.formGroup}><label>Link / DOI</label><input value={publicationForm.link ?? ''} onChange={e => setPublicationForm(prev => ({ ...prev, link: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Description / Abstract</label><textarea value={publicationForm.description ?? ''} onChange={e => setPublicationForm(prev => ({ ...prev, description: e.target.value }))} rows={4}></textarea></div>
              <div className={styles.formGroup}>
                <label>Image (optional)</label>
                <input type="file" accept="image/*" onChange={handlePublicationImageChange} />
                {(publicationPreviewUrl || currentPublication?.imageUrl) && (<div className={styles.imagePreview}><img src={publicationPreviewUrl || resolveImageUrl(currentPublication?.imageUrl)} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>)}
              </div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentPublication ? 'Updating...' : 'Creating...') : (currentPublication ? 'Update Publication' : 'Create Publication')}</button>
                {currentPublication && <button type="button" className={styles.secondaryBtn} onClick={resetPublicationForm}>Cancel</button>}
              </div>
            </form>

            <div className={styles.listSection}>
              <h2>Publications</h2>
              {publications.length === 0 && <p>No publications yet.</p>}
              {publications.map(pub => (
                <div key={pub.id} className={styles.publicationCard}>
                  <div className={styles.pubImage}><img src={resolveImageUrl(pub.imageUrl)} alt={pub.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                  <div className={styles.pubInfo}>
                    <h4>{pub.title}</h4>
                    <p className={styles.small}>{pub.journal} {pub.year ? `• ${pub.year}` : ''}</p>
                    <p className={styles.small}>Staff: {pub.staff_name || (pub as any).staff?.name || '—'}</p>
                    <div className={styles.cardActions}>
                      <button onClick={() => handleEditPublication(pub)}>Edit</button>
                      <button onClick={() => handleDeletePublication(pub.id)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STUDENTS tab */}
        {activeTab === 'students' && (
          <div className={styles.studentsTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentStudent ? 'Edit Student' : 'Add Student'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleStudentSubmit} className={styles.formCard}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Supervisor (staff)</label>
                  <select value={studentForm.staff_id ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, staff_id: e.target.value ? Number(e.target.value) : null }))} required>
                    <option value="">-- select staff --</option>
                    {staffOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup}><label>Full Name *</label><input value={studentForm.name} onChange={e => setStudentForm(prev => ({ ...prev, name: e.target.value }))} required /></div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Program</label><input value={studentForm.program ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, program: e.target.value }))} /></div>
                <div className={styles.formGroup}><label>Degree Type</label>
                  <select value={studentForm.degree_type} onChange={e => setStudentForm(prev => ({ ...prev, degree_type: e.target.value as any }))}>
                    <option value="PhD">PhD</option>
                    <option value="MSc">MSc</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Status</label>
                  <select value={studentForm.status} onChange={e => setStudentForm(prev => ({ ...prev, status: e.target.value as any }))}>
                    <option value="candidate">Candidate</option>
                    <option value="completed">Completed</option>
                    <option value="alumni">Alumni</option>
                    <option value="withdrawn">Withdrawn</option>
                  </select>
                </div>
                <div className={styles.formGroup}><label>Email</label><input value={studentForm.email ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, email: e.target.value }))} /></div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}><label>Started Year</label><input type="number" value={studentForm.started_year ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, started_year: e.target.value ? Number(e.target.value) : null }))} /></div>
                <div className={styles.formGroup}><label>Graduated Year</label><input type="number" value={studentForm.graduated_year ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, graduated_year: e.target.value ? Number(e.target.value) : null }))} /></div>
              </div>

              <div className={styles.formGroup}><label>Thesis Title</label><textarea value={studentForm.thesis_title ?? ''} onChange={e => setStudentForm(prev => ({ ...prev, thesis_title: e.target.value }))} rows={3}></textarea></div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentStudent ? 'Updating...' : 'Creating...') : (currentStudent ? 'Update Student' : 'Create Student')}</button>
                {currentStudent && <button type="button" className={styles.secondaryBtn} onClick={resetStudentForm}>Cancel</button>}
              </div>
            </form>

            <div className={styles.listSection}>
              <h2>Students</h2>
              {students.length === 0 && <p>No students yet.</p>}
              <div className={styles.studentsGrid}>
                {students.map(s => (
                  <div key={s.id} className={styles.studentCard}>
                    <div className={styles.studentAvatar}>{(s.name || 'U').slice(0,1)}</div>
                    <div className={styles.studentInfo}>
                      <h4>{s.name}</h4>
                      <p className={styles.small}>{s.program} • {s.degree_type}</p>
                      <p className={styles.small}>Supervisor: {s.supervisor_name || '—'}</p>
                      <div className={styles.cardActions}>
                        <button onClick={() => handleEditStudent(s)}>Edit</button>
                        <button onClick={() => handleDeleteStudent(s.id)}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LECTURERS tab (form + list) */}
        {activeTab === 'lecturers' && (
          <div className={styles.lecturersTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentLecturer ? 'Edit Lecturer' : 'Create Lecturer Profile'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}

            <form onSubmit={handleLecturerSubmit} className={styles.formCard}>
              <div className={styles.formGroup}><label>Full Name *</label><input value={lecturerForm.name} onChange={e => setLecturerForm(prev => ({ ...prev, name: e.target.value }))} required /></div>
              <div className={styles.formGroup}><label>Subtitle</label><input value={lecturerForm.subtitle} onChange={e => setLecturerForm(prev => ({ ...prev, subtitle: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Email</label><input type="email" value={lecturerForm.email} onChange={e => setLecturerForm(prev => ({ ...prev, email: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Phone</label><input value={lecturerForm.phone} onChange={e => setLecturerForm(prev => ({ ...prev, phone: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Office</label><input value={lecturerForm.office} onChange={e => setLecturerForm(prev => ({ ...prev, office: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Research Interests (comma separated)</label><input value={lecturerForm.research_interests} onChange={e => setLecturerForm(prev => ({ ...prev, research_interests: e.target.value }))} placeholder="e.g. Ethics, Metaphysics" /></div>
              <div className={styles.formGroup}><label>Biography</label><textarea value={lecturerForm.bio} onChange={e => setLecturerForm(prev => ({ ...prev, bio: e.target.value }))} rows={6}></textarea></div>
              <div className={styles.formGroup}>
                <label>Publications (temporary local list)</label>
                <div className={styles.publicationsList}>
                  {lecturerPublications.map((p, idx) => (
                    <div key={p.id || idx} className={styles.pubRow}>
                      <input placeholder="Title" value={p.title ?? ''} onChange={e => { const copy = [...lecturerPublications]; copy[idx] = { ...copy[idx], title: e.target.value }; setLecturerPublications(copy); }} />
                      <input placeholder="Journal" value={p.journal ?? ''} onChange={e => { const copy = [...lecturerPublications]; copy[idx] = { ...copy[idx], journal: e.target.value }; setLecturerPublications(copy); }} />
                      <input placeholder="Year" value={p.year as any ?? ''} onChange={e => { const copy = [...lecturerPublications]; copy[idx] = { ...copy[idx], year: e.target.value as any }; setLecturerPublications(copy); }} />
                      <input placeholder="URL" value={p.link ?? ''} onChange={e => { const copy = [...lecturerPublications]; copy[idx] = { ...copy[idx], link: e.target.value }; setLecturerPublications(copy); }} />
                      <button type="button" onClick={() => setLecturerPublications(prev => prev.filter((_, i) => i !== idx))}>Remove</button>
                    </div>
                  ))}
                  <div><button type="button" onClick={() => setLecturerPublications(prev => ([...prev, { id: Date.now().toString(), title: '', journal: '', year: '', link: '' }]))}>+ Add Publication</button></div>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Profile Image</label>
                <input type="file" accept="image/*" onChange={handleLecturerImageChange} />
                {(lecturerPreviewUrl || currentLecturer?.imageUrl) && (
                  <div className={styles.imagePreview}><img src={lecturerPreviewUrl || resolveImageUrl(currentLecturer?.imageUrl)} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                )}
              </div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentLecturer ? 'Updating...' : 'Creating...') : (currentLecturer ? 'Update Lecturer' : 'Create Lecturer')}</button>
                <button type="button" className={styles.secondaryBtn} onClick={resetLecturerForm}>Reset</button>
              </div>
            </form>

            <div className={styles.lecturersList}>
              <h2>Lecturers</h2>
              {lecturers.length === 0 && <p>No lecturers added yet.</p>}
              {lecturers.map(l => (
                <div key={l.id} className={styles.lecturerCard}>
                  <div className={styles.lecturerImage}><img src={resolveImageUrl(l.imageUrl)} alt={l.name} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                  <div className={styles.lecturerInfo}>
                    <h4>{l.name}</h4>
                    <p className={styles.small}>{l.subtitle}</p>
                    <div className={styles.cardActions}>
                      <button onClick={() => { setCurrentLecturer(l); setLecturerForm({ name: l.name || '', subtitle: l.subtitle || '', bio: l.bio || '', email: l.email || '', phone: l.phone || '', office: l.office || '', research_interests: (l.research_interests || []).join(', ') }); setLecturerPublications(l.publications || []); }}>Edit</button>
                      <button onClick={() => handleDeleteLecturer(l.id)}>Delete</button>
                      <button onClick={() => { setSelectedLecturer(l); setShowLecturerDetails(true); }}>Details</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Lecturer details modal */}
            {showLecturerDetails && selectedLecturer && (
              <div className={styles.modalBackdrop} role="dialog" aria-modal>
                <div className={styles.modal}>
                  <button className={styles.modalClose} onClick={() => setShowLecturerDetails(false)}>×</button>
                  <div className={styles.modalBody}>
                    <div className={styles.modalHeader}>
                      <img className={styles.modalAvatar} src={resolveImageUrl(selectedLecturer.imageUrl)} alt={selectedLecturer.name} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} />
                      <div><h3>{selectedLecturer.name}</h3><p className={styles.small}>{selectedLecturer.subtitle}</p><p className={styles.small}>{selectedLecturer.email}{selectedLecturer.phone ? ` • ${selectedLecturer.phone}` : ''}</p></div>
                    </div>
                    <div className={styles.modalSection}><h4>Research interests</h4><p>{(selectedLecturer.research_interests || []).join(', ') || '—'}</p></div>
                    <div className={styles.modalSection}><h4>Biography</h4><p>{selectedLecturer.bio || '—'}</p></div>
                    <div className={styles.modalSection}><h4>Publications</h4>
                      {selectedLecturer.publications && selectedLecturer.publications.length > 0 ? (
                        <ul className={styles.pubList}>
                          {selectedLecturer.publications.map((p, i) => (
                            <li key={i}><strong>{p.title}</strong>{p.journal ? ` — ${p.journal}` : ''}{p.year ? ` (${p.year})` : ''}{p.link ? ` • ` : ''}{p.link ? <a href={p.link} target="_blank" rel="noreferrer">link</a> : null}</li>
                          ))}
                        </ul>
                      ) : <p>No publications listed.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* LEADERS tab */}
        {activeTab === 'leaders' && (
          <div className={styles.leadersTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentLeader ? 'Edit Leader' : 'Create New Leader'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleLeaderSubmit} className={styles.formCard}>
              <div className={styles.formGroup}><label>Leader Type *</label>
                <select value={leaderForm.type} onChange={e => setLeaderForm(prev => ({ ...prev, type: e.target.value }))} required>
                  <option value="past_hod">Past Head of Department</option>
                  <option value="university">University Leadership</option>
                  <option value="faculty">Faculty Leadership</option>
                  <option value="department">Departmental Leadership</option>
                </select>
              </div>
              <div className={styles.formGroup}><label>Full Name *</label><input value={leaderForm.name} onChange={e => setLeaderForm(prev => ({ ...prev, name: e.target.value }))} required /></div>
              <div className={styles.formGroup}><label>Title *</label><input value={leaderForm.title} onChange={e => setLeaderForm(prev => ({ ...prev, title: e.target.value }))} required /></div>
              <div className={styles.formGroup}><label>Department</label><input value={leaderForm.department} onChange={e => setLeaderForm(prev => ({ ...prev, department: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Biography</label><textarea value={leaderForm.bio} onChange={e => setLeaderForm(prev => ({ ...prev, bio: e.target.value }))} rows={6}></textarea></div>

              {/* Added image upload & preview for Leaders */}
              <div className={styles.formGroup}>
                <label>Image (optional)</label>
                <input type="file" accept="image/*" onChange={handleLeaderImageChange} />
                {(leaderPreviewUrl || currentLeader?.imageUrl) && (
                  <div className={styles.imagePreview}><img src={leaderPreviewUrl || resolveImageUrl(currentLeader?.imageUrl)} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                )}
              </div>

              <div className={styles.formActions}><button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentLeader ? 'Updating...' : 'Creating...') : (currentLeader ? 'Update Leader' : 'Create Leader')}</button></div>
            </form>

            <div className={styles.leadersManagement}>
              <h2>Leadership Sections</h2>
              <div className={styles.leaderSections}>
                {['past_hod', 'university', 'faculty', 'department'].map(type => (
                  <div key={type} className={styles.leaderSection}>
                    <h3>{type}</h3>
                    <div className={styles.leadersGrid}>
                      {leaders.filter(l => l.type === type).map(leader => (
                        <div key={leader.id} className={styles.leaderCard}>
                          <div className={styles.leaderImageContainer}>{leader.imageUrl ? <img src={resolveImageUrl(leader.imageUrl)} alt={leader.name} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /> : <div className={styles.leaderPlaceholder}>No image</div>}</div>
                          <div className={styles.leaderInfo}><h4>{leader.name}</h4><p className={styles.small}>{leader.title}</p><div className={styles.leaderActions}><button onClick={() => { setCurrentLeader(leader); setLeaderForm({ type: leader.type, name: leader.name, title: leader.title, department: leader.department || '', bio: leader.bio || '' }); setLeaderPreviewUrl(null); }}>Edit</button><button onClick={() => handleDeleteLeader(leader.id)}>Delete</button></div></div>
                        </div>
                      ))}
                      {leaders.filter(l => l.type === type).length === 0 && <p className={styles.small}>No items</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* NEWS tab */}
        {activeTab === 'news' && (
          <div className={styles.newsTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentNews ? 'Edit News' : 'Create News Item'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleNewsSubmit} className={styles.formCard}>
              <div className={styles.formGroup}><label>Tag</label><input value={newsForm.tag} onChange={e => setNewsForm(prev => ({ ...prev, tag: e.target.value }))} placeholder="Symposium, Research" /></div>
              <div className={styles.formGroup}><label>Date</label><input value={newsForm.date} onChange={e => setNewsForm(prev => ({ ...prev, date: e.target.value }))} placeholder="October 15, 2025" /></div>
              <div className={styles.formGroup}><label>Title *</label><input value={newsForm.title} onChange={e => setNewsForm(prev => ({ ...prev, title: e.target.value }))} required /></div>
              <div className={styles.formGroup}><label>Author</label><input value={newsForm.author} onChange={e => setNewsForm(prev => ({ ...prev, author: e.target.value }))} /></div>
              <div className={styles.formGroup}><label>Description *</label><textarea value={newsForm.description} onChange={e => setNewsForm(prev => ({ ...prev, description: e.target.value }))} rows={8} required></textarea></div>

              {/* Added image upload & preview for News */}
              <div className={styles.formGroup}>
                <label>Image (optional)</label>
                <input type="file" accept="image/*" onChange={handleNewsImageChange} />
                {(newsPreviewUrl || currentNews?.imageUrl) && (
                  <div className={styles.imagePreview}><img src={newsPreviewUrl || resolveImageUrl(currentNews?.imageUrl)} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                )}
              </div>

              <div className={styles.formActions}><button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentNews ? 'Updating...' : 'Creating...') : (currentNews ? 'Update News' : 'Create News')}</button></div>
            </form>

            <div className={styles.newsList}>
              <h2>Existing News</h2>
              {news.length === 0 && <p>No news items yet.</p>}
              {news.map(n => (
                <div key={n.id} className={styles.newsCardAdmin}>
                  <div className={styles.newsImageSmall}><img src={resolveImageUrl(n.imageUrl)} alt={n.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }} /></div>
                  <div className={styles.newsInfo}><h4>{n.title}</h4><p className={styles.newsMeta}>{n.date} • {n.author}</p><div className={styles.cardActions}><button onClick={() => { setCurrentNews(n); setNewsForm({ tag: n.tag || '', date: n.date || '', title: n.title || '', description: n.description || '', author: n.author || '' }); setNewsPreviewUrl(null); }}>Edit</button><button onClick={() => handleDeleteNews(n.id)}>Delete</button></div></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STATISTICS tab */}
        {activeTab === 'statistics' && (
          <div className={styles.statisticsTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>Department Statistics</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleStatisticsSubmit} className={styles.formCard}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Undergraduate Students</label>
                  <input 
                    type="number" 
                    value={departmentStats.undergraduates} 
                    onChange={e => setDepartmentStats(prev => ({ ...prev, undergraduates: parseInt(e.target.value) || 0 }))} 
                    min="0"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>MSc Students</label>
                  <input 
                    type="number" 
                    value={departmentStats.msc} 
                    onChange={e => setDepartmentStats(prev => ({ ...prev, msc: parseInt(e.target.value) || 0 }))} 
                    min="0"
                  />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>PhD Students</label>
                  <input 
                    type="number" 
                    value={departmentStats.phd} 
                    onChange={e => setDepartmentStats(prev => ({ ...prev, phd: parseInt(e.target.value) || 0 }))} 
                    min="0"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Professors</label>
                  <input 
                    type="number" 
                    value={departmentStats.professors} 
                    onChange={e => setDepartmentStats(prev => ({ ...prev, professors: parseInt(e.target.value) || 0 }))} 
                    min="0"
                  />
                </div>
              </div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update Statistics'}
                </button>
              </div>
            </form>

            <div className={styles.statsPreview}>
              <h2>Statistics Preview</h2>
              <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                  <h3>Undergraduate Students</h3>
                  <p className={styles.statNumber}>{departmentStats.undergraduates}</p>
                </div>
                <div className={styles.statItem}>
                  <h3>MSc Students</h3>
                  <p className={styles.statNumber}>{departmentStats.msc}</p>
                </div>
                <div className={styles.statItem}>
                  <h3>PhD Students</h3>
                  <p className={styles.statNumber}>{departmentStats.phd}</p>
                </div>
                <div className={styles.statItem}>
                  <h3>Professors</h3>
                  <p className={styles.statNumber}>{departmentStats.professors}</p>
                </div>
                <div className={styles.statItem}>
                  <h3>Total Students</h3>
                  <p className={styles.statNumber}>{departmentStats.undergraduates + departmentStats.msc + departmentStats.phd}</p>
                </div>
                <div className={styles.statItem}>
                  <h3>Student-to-Professor Ratio</h3>
                  <p className={styles.statNumber}>
                    {departmentStats.professors > 0 
                      ? Math.round((departmentStats.undergraduates + departmentStats.msc + departmentStats.phd) / departmentStats.professors)
                      : 0
                    }:1
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVENTS tab */}
        {activeTab === 'events' && (
          <div className={styles.eventsTab}><br/>  <br/>  <br/>
            <h1 className={styles.pageTitle}>{currentEvent ? 'Edit Event' : 'Create Event'}</h1>
            {error && <div className={styles.errorAlert}>{error}</div>}
            <form onSubmit={handleEventSubmit} className={styles.formCard}>
              <div className={styles.formGroup}>
                <label>Type *</label>
                <select value={eventForm.type} onChange={e => setEventForm(prev => ({ ...prev, type: e.target.value as any }))} required>
                  <option value="conference">Conference</option>
                  <option value="workshop">Workshop</option>
                  <option value="fair">Fair</option>
                  <option value="announcement">Announcement</option>
                </select>
              </div>
              <div className={styles.formGroup}><label>Title *</label><input value={eventForm.title} onChange={e => setEventForm(prev => ({ ...prev, title: e.target.value }))} required /></div>
              <div className={styles.formGroup}><label>Date (YYYY-MM-DD) *</label><input type="date" value={eventForm.date} onChange={e => setEventForm(prev => ({ ...prev, date: e.target.value }))} required /></div>
              {eventForm.type !== 'announcement' && (
                <>
                  <div className={styles.formGroup}><label>Time</label><input value={eventForm.time} onChange={e => setEventForm(prev => ({ ...prev, time: e.target.value }))} /></div>
                  <div className={styles.formGroup}><label>Location</label><input value={eventForm.location} onChange={e => setEventForm(prev => ({ ...prev, location: e.target.value }))} /></div>
                  <div className={styles.formGroup}><label>Status</label><input value={eventForm.status} onChange={e => setEventForm(prev => ({ ...prev, status: e.target.value }))} /></div>
                </>
              )}
              {eventForm.type === 'announcement' && (
                <div className={styles.formGroup}><label>Category</label><input value={eventForm.category} onChange={e => setEventForm(prev => ({ ...prev, category: e.target.value }))} /></div>
              )}
              <div className={styles.formGroup}><label>Description *</label><textarea value={eventForm.description} onChange={e => setEventForm(prev => ({ ...prev, description: e.target.value }))} rows={6} required></textarea></div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>{isLoading ? (currentEvent ? 'Updating...' : 'Creating...') : (currentEvent ? 'Update Event' : 'Create Event')}</button>
                {currentEvent && <button type="button" className={styles.secondaryBtn} onClick={resetEventForm}>Cancel</button>}
              </div>
            </form>

            <div className={styles.listSection}>
              <h2>Events</h2>
              {events.length === 0 && <p>No events yet.</p>}
              {events.map(ev => (
                <div key={ev.id} className={styles.eventCard}>
                  <div className={styles.eventInfo}>
                    <h4>{ev.title} ({ev.type})</h4>
                    <p className={styles.small}>Date: {ev.date}</p>
                    {ev.type !== 'announcement' && (
                      <>
                        <p className={styles.small}>Time: {ev.time || '—'}</p>
                        <p className={styles.small}>Location: {ev.location || '—'}</p>
                        <p className={styles.small}>Status: {ev.status || '—'}</p>
                      </>
                    )}
                    {ev.type === 'announcement' && (
                      <p className={styles.small}>Category: {ev.category || '—'}</p>
                    )}
                    <p>{ev.description.substring(0, 100)}...</p>
                    <div className={styles.cardActions}>
                      <button onClick={() => handleEditEvent(ev)}>Edit</button>
                      <button onClick={() => handleDeleteEvent(ev.id)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminPage;