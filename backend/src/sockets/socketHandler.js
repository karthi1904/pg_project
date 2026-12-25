const { pool } = require('../config/db');
const { verifySocketToken } = require('../middleware/auth');
const { haversineDistanceKm, estimateEtaMinutes, isValidCoord } = require('../utils/geo');

function initSocketServer(io) {
  // Attach decoded user when a JWT token is provided in handshake auth
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const decoded = verifySocketToken(token);
    socket.user = decoded || null;
    next();
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id} (${socket.user?.role || 'guest'})`);

    if (socket.user?.role === 'customer') {
      socket.join(`customer:${socket.user.id}`);
    }
    if (socket.user?.role === 'electrician' && socket.user.electricianId) {
      socket.join(`electrician:${socket.user.electricianId}`);
    }

    // Join a specific booking room for live tracking updates
    socket.on('booking:join', ({ bookingId }) => {
      if (!bookingId) return;
      socket.join(`booking:${bookingId}`);
    });

    socket.on('booking:leave', ({ bookingId }) => {
      if (!bookingId) return;
      socket.leave(`booking:${bookingId}`);
    });

    // Electrician toggles Online / Offline
    socket.on('electrician:go_online', async ({ electricianId, lat, lng }) => {
      try {
        const targetId = electricianId || socket.user?.electricianId;
        if (!targetId) return;

        socket.join(`electrician:${targetId}`);
        socket.join('electricians:online');

        if (isValidCoord(lat, lng)) {
          await pool.query(
            `UPDATE electricians
             SET is_online = 1, current_lat = ?, current_lng = ?, last_location_at = NOW()
             WHERE id = ?`,
            [Number(lat), Number(lng), targetId]
          );
        } else {
          await pool.query(`UPDATE electricians SET is_online = 1 WHERE id = ?`, [targetId]);
        }

        const [rows] = await pool.query(
          `SELECT e.*, u.name, u.phone, u.avatar_url
           FROM electricians e INNER JOIN users u ON u.id = e.user_id
           WHERE e.id = ?`,
          [targetId]
        );

        if (rows.length) {
          const e = rows[0];
          io.emit('electrician:presence', {
            id: e.id,
            userId: e.user_id,
            name: e.name,
            phone: e.phone,
            avatarUrl: e.avatar_url,
            specialization: e.specialization,
            experienceYears: e.experience_years,
            rating: Number(e.rating),
            totalJobs: e.total_jobs,
            isOnline: true,
            isAvailable: Boolean(e.is_available),
            lat: e.current_lat != null ? Number(e.current_lat) : null,
            lng: e.current_lng != null ? Number(e.current_lng) : null,
          });
        }
      } catch (err) {
        console.error('[Socket] electrician:go_online error:', err.message);
      }
    });

    socket.on('electrician:go_offline', async ({ electricianId }) => {
      try {
        const targetId = electricianId || socket.user?.electricianId;
        if (!targetId) return;

        socket.leave('electricians:online');
        await pool.query(`UPDATE electricians SET is_online = 0 WHERE id = ?`, [targetId]);
        io.emit('electrician:presence', { id: targetId, isOnline: false });
      } catch (err) {
        console.error('[Socket] electrician:go_offline error:', err.message);
      }
    });

    // Real-time GPS location streaming (both idle map discovery & active booking tracking)
    socket.on('electrician:location_update', async (payload) => {
      try {
        const { electricianId, bookingId, lat, lng, etaMinutes, distanceKm } = payload || {};
        if (!isValidCoord(lat, lng)) return;

        const targetId = electricianId || socket.user?.electricianId;
        if (targetId) {
          await pool.query(
            `UPDATE electricians
             SET current_lat = ?, current_lng = ?, last_location_at = NOW()
             WHERE id = ?`,
            [Number(lat), Number(lng), targetId]
          );
        }

        // Update idle nearby map pins
        io.emit('electrician:location_broadcast', {
          electricianId: targetId,
          lat: Number(lat),
          lng: Number(lng),
          updatedAt: new Date().toISOString(),
        });

        // Update active customer live-tracking room with ETA & distance
        if (bookingId) {
          let computedDist = distanceKm;
          let computedEta = etaMinutes;

          if (computedDist == null || computedEta == null) {
            const [bRows] = await pool.query(
              'SELECT customer_lat, customer_lng FROM bookings WHERE id = ?',
              [bookingId]
            );
            if (bRows.length) {
              computedDist = haversineDistanceKm(
                Number(lat),
                Number(lng),
                Number(bRows[0].customer_lat),
                Number(bRows[0].customer_lng)
              );
              computedEta = estimateEtaMinutes(computedDist);
            }
          }

          io.to(`booking:${bookingId}`).emit('booking:location_update', {
            bookingId,
            electricianId: targetId,
            lat: Number(lat),
            lng: Number(lng),
            distanceKm: computedDist != null ? Number(Number(computedDist).toFixed(2)) : null,
            etaMinutes: computedEta != null ? Math.max(0, Math.round(Number(computedEta))) : null,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('[Socket] electrician:location_update error:', err.message);
      }
    });

    // Electrician rejects a job request
    socket.on('booking:reject', ({ bookingId, electricianId }) => {
      console.log(`[Socket] Electrician ${electricianId} declined booking ${bookingId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });
}

module.exports = { initSocketServer };
