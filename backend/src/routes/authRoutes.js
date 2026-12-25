const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { signToken, authenticate } = require('../middleware/auth');
const { isValidCoord } = require('../utils/geo');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function fetchUserProfile(userId) {
  const [rows] = await pool.query(
    `SELECT
       u.id, u.name, u.email, u.phone, u.role, u.avatar_url, u.created_at,
       e.id AS electrician_id,
       e.specialization,
       e.experience_years,
       e.license_number,
       e.rating,
       e.total_jobs,
       e.is_online,
       e.is_available,
       e.current_lat,
       e.current_lng
     FROM users u
     LEFT JOIN electricians e ON e.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );

  if (!rows.length) return null;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    role: r.role,
    avatarUrl: r.avatar_url,
    createdAt: r.created_at,
    electrician:
      r.role === 'electrician' && r.electrician_id
        ? {
            id: r.electrician_id,
            specialization: r.specialization,
            experienceYears: r.experience_years,
            licenseNumber: r.license_number,
            rating: Number(r.rating),
            totalJobs: r.total_jobs,
            isOnline: Boolean(r.is_online),
            isAvailable: Boolean(r.is_available),
            lat: r.current_lat != null ? Number(r.current_lat) : null,
            lng: r.current_lng != null ? Number(r.current_lng) : null,
          }
        : null,
  };
}

// POST /api/auth/signup
router.post('/signup', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      name,
      email,
      phone,
      password,
      role = 'customer',
      specialization,
      experienceYears,
      licenseNumber,
      lat,
      lng,
    } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    if (!email || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (!phone || String(phone).trim().length < 8) {
      return res.status(400).json({ error: 'Please provide a valid phone number' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (!['customer', 'electrician'].includes(role)) {
      return res.status(400).json({ error: 'Role must be customer or electrician' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [
      normalizedEmail,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const avatarSeed = encodeURIComponent(name.trim());
    const avatarUrl = `https://api.dicebear.com/8.x/initials/svg?seed=${avatarSeed}&backgroundColor=facc15&textColor=111827`;

    await conn.beginTransaction();

    const [userResult] = await conn.query(
      `INSERT INTO users (name, email, phone, password_hash, role, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), normalizedEmail, String(phone).trim(), passwordHash, role, avatarUrl]
    );
    const userId = userResult.insertId;

    let electricianId = null;
    if (role === 'electrician') {
      const startLat = isValidCoord(lat, lng) ? Number(lat) : null;
      const startLng = isValidCoord(lat, lng) ? Number(lng) : null;
      const [elecResult] = await conn.query(
        `INSERT INTO electricians
           (user_id, specialization, experience_years, license_number, rating, is_online, is_available, current_lat, current_lng, last_location_at)
         VALUES (?, ?, ?, ?, 4.8, 0, 1, ?, ?, ?)`,
        [
          userId,
          (specialization || 'Wiring, MCB & Appliances').trim().slice(0, 160),
          Math.max(1, Math.min(40, Number(experienceYears) || 3)),
          licenseNumber ? String(licenseNumber).trim().slice(0, 64) : null,
          startLat,
          startLng,
          startLat != null ? new Date() : null,
        ]
      );
      electricianId = elecResult.insertId;
    }

    await conn.commit();

    const user = await fetchUserProfile(userId);
    const token = signToken({
      id: user.id,
      role: user.role,
      name: user.name,
      electricianId,
    });

    return res.status(201).json({ token, user });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.password_hash, u.role, u.name, e.id AS electrician_id
       FROM users u
       LEFT JOIN electricians e ON e.user_id = u.id
       WHERE u.email = ?`,
      [email.trim().toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const record = rows[0];
    const match = await bcrypt.compare(String(password), record.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = await fetchUserProfile(record.id);
    const token = signToken({
      id: record.id,
      role: record.role,
      name: record.name,
      electricianId: record.electrician_id || null,
    });

    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await fetchUserProfile(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
