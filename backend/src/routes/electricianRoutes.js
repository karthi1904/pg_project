const express = require('express');
const { pool } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { haversineDistanceKm, estimateEtaMinutes, isValidCoord } = require('../utils/geo');

const router = express.Router();

// GET /api/electricians/nearby?lat=...&lng=...&radiusKm=15
router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radiusKm } = req.query;
    const maxRadius = Math.min(50, Math.max(1, Number(radiusKm) || Number(process.env.NEARBY_RADIUS_KM || 15)));

    const [rows] = await pool.query(
      `SELECT
         e.id,
         u.id AS user_id,
         u.name,
         u.phone,
         u.avatar_url,
         e.specialization,
         e.experience_years,
         e.rating,
         e.total_jobs,
         e.is_online,
         e.is_available,
         e.current_lat,
         e.current_lng,
         e.last_location_at
       FROM electricians e
       INNER JOIN users u ON u.id = e.user_id
       WHERE e.is_online = 1
         AND e.is_available = 1
         AND e.current_lat IS NOT NULL
         AND e.current_lng IS NOT NULL`
    );

    const hasCenter = isValidCoord(lat, lng);
    const electricians = rows
      .map((r) => {
        const distanceKm = hasCenter
          ? haversineDistanceKm(Number(lat), Number(lng), Number(r.current_lat), Number(r.current_lng))
          : null;
        return {
          id: r.id,
          userId: r.user_id,
          name: r.name,
          phone: r.phone,
          avatarUrl: r.avatar_url,
          specialization: r.specialization,
          experienceYears: r.experience_years,
          rating: Number(r.rating),
          totalJobs: r.total_jobs,
          isOnline: Boolean(r.is_online),
          isAvailable: Boolean(r.is_available),
          lat: Number(r.current_lat),
          lng: Number(r.current_lng),
          lastLocationAt: r.last_location_at,
          distanceKm: distanceKm != null ? Number(distanceKm.toFixed(2)) : null,
          etaMinutes: distanceKm != null ? estimateEtaMinutes(distanceKm) : null,
        };
      })
      .filter((e) => (hasCenter ? e.distanceKm <= maxRadius : true))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

    return res.json({ electricians });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/electricians/status  (Go Online / Offline)
router.patch('/status', authenticate, requireRole('electrician'), async (req, res, next) => {
  try {
    const { isOnline, lat, lng } = req.body;
    const onlineFlag = isOnline ? 1 : 0;

    if (isValidCoord(lat, lng)) {
      await pool.query(
        `UPDATE electricians
         SET is_online = ?, current_lat = ?, current_lng = ?, last_location_at = NOW()
         WHERE user_id = ?`,
        [onlineFlag, Number(lat), Number(lng), req.user.id]
      );
    } else {
      await pool.query(
        `UPDATE electricians SET is_online = ? WHERE user_id = ?`,
        [onlineFlag, req.user.id]
      );
    }

    const [rows] = await pool.query(
      `SELECT e.*, u.name, u.phone, u.avatar_url
       FROM electricians e
       INNER JOIN users u ON u.id = e.user_id
       WHERE e.user_id = ?`,
      [req.user.id]
    );
    const elec = rows[0];
    if (!elec) return res.status(404).json({ error: 'Electrician profile not found' });

    const io = req.app.get('io');
    if (io) {
      io.emit('electrician:presence', {
        id: elec.id,
        userId: elec.user_id,
        name: elec.name,
        phone: elec.phone,
        avatarUrl: elec.avatar_url,
        specialization: elec.specialization,
        experienceYears: elec.experience_years,
        rating: Number(elec.rating),
        totalJobs: elec.total_jobs,
        isOnline: Boolean(elec.is_online),
        isAvailable: Boolean(elec.is_available),
        lat: elec.current_lat != null ? Number(elec.current_lat) : null,
        lng: elec.current_lng != null ? Number(elec.current_lng) : null,
      });
    }

    return res.json({
      electrician: {
        id: elec.id,
        isOnline: Boolean(elec.is_online),
        isAvailable: Boolean(elec.is_available),
        lat: elec.current_lat != null ? Number(elec.current_lat) : null,
        lng: elec.current_lng != null ? Number(elec.current_lng) : null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/electricians/location
router.patch('/location', authenticate, requireRole('electrician'), async (req, res, next) => {
  try {
    const { lat, lng } = req.body;
    if (!isValidCoord(lat, lng)) {
      return res.status(400).json({ error: 'Valid lat and lng are required' });
    }

    await pool.query(
      `UPDATE electricians
       SET current_lat = ?, current_lng = ?, last_location_at = NOW()
       WHERE user_id = ?`,
      [Number(lat), Number(lng), req.user.id]
    );

    const [rows] = await pool.query(
      'SELECT id, is_online, is_available FROM electricians WHERE user_id = ?',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Electrician profile not found' });

    const io = req.app.get('io');
    if (io) {
      io.emit('electrician:location_broadcast', {
        electricianId: rows[0].id,
        lat: Number(lat),
        lng: Number(lng),
        isOnline: Boolean(rows[0].is_online),
        isAvailable: Boolean(rows[0].is_available),
        updatedAt: new Date().toISOString(),
      });
    }

    return res.json({ success: true, lat: Number(lat), lng: Number(lng) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
