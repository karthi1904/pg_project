const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

// GET /api/services
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         id,
         slug,
         name,
         category,
         description,
         icon,
         base_price AS basePrice,
         estimated_duration_min AS estimatedDurationMin
       FROM services
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    );

    return res.json({
      services: rows.map((row) => ({
        ...row,
        basePrice: Number(row.basePrice),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
