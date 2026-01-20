const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// ============================================
// CONFIGURATION (updated to use philo_user)
// ============================================
const PORT = 5000;
const JWT_SECRET = 'philosophy-department-admin-secret-key-2025-change-in-production';
const DB_CONFIG = {
  host: 'localhost',
  user: 'philo_user',       // <-- updated to the user you created
  password: 'rocketpower',  // <-- keep this in sync with what you set in MySQL
  database: 'philosophy'
};

// Allowed origins for CORS
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:8080',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000'
];

// ============================================
// MIDDLEWARE SETUP
// ============================================
app.use(cors({
  origin: function(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// FILE UPLOAD SETUP
// ============================================
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { 
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Error: Only image files (jpeg, jpg, png, gif, webp) are allowed!'));
    }
  }
});

app.use('/uploads', express.static(UPLOADS_DIR));

// ============================================
// DATABASE CONNECTION POOL
// ============================================
const pool = mysql.createPool({
  ...DB_CONFIG,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000
});

// ============================================
// DATABASE INITIALIZATION
// ============================================
async function initializeDatabase() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Create staff table with phone and website columns
    await connection.query(`
      CREATE TABLE IF NOT EXISTS staff (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        title VARCHAR(255),
        subtitle VARCHAR(255),
        bio TEXT,
        email VARCHAR(255),
        phone VARCHAR(50),
        website VARCHAR(500),
        office VARCHAR(255),
        office_hours VARCHAR(255),
        research_group VARCHAR(255),
        h_index INT DEFAULT 0,
        citations INT DEFAULT 0,
        publications_count INT DEFAULT 0,
        tagline TEXT,
        research_interests TEXT,
        imageUrl VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create lecturers table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS lecturers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        subtitle VARCHAR(255),
        bio TEXT,
        email VARCHAR(255),
        phone VARCHAR(50),
        office VARCHAR(255),
        research_interests TEXT,
        publications JSON,
        imageUrl VARCHAR(500),
        website VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create leaders table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS leaders (
        id INT PRIMARY KEY AUTO_INCREMENT,
        type ENUM('past_hod', 'university', 'faculty', 'department') NOT NULL,
        name VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        department VARCHAR(255),
        bio TEXT,
        imageUrl VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create news table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS news (
        id INT PRIMARY KEY AUTO_INCREMENT,
        tag VARCHAR(100),
        date VARCHAR(100),
        title VARCHAR(500) NOT NULL,
        description TEXT NOT NULL,
        author VARCHAR(255),
        imageUrl VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create publications table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS publications (
        id INT PRIMARY KEY AUTO_INCREMENT,
        staff_id INT,
        staff_name VARCHAR(255),
        title VARCHAR(500) NOT NULL,
        journal VARCHAR(500),
        year VARCHAR(10),
        link VARCHAR(500),
        description TEXT,
        imageUrl VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create students table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT PRIMARY KEY AUTO_INCREMENT,
        staff_id INT,
        supervisor_name VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        program VARCHAR(255),
        degree_type ENUM('PhD', 'MSc') DEFAULT 'PhD',
        status ENUM('candidate', 'completed', 'alumni', 'withdrawn') DEFAULT 'candidate',
        email VARCHAR(255),
        started_year INT,
        graduated_year INT,
        thesis_title TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create statistics table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS statistics (
        id INT PRIMARY KEY AUTO_INCREMENT,
        undergraduates INT DEFAULT 0,
        msc INT DEFAULT 0,
        phd INT DEFAULT 0,
        professors INT DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create events table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS events (
        id INT PRIMARY KEY AUTO_INCREMENT,
        type ENUM('conference', 'workshop', 'fair', 'announcement') NOT NULL,
        title VARCHAR(500) NOT NULL,
        date DATE NOT NULL,
        time VARCHAR(50),
        location VARCHAR(500),
        description TEXT NOT NULL,
        status VARCHAR(100),
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create admin users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        full_name VARCHAR(255),
        role ENUM('admin', 'editor') DEFAULT 'editor',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create research_focuses table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS research_focuses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        icon VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create research_groups table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS research_groups (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        leader VARCHAR(255),
        members INT DEFAULT 0,
        link VARCHAR(500),
        icon VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create grants table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS grants (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(500) NOT NULL,
        organization VARCHAR(255),
        period VARCHAR(100),
        status ENUM('active', 'completed') DEFAULT 'active',
        amount VARCHAR(100),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create innovations table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS innovations (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(500) NOT NULL,
        author VARCHAR(255),
        date VARCHAR(100),
        excerpt TEXT,
        icon VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Create partners table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS partners (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        logoUrl VARCHAR(500),
        description TEXT,
        stats JSON,
        link VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Initialize statistics
    const [statsRows] = await connection.query('SELECT * FROM statistics LIMIT 1');
    if (statsRows.length === 0) {
      await connection.query(`
        INSERT INTO statistics (undergraduates, msc, phd, professors) 
        VALUES (0, 0, 0, 0)
      `);
    }

    // Create default admin user (kept for compatibility; not required for access)
    const [adminUsers] = await connection.query('SELECT * FROM admin_users WHERE username = ?', ['admin']);
    if (adminUsers.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT INTO admin_users (username, password_hash, email, full_name, role) VALUES (?, ?, ?, ?, ?)',
        ['admin', hashedPassword, 'admin@department.edu', 'Administrator', 'admin']
      );
    }

    console.log('Database initialization completed.');
  } catch (error) {
    console.error('Error initializing database:', error.message);
  } finally {
    if (connection) connection.release();
  }
}

initializeDatabase();

// ============================================
// HELPER FUNCTIONS
// ============================================
function handleDatabaseError(error, res) {
  console.error('Database error:', error);
  if (error && error.code === 'ECONNREFUSED') {
    return res.status(503).json({ 
      error: 'Database connection failed. Please check if MySQL is running.',
      details: error.message 
    });
  }
  return res.status(500).json({ 
    error: 'Internal server error',
    details: error.message 
  });
}

function deleteFile(filePath) {
  if (filePath && !filePath.startsWith('http')) {
    // normalize path to ensure we remove the leading slash if present
    const normalized = filePath.startsWith('/') ? filePath.slice(1) : filePath;
    const fullPath = path.join(__dirname, normalized);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        console.error('Error deleting file:', err.message);
      }
    }
  }
}

// Helper function to safely parse JSON
function safeJsonParse(jsonString) {
  try {
    if (jsonString && typeof jsonString === 'string' && jsonString.trim() !== '') {
      return JSON.parse(jsonString);
    }
  } catch (error) {
    console.warn('Failed to parse JSON:', jsonString, error.message);
  }
  return [];
}

// ============================================
// AUTHENTICATION (DISABLED)
// ============================================
// Previously we validated JWTs here. The user requested no-login behavior,
// so this middleware is now a no-op — it allows all requests through.
const authenticateToken = (req, res, next) => {
  // Authentication disabled; allow all requests
  return next();
};

// NOTE: admin login route remains available (optional), but it is not required
// for any protected endpoint because authenticateToken is a no-op.

// ============================================
// AUTHENTICATION ROUTES (optional)
// ============================================
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const [users] = await pool.query(
      'SELECT * FROM admin_users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        role: user.role,
        email: user.email
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// PUBLIC ROUTES
// ============================================

// Staff Routes
app.get('/api/staff', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM staff ORDER BY name ASC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/staff/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/staff/simple', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM staff ORDER BY name ASC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// News Routes
app.get('/api/news', async (req, res) => {
  try {
    const { tag, limit } = req.query;
    let query = 'SELECT * FROM news';
    const params = [];

    if (tag) {
      query += ' WHERE tag = ?';
      params.push(tag);
    }

    query += ' ORDER BY date DESC, created_at DESC';

    if (limit && !isNaN(parseInt(limit))) {
      query += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/news/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM news WHERE id = ?', [req.params.id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'News item not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Publications Routes
app.get('/api/publications', async (req, res) => {
  try {
    const { limit, journal } = req.query;
    let query = `
      SELECT p.*, s.name as staff_name 
      FROM publications p
      LEFT JOIN staff s ON p.staff_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (journal) {
      query += ' AND p.journal = ?';
      params.push(journal);
    }

    query += ' ORDER BY p.year DESC, p.title ASC';

    if (limit && !isNaN(parseInt(limit))) {
      query += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/publications/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, s.name as staff_name 
      FROM publications p
      LEFT JOIN staff s ON p.staff_id = s.id
      WHERE p.id = ?
    `, [req.params.id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Publication not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Research Routes
app.get('/api/research/focuses', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM research_focuses ORDER BY id ASC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/research/groups', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM research_groups ORDER BY id ASC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/research/grants', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM grants ORDER BY FIELD(status, "active", "completed"), period DESC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Leaders Routes
app.get('/api/leaders', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM leaders ORDER BY type, name ASC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/leaders/department', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM leaders WHERE type = ? ORDER BY name ASC', ['department']);
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Lecturers Routes - FIXED JSON PARSING
app.get('/api/lecturers', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM lecturers ORDER BY name ASC');
    const parsedRows = rows.map(row => ({
      ...row,
      publications: safeJsonParse(row.publications)
    }));
    res.json(parsedRows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.get('/api/lecturers/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM lecturers WHERE id = ?', [req.params.id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Lecturer not found' });
    }
    
    const lecturer = rows[0];
    lecturer.publications = safeJsonParse(lecturer.publications);
    res.json(lecturer);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Students Routes
app.get('/api/students', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.*, st.name as supervisor_name 
      FROM students s
      LEFT JOIN staff st ON s.staff_id = st.id
      ORDER BY s.name ASC
    `);
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Statistics Route
app.get('/api/statistics', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM statistics LIMIT 1');
    
    if (rows.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO statistics (undergraduates, msc, phd, professors) VALUES (0, 0, 0, 0)'
      );
      const [newStats] = await pool.query('SELECT * FROM statistics WHERE id = ?', [result.insertId]);
      return res.json(newStats[0]);
    }
    
    res.json(rows[0]);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Events Route
app.get('/api/events', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM events ORDER BY date DESC, id DESC');
    res.json(rows);
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Homepage Data (Combined)
app.get('/api/homepage-data', async (req, res) => {
  try {
    const [
      leaders,
      news,
      statistics,
      publications
    ] = await Promise.all([
      pool.query('SELECT * FROM leaders WHERE type = ? ORDER BY name ASC', ['department']),
      pool.query('SELECT * FROM news ORDER BY date DESC, id DESC LIMIT 6'),
      pool.query('SELECT * FROM statistics LIMIT 1'),
      pool.query('SELECT p.*, s.name as staff_name FROM publications p LEFT JOIN staff s ON p.staff_id = s.id ORDER BY p.year DESC, p.title ASC LIMIT 4')
    ]);

    res.json({
      leaders: leaders[0],
      news: news[0],
      statistics: statistics[0][0] || { undergraduates: 0, msc: 0, phd: 0, professors: 0 },
      publications: publications[0]
    });
  } catch (error) {
    res.json({
      leaders: [],
      news: [],
      statistics: { undergraduates: 0, msc: 0, phd: 0, professors: 0 },
      publications: []
    });
  }
});

// ============================================
// PROTECTED ROUTES (NOW OPEN - NO AUTH REQUIRED)
// ============================================

// Staff CRUD (Updated with phone and website)
app.post('/api/staff', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      name, title, subtitle, bio, email, phone, website, office,
      office_hours, research_group, h_index, citations,
      publications_count, tagline, research_interests
    } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO staff (
        name, title, subtitle, bio, email, phone, website, office, office_hours,
        research_group, h_index, citations, publications_count,
        tagline, research_interests, imageUrl
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, title, subtitle, bio, email, phone, website, office, office_hours,
        research_group, parseInt(h_index) || 0, parseInt(citations) || 0,
        parseInt(publications_count) || 0, tagline, research_interests, imageUrl
      ]
    );

    const [newStaff] = await pool.query('SELECT * FROM staff WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Staff member created successfully',
      data: newStaff[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/staff/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      name, title, subtitle, bio, email, phone, website, office,
      office_hours, research_group, h_index, citations,
      publications_count, tagline, research_interests
    } = req.body;

    // Check if staff exists
    const [existing] = await pool.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }

    // Use new image or keep existing
    let imageUrl = existing[0].imageUrl;
    if (req.file) {
      if (existing[0].imageUrl) {
        deleteFile(existing[0].imageUrl);
      }
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.currentImage) {
      imageUrl = req.body.currentImage;
    }

    await pool.query(
      `UPDATE staff SET
        name = ?, title = ?, subtitle = ?, bio = ?, email = ?, phone = ?, website = ?, office = ?,
        office_hours = ?, research_group = ?, h_index = ?, citations = ?,
        publications_count = ?, tagline = ?, research_interests = ?, imageUrl = ?
      WHERE id = ?`,
      [
        name, title, subtitle, bio, email, phone, website, office, office_hours,
        research_group, parseInt(h_index) || 0, parseInt(citations) || 0,
        parseInt(publications_count) || 0, tagline, research_interests,
        imageUrl, req.params.id
      ]
    );

    const [updatedStaff] = await pool.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'Staff member updated successfully',
      data: updatedStaff[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/staff/:id', authenticateToken, async (req, res) => {
  try {
    const [staff] = await pool.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    
    if (staff.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }

    if (staff[0].imageUrl) {
      deleteFile(staff[0].imageUrl);
    }

    await pool.query('DELETE FROM staff WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Staff member deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// LECTURERS CRUD (MISSING ENDPOINTS ADDED)
// ============================================
app.post('/api/lecturers', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      name, subtitle, bio, email, phone, office, research_interests, publications
    } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    
    // Parse publications if provided
    let publicationsJson = null;
    if (publications && publications.trim() !== '') {
      try {
        publicationsJson = JSON.stringify(JSON.parse(publications));
      } catch (e) {
        console.warn('Failed to parse publications JSON:', e.message);
        publicationsJson = JSON.stringify([]);
      }
    } else {
      publicationsJson = JSON.stringify([]);
    }

    const [result] = await pool.query(
      `INSERT INTO lecturers (
        name, subtitle, bio, email, phone, office, research_interests, publications, imageUrl
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, subtitle || null, bio || null, email || null, phone || null, 
        office || null, research_interests || null, publicationsJson, imageUrl
      ]
    );

    const [newLecturer] = await pool.query('SELECT * FROM lecturers WHERE id = ?', [result.insertId]);
    const lecturer = newLecturer[0];
    lecturer.publications = safeJsonParse(lecturer.publications);
    
    res.status(201).json({
      success: true,
      message: 'Lecturer created successfully',
      data: lecturer
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/lecturers/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      name, subtitle, bio, email, phone, office, research_interests, publications
    } = req.body;

    // Check if lecturer exists
    const [existing] = await pool.query('SELECT * FROM lecturers WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Lecturer not found' });
    }

    // Use new image or keep existing
    let imageUrl = existing[0].imageUrl;
    if (req.file) {
      if (existing[0].imageUrl) {
        deleteFile(existing[0].imageUrl);
      }
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.currentImage) {
      imageUrl = req.body.currentImage;
    }

    // Parse publications if provided
    let publicationsJson = null;
    if (publications && publications.trim() !== '') {
      try {
        publicationsJson = JSON.stringify(JSON.parse(publications));
      } catch (e) {
        console.warn('Failed to parse publications JSON:', e.message);
        publicationsJson = JSON.stringify([]);
      }
    } else {
      publicationsJson = JSON.stringify([]);
    }

    await pool.query(
      `UPDATE lecturers SET
        name = ?, subtitle = ?, bio = ?, email = ?, phone = ?, office = ?,
        research_interests = ?, publications = ?, imageUrl = ?
      WHERE id = ?`,
      [
        name, subtitle || null, bio || null, email || null, phone || null, 
        office || null, research_interests || null, publicationsJson, imageUrl, req.params.id
      ]
    );

    const [updatedLecturer] = await pool.query('SELECT * FROM lecturers WHERE id = ?', [req.params.id]);
    const lecturer = updatedLecturer[0];
    lecturer.publications = safeJsonParse(lecturer.publications);
    
    res.json({
      success: true,
      message: 'Lecturer updated successfully',
      data: lecturer
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/lecturers/:id', authenticateToken, async (req, res) => {
  try {
    const [lecturer] = await pool.query('SELECT * FROM lecturers WHERE id = ?', [req.params.id]);
    
    if (lecturer.length === 0) {
      return res.status(404).json({ error: 'Lecturer not found' });
    }

    if (lecturer[0].imageUrl) {
      deleteFile(lecturer[0].imageUrl);
    }

    await pool.query('DELETE FROM lecturers WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Lecturer deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// LEADERS CRUD (MISSING ENDPOINTS ADDED)
// ============================================
app.post('/api/leaders', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      type, name, title, department, bio
    } = req.body;
    
    if (!type || !name || !title) {
      return res.status(400).json({ error: 'Type, name, and title are required' });
    }
    
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO leaders (
        type, name, title, department, bio, imageUrl
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        type, name, title, department || null, bio || null, imageUrl
      ]
    );

    const [newLeader] = await pool.query('SELECT * FROM leaders WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Leader created successfully',
      data: newLeader[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/leaders/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      type, name, title, department, bio
    } = req.body;

    // Check if leader exists
    const [existing] = await pool.query('SELECT * FROM leaders WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Leader not found' });
    }

    // Use new image or keep existing
    let imageUrl = existing[0].imageUrl;
    if (req.file) {
      if (existing[0].imageUrl) {
        deleteFile(existing[0].imageUrl);
      }
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.currentImage) {
      imageUrl = req.body.currentImage;
    }

    await pool.query(
      `UPDATE leaders SET
        type = ?, name = ?, title = ?, department = ?, bio = ?, imageUrl = ?
      WHERE id = ?`,
      [
        type, name, title, department || null, bio || null, imageUrl, req.params.id
      ]
    );

    const [updatedLeader] = await pool.query('SELECT * FROM leaders WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'Leader updated successfully',
      data: updatedLeader[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/leaders/:id', authenticateToken, async (req, res) => {
  try {
    const [leader] = await pool.query('SELECT * FROM leaders WHERE id = ?', [req.params.id]);
    
    if (leader.length === 0) {
      return res.status(404).json({ error: 'Leader not found' });
    }

    if (leader[0].imageUrl) {
      deleteFile(leader[0].imageUrl);
    }

    await pool.query('DELETE FROM leaders WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Leader deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// STUDENTS CRUD (MISSING ENDPOINTS ADDED)
// ============================================
app.post('/api/students', authenticateToken, async (req, res) => {
  try {
    const {
      staff_id, name, program, degree_type, status, email, 
      started_year, graduated_year, thesis_title
    } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    let staff_name = null;
    if (staff_id) {
      const [staff] = await pool.query('SELECT name FROM staff WHERE id = ?', [staff_id]);
      if (staff.length > 0) {
        staff_name = staff[0].name;
      }
    }

    const [result] = await pool.query(
      `INSERT INTO students (
        staff_id, supervisor_name, name, program, degree_type, status, email, 
        started_year, graduated_year, thesis_title
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        staff_id || null, staff_name, name, program || null, degree_type || 'PhD',
        status || 'candidate', email || null, started_year || null,
        graduated_year || null, thesis_title || null
      ]
    );

    const [newStudent] = await pool.query('SELECT * FROM students WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: newStudent[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/students/:id', authenticateToken, async (req, res) => {
  try {
    const {
      staff_id, name, program, degree_type, status, email, 
      started_year, graduated_year, thesis_title
    } = req.body;

    // Check if student exists
    const [existing] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    let staff_name = null;
    if (staff_id) {
      const [staff] = await pool.query('SELECT name FROM staff WHERE id = ?', [staff_id]);
      if (staff.length > 0) {
        staff_name = staff[0].name;
      }
    }

    await pool.query(
      `UPDATE students SET
        staff_id = ?, supervisor_name = ?, name = ?, program = ?, degree_type = ?, status = ?,
        email = ?, started_year = ?, graduated_year = ?, thesis_title = ?
      WHERE id = ?`,
      [
        staff_id || null, staff_name, name, program || null, degree_type || 'PhD',
        status || 'candidate', email || null, started_year || null,
        graduated_year || null, thesis_title || null, req.params.id
      ]
    );

    const [updatedStudent] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'Student updated successfully',
      data: updatedStudent[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/students/:id', authenticateToken, async (req, res) => {
  try {
    const [student] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    
    if (student.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Student deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// EVENTS CRUD (MISSING ENDPOINTS ADDED)
// ============================================
app.post('/api/events', authenticateToken, async (req, res) => {
  try {
    const {
      type, title, date, time, location, description, status, category
    } = req.body;
    
    if (!type || !title || !date || !description) {
      return res.status(400).json({ error: 'Type, title, date, and description are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO events (
        type, title, date, time, location, description, status, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        type, title, date, time || null, location || null, 
        description, status || null, category || null
      ]
    );

    const [newEvent] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: newEvent[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/events/:id', authenticateToken, async (req, res) => {
  try {
    const {
      type, title, date, time, location, description, status, category
    } = req.body;

    // Check if event exists
    const [existing] = await pool.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await pool.query(
      `UPDATE events SET
        type = ?, title = ?, date = ?, time = ?, location = ?, 
        description = ?, status = ?, category = ?
      WHERE id = ?`,
      [
        type, title, date, time || null, location || null, 
        description, status || null, category || null, req.params.id
      ]
    );

    const [updatedEvent] = await pool.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'Event updated successfully',
      data: updatedEvent[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/events/:id', authenticateToken, async (req, res) => {
  try {
    const [event] = await pool.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    
    if (event.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await pool.query('DELETE FROM events WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Event deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// News CRUD
app.post('/api/news', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { tag, date, title, description, author } = req.body;
    
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }
    
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO news (tag, date, title, description, author, imageUrl) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [tag, date, title, description, author, imageUrl]
    );

    const [newNews] = await pool.query('SELECT * FROM news WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'News item created successfully',
      data: newNews[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/news/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { tag, date, title, description, author } = req.body;

    const [existing] = await pool.query('SELECT * FROM news WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'News item not found' });
    }

    let imageUrl = existing[0].imageUrl;
    if (req.file) {
      if (existing[0].imageUrl) {
        deleteFile(existing[0].imageUrl);
      }
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.currentImage) {
      imageUrl = req.body.currentImage;
    }

    await pool.query(
      `UPDATE news SET
        tag = ?, date = ?, title = ?, description = ?, author = ?, imageUrl = ?
      WHERE id = ?`,
      [tag, date, title, description, author, imageUrl, req.params.id]
    );

    const [updatedNews] = await pool.query('SELECT * FROM news WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'News item updated successfully',
      data: updatedNews[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/news/:id', authenticateToken, async (req, res) => {
  try {
    const [newsItem] = await pool.query('SELECT * FROM news WHERE id = ?', [req.params.id]);
    
    if (newsItem.length === 0) {
      return res.status(404).json({ error: 'News item not found' });
    }

    if (newsItem[0].imageUrl) {
      deleteFile(newsItem[0].imageUrl);
    }

    await pool.query('DELETE FROM news WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'News item deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Publications CRUD
app.post('/api/publications', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { staff_id, title, journal, year, link, description } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    let staff_name = null;
    if (staff_id) {
      const [staff] = await pool.query('SELECT name FROM staff WHERE id = ?', [staff_id]);
      if (staff.length > 0) {
        staff_name = staff[0].name;
      }
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO publications (
        staff_id, staff_name, title, journal, year, link, description, imageUrl
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [staff_id || null, staff_name, title, journal, year, link, description, imageUrl]
    );

    const [newPub] = await pool.query('SELECT * FROM publications WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Publication created successfully',
      data: newPub[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.put('/api/publications/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { staff_id, title, journal, year, link, description } = req.body;

    const [existing] = await pool.query('SELECT * FROM publications WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Publication not found' });
    }

    let staff_name = null;
    if (staff_id) {
      const [staff] = await pool.query('SELECT name FROM staff WHERE id = ?', [staff_id]);
      if (staff.length > 0) {
        staff_name = staff[0].name;
      }
    }

    let imageUrl = existing[0].imageUrl;
    if (req.file) {
      if (existing[0].imageUrl) {
        deleteFile(existing[0].imageUrl);
      }
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.currentImage) {
      imageUrl = req.body.currentImage;
    }

    await pool.query(
      `UPDATE publications SET
        staff_id = ?, staff_name = ?, title = ?, journal = ?, year = ?,
        link = ?, description = ?, imageUrl = ?
      WHERE id = ?`,
      [staff_id || null, staff_name, title, journal, year, link, description, imageUrl, req.params.id]
    );

    const [updatedPub] = await pool.query('SELECT * FROM publications WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      message: 'Publication updated successfully',
      data: updatedPub[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

app.delete('/api/publications/:id', authenticateToken, async (req, res) => {
  try {
    const [pub] = await pool.query('SELECT * FROM publications WHERE id = ?', [req.params.id]);
    
    if (pub.length === 0) {
      return res.status(404).json({ error: 'Publication not found' });
    }

    if (pub[0].imageUrl) {
      deleteFile(pub[0].imageUrl);
    }

    await pool.query('DELETE FROM publications WHERE id = ?', [req.params.id]);
    res.json({ 
      success: true,
      message: 'Publication deleted successfully' 
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Dashboard Statistics
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const [
      staffCount,
      lecturersCount,
      leadersCount,
      newsCount,
      publicationsCount,
      studentsCount,
      eventsCount,
      statistics
    ] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM staff'),
      pool.query('SELECT COUNT(*) as count FROM lecturers'),
      pool.query('SELECT COUNT(*) as count FROM leaders'),
      pool.query('SELECT COUNT(*) as count FROM news'),
      pool.query('SELECT COUNT(*) as count FROM publications'),
      pool.query('SELECT COUNT(*) as count FROM students'),
      pool.query('SELECT COUNT(*) as count FROM events'),
      pool.query('SELECT * FROM statistics LIMIT 1')
    ]);

    const totalStudents = statistics[0][0] 
      ? statistics[0][0].undergraduates + statistics[0][0].msc + statistics[0][0].phd
      : 0;

    res.json({
      success: true,
      data: {
        staff: staffCount[0][0].count,
        lecturers: lecturersCount[0][0].count,
        leaders: leadersCount[0][0].count,
        news: newsCount[0][0].count,
        publications: publicationsCount[0][0].count,
        students: studentsCount[0][0].count,
        events: eventsCount[0][0].count,
        totalStudents,
        statistics: statistics[0][0] || {}
      }
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// Statistics Update
app.put('/api/statistics', authenticateToken, async (req, res) => {
  try {
    const { undergraduates, msc, phd, professors } = req.body;
    
    await pool.query(
      `UPDATE statistics SET 
        undergraduates = ?, msc = ?, phd = ?, professors = ? 
       WHERE id = 1`,
      [parseInt(undergraduates) || 0, parseInt(msc) || 0, parseInt(phd) || 0, parseInt(professors) || 0]
    );
    
    const [updatedStats] = await pool.query('SELECT * FROM statistics WHERE id = 1');
    res.json({
      success: true,
      message: 'Statistics updated successfully',
      data: updatedStats[0]
    });
  } catch (error) {
    handleDatabaseError(error, res);
  }
});

// ============================================
// UTILITY ROUTES
// ============================================
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ 
      status: 'OK', 
      database: 'connected',
      server: 'running',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      database: 'disconnected', 
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// ============================================
// ERROR HANDLING
// ============================================
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        error: 'File too large', 
        message: 'Maximum file size is 5MB' 
      });
    }
    return res.status(400).json({ 
      error: 'File upload error', 
      message: err.message 
    });
  }
  
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ 
      error: 'CORS Error', 
      message: 'This origin is not allowed to access the API' 
    });
  }
  
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: 'Something went wrong on the server'
  });
});

// ============================================
// API 404 HANDLER (fixed - do not use '/api/*')
// ============================================
// Mount at '/api' after all API routes, so unmatched /api/* requests return 404.
app.use('/api', (req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Serve frontend build if exists
if (fs.existsSync(path.join(__dirname, 'build'))) {
  app.use(express.static(path.join(__dirname, 'build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
  });
}

// ============================================
// START SERVER
// ============================================
const server = app.listen(PORT, () => {
  console.log(`Server running on: http://localhost:${PORT}`);
  console.log(`Database: ${DB_CONFIG.database}@${DB_CONFIG.host}`);
  console.log(`Admin login: http://localhost:${PORT}/admin`);
});

// Graceful shutdown: close MySQL pool on exit
async function shutdown() {
  console.log('Shutting down server...');
  try {
    await pool.end();
    server.close(() => {
      console.log('Server closed.');
      process.exit(0);
    });
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);