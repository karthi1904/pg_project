const express = require('express');
const { pool } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const {
  generateOtp,
  generateBookingCode,
  haversineDistanceKm,
  estimateEtaMinutes,
  isValidCoord,
} = require('../utils/geo');

const router = express.Router();

const ALLOWED_TRANSITIONS = {
  pending: ['accepted', 'cancelled'],
  accepted: ['en_route', 'arrived', 'cancelled'],
  en_route: ['arrived', 'cancelled'],
  arrived: ['in_progress', 'cancelled'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
};

async function getBookingDetails(bookingId, executor = pool) {
  const [bookings] = await executor.query(
    `SELECT
       b.*,
       cu.name AS customer_name,
       cu.phone AS customer_phone,
       cu.avatar_url AS customer_avatar,
       e.user_id AS electrician_user_id,
       e.specialization AS electrician_specialization,
       e.rating AS electrician_rating,
       e.total_jobs AS electrician_total_jobs,
       e.current_lat AS electrician_lat,
       e.current_lng AS electrician_lng,
       eu.name AS electrician_name,
       eu.phone AS electrician_phone,
       eu.avatar_url AS electrician_avatar
     FROM bookings b
     INNER JOIN users cu ON cu.id = b.customer_id
     LEFT JOIN electricians e ON e.id = b.electrician_id
     LEFT JOIN users eu ON eu.id = e.user_id
     WHERE b.id = ?`,
    [bookingId]
  );

  if (!bookings.length) return null;
  const b = bookings[0];

  const [items] = await executor.query(
    `SELECT
       bi.id,
       bi.service_id AS serviceId,
       bi.quantity,
       bi.unit_price AS unitPrice,
       bi.line_total AS lineTotal,
       s.name,
       s.category,
       s.icon,
       s.estimated_duration_min AS estimatedDurationMin
     FROM booking_items bi
     INNER JOIN services s ON s.id = bi.service_id
     WHERE bi.booking_id = ?`,
    [bookingId]
  );

  return {
    id: b.id,
    bookingCode: b.booking_code,
    customerId: b.customer_id,
    customer: {
      id: b.customer_id,
      name: b.customer_name,
      phone: b.customer_phone,
      avatarUrl: b.customer_avatar,
    },
    electricianId: b.electrician_id,
    electrician: b.electrician_id
      ? {
          id: b.electrician_id,
          userId: b.electrician_user_id,
          name: b.electrician_name,
          phone: b.electrician_phone,
          avatarUrl: b.electrician_avatar,
          specialization: b.electrician_specialization,
          rating: Number(b.electrician_rating),
          totalJobs: b.electrician_total_jobs,
          lat: b.electrician_lat != null ? Number(b.electrician_lat) : null,
          lng: b.electrician_lng != null ? Number(b.electrician_lng) : null,
        }
      : null,
    status: b.status,
    pickupAddress: b.pickup_address,
    customerLat: Number(b.customer_lat),
    customerLng: Number(b.customer_lng),
    electricianStartLat:
      b.electrician_start_lat != null ? Number(b.electrician_start_lat) : null,
    electricianStartLng:
      b.electrician_start_lng != null ? Number(b.electrician_start_lng) : null,
    estimatedTotal: Number(b.estimated_total),
    finalTotal: b.final_total != null ? Number(b.final_total) : null,
    estimatedEtaMin: b.estimated_eta_min,
    distanceKm: b.distance_km != null ? Number(b.distance_km) : null,
    startOtp: b.start_otp,
    otpVerified: Boolean(b.otp_verified),
    notes: b.notes,
    acceptedAt: b.accepted_at,
    arrivedAt: b.arrived_at,
    startedAt: b.started_at,
    completedAt: b.completed_at,
    cancelledAt: b.cancelled_at,
    createdAt: b.created_at,
    items: items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.lineTotal),
    })),
  };
}

// POST /api/bookings  (Create booking + broadcast to nearby electricians)
router.post('/', authenticate, requireRole('customer'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { items, pickupAddress, customerLat, customerLng, notes } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Please select at least one service' });
    }
    if (!isValidCoord(customerLat, customerLng)) {
      return res.status(400).json({ error: 'Valid GPS coordinates are required' });
    }

    const serviceIds = [...new Set(items.map((i) => Number(i.serviceId)).filter(Boolean))];
    if (serviceIds.length === 0) {
      return res.status(400).json({ error: 'Invalid service selection' });
    }

    await conn.beginTransaction();

    const [services] = await conn.query(
      `SELECT id, name, base_price FROM services WHERE id IN (?) AND is_active = 1`,
      [serviceIds]
    );
    const serviceMap = new Map(services.map((s) => [s.id, s]));

    let estimatedTotal = 0;
    const normalizedItems = [];
    for (const item of items) {
      const sId = Number(item.serviceId);
      const service = serviceMap.get(sId);
      if (!service) {
        await conn.rollback();
        return res.status(400).json({ error: `Service ID ${sId} is unavailable` });
      }
      const quantity = Math.max(1, Math.min(20, Number(item.quantity) || 1));
      const unitPrice = Number(service.base_price);
      const lineTotal = Number((unitPrice * quantity).toFixed(2));
      estimatedTotal += lineTotal;
      normalizedItems.push({ serviceId: sId, quantity, unitPrice, lineTotal });
    }

    const bookingCode = generateBookingCode();
    const startOtp = generateOtp();
    const addressText = (pickupAddress || 'Pinned GPS Location').trim().slice(0, 350);

    const [bookingResult] = await conn.query(
      `INSERT INTO bookings
         (booking_code, customer_id, status, pickup_address, customer_lat, customer_lng, estimated_total, start_otp, notes)
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
      [
        bookingCode,
        req.user.id,
        addressText,
        Number(customerLat),
        Number(customerLng),
        Number(estimatedTotal.toFixed(2)),
        startOtp,
        notes ? String(notes).trim().slice(0, 500) : null,
      ]
    );
    const bookingId = bookingResult.insertId;

    for (const row of normalizedItems) {
      await conn.query(
        `INSERT INTO booking_items (booking_id, service_id, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?)`,
        [bookingId, row.serviceId, row.quantity, row.unitPrice, row.lineTotal]
      );
    }

    await conn.commit();

    const booking = await getBookingDetails(bookingId);

    // Find nearby online & available electricians and broadcast via Socket.io
    const maxRadius = Number(process.env.NEARBY_RADIUS_KM || 15);
    const [onlineRows] = await pool.query(
      `SELECT id, user_id, current_lat, current_lng
       FROM electricians
       WHERE is_online = 1 AND is_available = 1`
    );

    const nearbyTargets = onlineRows
      .map((e) => ({
        electricianId: e.id,
        userId: e.user_id,
        distanceKm:
          e.current_lat != null && e.current_lng != null
            ? haversineDistanceKm(
                Number(customerLat),
                Number(customerLng),
                Number(e.current_lat),
                Number(e.current_lng)
              )
            : 0,
      }))
      .filter((e) => e.distanceKm <= maxRadius);

    const io = req.app.get('io');
    if (io) {
      const payload = {
        booking: {
          ...booking,
          startOtp: undefined, // Never expose OTP before arrival/acceptance
        },
        distanceKm: null,
        etaMinutes: null,
      };
      for (const target of nearbyTargets) {
        io.to(`electrician:${target.electricianId}`).emit('booking:incoming', {
          ...payload,
          distanceKm: Number(target.distanceKm.toFixed(2)),
          etaMinutes: estimateEtaMinutes(target.distanceKm),
        });
      }
      // Also notify generic electricians room for partners whose GPS wasn't pinned yet
      if (nearbyTargets.length === 0) {
        io.to('electricians:online').emit('booking:incoming', payload);
      }
    }

    return res.status(201).json({
      booking,
      notifiedElectricians: nearbyTargets.length,
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// GET /api/bookings  (History for current user / electrician)
router.get('/', authenticate, async (req, res, next) => {
  try {
    let rows;
    if (req.user.role === 'electrician') {
      const [elec] = await pool.query('SELECT id FROM electricians WHERE user_id = ?', [
        req.user.id,
      ]);
      const elecId = elec[0]?.id;
      if (!elecId) return res.json({ bookings: [] });

      [rows] = await pool.query(
        `SELECT id FROM bookings
         WHERE electrician_id = ? OR status = 'pending'
         ORDER BY created_at DESC
         LIMIT 25`,
        [elecId]
      );
    } else {
      [rows] = await pool.query(
        `SELECT id FROM bookings
         WHERE customer_id = ?
         ORDER BY created_at DESC
         LIMIT 25`,
        [req.user.id]
      );
    }

    const bookings = await Promise.all(rows.map((r) => getBookingDetails(r.id)));
    return res.json({
      bookings: bookings.filter(Boolean).map((b) =>
        req.user.role === 'electrician' && !b.otpVerified
          ? { ...b, startOtp: undefined }
          : b
      ),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/bookings/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const booking = await getBookingDetails(Number(req.params.id));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const isOwner = booking.customerId === req.user.id;
    const isAssigned = booking.electrician?.userId === req.user.id;
    if (!isOwner && !isAssigned && !(req.user.role === 'electrician' && booking.status === 'pending')) {
      return res.status(403).json({ error: 'Not authorized to view this booking' });
    }

    const safeBooking =
      req.user.role === 'electrician' && !booking.otpVerified
        ? { ...booking, startOtp: undefined }
        : booking;

    return res.json({ booking: safeBooking });
  } catch (err) {
    return next(err);
  }
});

// POST /api/bookings/:id/accept  (Electrician atomically accepts pending job)
router.post('/:id/accept', authenticate, requireRole('electrician'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.params.id);
    const { lat, lng } = req.body;

    await conn.beginTransaction();

    const [elecRows] = await conn.query(
      'SELECT * FROM electricians WHERE user_id = ? FOR UPDATE',
      [req.user.id]
    );
    if (!elecRows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Electrician profile not found' });
    }
    const elec = elecRows[0];

    const [bookingRows] = await conn.query(
      'SELECT * FROM bookings WHERE id = ? FOR UPDATE',
      [bookingId]
    );
    if (!bookingRows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }
    const bookingRow = bookingRows[0];
    if (bookingRow.status !== 'pending') {
      await conn.rollback();
      return res.status(409).json({ error: 'This booking has already been taken or cancelled' });
    }

    const startLat = isValidCoord(lat, lng) ? Number(lat) : Number(elec.current_lat);
    const startLng = isValidCoord(lat, lng) ? Number(lng) : Number(elec.current_lng);
    const validStart = isValidCoord(startLat, startLng);

    const distanceKm = validStart
      ? haversineDistanceKm(startLat, startLng, bookingRow.customer_lat, bookingRow.customer_lng)
      : null;
    const etaMin = distanceKm != null ? estimateEtaMinutes(distanceKm) : 8;

    await conn.query(
      `UPDATE bookings
       SET electrician_id = ?,
           status = 'en_route',
           electrician_start_lat = ?,
           electrician_start_lng = ?,
           distance_km = ?,
           estimated_eta_min = ?,
           accepted_at = NOW()
       WHERE id = ?`,
      [
        elec.id,
        validStart ? startLat : null,
        validStart ? startLng : null,
        distanceKm != null ? Number(distanceKm.toFixed(2)) : null,
        etaMin,
        bookingId,
      ]
    );

    await conn.query(
      `UPDATE electricians
       SET is_available = 0,
           current_lat = COALESCE(?, current_lat),
           current_lng = COALESCE(?, current_lng),
           last_location_at = NOW()
       WHERE id = ?`,
      [validStart ? startLat : null, validStart ? startLng : null, elec.id]
    );

    await conn.commit();

    const booking = await getBookingDetails(bookingId);
    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${bookingId}`).emit('booking:accepted', { booking });
      io.to(`customer:${booking.customerId}`).emit('booking:accepted', { booking });
      io.to('electricians:online').emit('booking:claimed', {
        bookingId,
        electricianId: elec.id,
      });
    }

    return res.json({
      booking: { ...booking, startOtp: undefined },
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status', authenticate, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.params.id);
    const { status, finalTotal } = req.body;

    if (!ALLOWED_TRANSITIONS[status]) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [
      bookingId,
    ]);
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }
    const existing = rows[0];

    if (existing.electrician_id && req.user.role === 'electrician') {
      const [elecOwner] = await conn.query('SELECT user_id FROM electricians WHERE id = ?', [
        existing.electrician_id,
      ]);
      if (elecOwner[0]?.user_id !== req.user.id) {
        await conn.rollback();
        return res.status(403).json({ error: 'Not authorized to modify this booking' });
      }
    } else if (req.user.role === 'customer' && existing.customer_id !== req.user.id) {
      await conn.rollback();
      return res.status(403).json({ error: 'Not authorized to modify this booking' });
    }

    const allowed = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowed.includes(status)) {
      await conn.rollback();
      return res
        .status(400)
        .json({ error: `Cannot transition booking from ${existing.status} to ${status}` });
    }

    const timestampCol =
      status === 'arrived'
        ? ', arrived_at = NOW()'
        : status === 'in_progress'
        ? ', started_at = NOW()'
        : status === 'completed'
        ? ', completed_at = NOW()'
        : status === 'cancelled'
        ? ', cancelled_at = NOW()'
        : '';

    const finalAmount =
      status === 'completed'
        ? Number(finalTotal ?? existing.estimated_total)
        : existing.final_total;

    await conn.query(
      `UPDATE bookings SET status = ?, final_total = ? ${timestampCol} WHERE id = ?`,
      [status, finalAmount, bookingId]
    );

    if (existing.electrician_id && (status === 'completed' || status === 'cancelled')) {
      const incrementJob = status === 'completed' ? ', total_jobs = total_jobs + 1' : '';
      await conn.query(
        `UPDATE electricians SET is_available = 1 ${incrementJob} WHERE id = ?`,
        [existing.electrician_id]
      );
    }

    await conn.commit();

    const booking = await getBookingDetails(bookingId);
    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${bookingId}`).emit('booking:status_updated', { booking });
      io.to(`customer:${booking.customerId}`).emit('booking:status_updated', { booking });
      if (booking.electricianId) {
        io.to(`electrician:${booking.electricianId}`).emit('booking:status_updated', {
          booking: { ...booking, startOtp: undefined },
        });
      }
    }

    return res.json({ booking });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// POST /api/bookings/:id/verify-otp  (Start work after OTP check)
router.post('/:id/verify-otp', authenticate, requireRole('electrician'), async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const { otp } = req.body;

    const [rows] = await pool.query(
      `SELECT b.*, e.user_id AS electrician_user_id
       FROM bookings b
       LEFT JOIN electricians e ON e.id = b.electrician_id
       WHERE b.id = ?`,
      [bookingId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Booking not found' });

    const bookingRow = rows[0];
    if (bookingRow.electrician_user_id && bookingRow.electrician_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the assigned electrician can verify this OTP' });
    }
    if (String(otp).trim() !== String(bookingRow.start_otp)) {
      return res.status(400).json({ error: 'Invalid OTP code. Please ask the customer.' });
    }

    await pool.query(
      `UPDATE bookings
       SET otp_verified = 1, status = 'in_progress', started_at = NOW()
       WHERE id = ?`,
      [bookingId]
    );

    const booking = await getBookingDetails(bookingId);
    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${bookingId}`).emit('booking:status_updated', { booking });
      io.to(`customer:${booking.customerId}`).emit('booking:status_updated', { booking });
    }

    return res.json({ verified: true, booking });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.getBookingDetails = getBookingDetails;
