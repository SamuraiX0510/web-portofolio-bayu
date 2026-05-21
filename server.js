const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;
const ADMIN_ROUTE = process.env.ADMIN_ROUTE || '/core-access';

// Di production, kredensial WAJIB diset via environment variables
const ADMIN_USER = process.env.ADMIN_USER || (isProduction ? undefined : 'admin');
const ADMIN_PASS = process.env.ADMIN_PASS || (isProduction ? undefined : 'AdityaBayu2026!');
const SESSION_SECRET = process.env.SESSION_SECRET || (isProduction ? undefined : 'cybernet_secret_override_9912');

// Validasi: Di production, semua kredensial harus diset
if (isProduction && (!ADMIN_USER || !ADMIN_PASS || !SESSION_SECRET)) {
  console.error('\n❌ FATAL: Di mode production, ADMIN_USER, ADMIN_PASS, dan SESSION_SECRET WAJIB diset di environment variables!');
  console.error('   Buat file .env atau set variabel di dashboard hosting Anda.\n');
  process.exit(1);
}

// Ensure directories exist
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'public', 'uploads');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Database helper functions
const dbPath = path.join(dataDir, 'portfolio.json');

function getPortfolioData() {
  try {
    if (fs.existsSync(dbPath)) {
      const rawData = fs.readFileSync(dbPath, 'utf8');
      return JSON.parse(rawData);
    }
  } catch (error) {
    console.error('Error reading database file:', error);
  }
  return {};
}

function savePortfolioData(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing to database file:', error);
    return false;
  }
}

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Trust proxy (diperlukan untuk Railway, Render, Vercel, dll)
if (isProduction) {
  app.set('trust proxy', 1);
}

// Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: isProduction, // Otomatis true di production (HTTPS)
    httpOnly: true,       // Cegah akses cookie via JavaScript
    sameSite: 'lax',      // Proteksi CSRF dasar
    maxAge: 24 * 60 * 60 * 1000 // 24 jam
  }
}));

// Multer storage engine configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// File filter (only image files)
const fileFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|webp|gif|svg|pdf/;
  const mimetype = filetypes.test(file.mimetype) || file.mimetype === 'application/pdf';
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Hanya file gambar yang diperbolehkan!'));
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Auth protection middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.redirect(ADMIN_ROUTE);
}

// ----------------------------------------
// WEB LAYOUT ROUTES
// ----------------------------------------

// Main Landing Page Route
app.get('/', (req, res) => {
  const portfolio = getPortfolioData();
  res.render('index', { portfolio });
});

// Secret Admin Login Route
app.get(ADMIN_ROUTE, (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.redirect(`${ADMIN_ROUTE}/dashboard`);
  }
  res.render('login', { adminRoute: ADMIN_ROUTE, error: null });
});

// Login Request Handler
app.post(`${ADMIN_ROUTE}/login`, (req, res) => {
  const { username, password } = req.body;
  
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    req.session.username = username;
    return res.redirect(`${ADMIN_ROUTE}/dashboard`);
  }
  
  res.render('login', { 
    adminRoute: ADMIN_ROUTE, 
    error: 'Akses Ditolak: Kredensial tidak valid.' 
  });
});

// Admin Dashboard Route
app.get(`${ADMIN_ROUTE}/dashboard`, requireAuth, (req, res) => {
  const portfolio = getPortfolioData();
  res.render('admin', { 
    adminRoute: ADMIN_ROUTE,
    portfolio, 
    username: req.session.username 
  });
});

// Logout Route
app.get(`${ADMIN_ROUTE}/logout`, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/');
  });
});

// ----------------------------------------
// ADMINISTRATIVE API ROUTING
// ----------------------------------------

// Save Portfolio Data Endpoint
app.post('/api/portfolio', requireAuth, (req, res) => {
  const updatedData = req.body;
  
  if (!updatedData || Object.keys(updatedData).length === 0) {
    return res.status(400).json({ success: false, message: 'Data tidak boleh kosong' });
  }

  const success = savePortfolioData(updatedData);
  if (success) {
    res.json({ success: true, message: 'Data portofolio berhasil disimpan' });
  } else {
    res.status(500).json({ success: false, message: 'Gagal menulis ke server data' });
  }
});

// Image Upload Endpoint
app.post('/api/upload', requireAuth, upload.single('imageFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'File gambar tidak ditemukan' });
  }
  
  // Return the relative URL path to be saved in JSON database
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, fileUrl: fileUrl, message: 'File gambar berhasil diunggah' });
}, (error, req, res, next) => {
  // Catch Multer errors
  res.status(400).json({ success: false, message: error.message });
});

// Start Server
app.listen(PORT, () => {
  console.log('==================================================');
  console.log(`🚀 Cybernet Server berjalan di http://localhost:${PORT}`);
  console.log(`📦 Mode: ${NODE_ENV.toUpperCase()}`);
  if (!isProduction) {
    console.log(`🔒 Dashboard Admin rahasia: http://localhost:${PORT}${ADMIN_ROUTE}`);
  }
  console.log('==================================================');
});
