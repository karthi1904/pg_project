require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const DEFAULT_SERVICES = [
  {
    slug: 'wiring-rewiring',
    name: 'Wiring & Rewiring',
    category: 'Wiring',
    description: 'New internal wiring, fault tracing, short-circuit repair, and partial rewiring.',
    icon: 'cable',
    base_price: 499,
    estimated_duration_min: 90,
    sort_order: 1,
  },
  {
    slug: 'meter-box-mcb-repair',
    name: 'Meter Box / MCB Repair',
    category: 'Distribution',
    description: 'MCB/RCCB tripping diagnosis, breaker replacement, and distribution board servicing.',
    icon: 'shield-alert',
    base_price: 349,
    estimated_duration_min: 45,
    sort_order: 2,
  },
  {
    slug: 'bulb-tube-light-fixing',
    name: 'Bulb & Tube Light Fixing',
    category: 'Lighting',
    description: 'LED bulb, batten tube light, holder replacement, and ceiling panel light installation.',
    icon: 'lightbulb',
    base_price: 149,
    estimated_duration_min: 25,
    sort_order: 3,
  },
  {
    slug: 'ceiling-wall-fan-repair',
    name: 'Ceiling/Wall Fan Repair',
    category: 'Appliances',
    description: 'Noise fix, speed issue diagnosis, regulator check, and ceiling or wall fan servicing.',
    icon: 'fan',
    base_price: 249,
    estimated_duration_min: 40,
    sort_order: 4,
  },
  {
    slug: 'fan-capacitor-replacement',
    name: 'Fan Capacitor Replacement',
    category: 'Appliances',
    description: 'Fast replacement for slow-spinning ceiling or exhaust fans including capacitor check.',
    icon: 'cpu',
    base_price: 199,
    estimated_duration_min: 20,
    sort_order: 5,
  },
  {
    slug: 'switchboard-socket-repair',
    name: 'Switchboard & Socket Repair',
    category: 'Switches',
    description: 'Modular switch replacement, loose socket fix, earthing check, and power plug install.',
    icon: 'plug-zap',
    base_price: 179,
    estimated_duration_min: 30,
    sort_order: 6,
  },
];

// Default coordinates around Bengaluru MG Road so nearby markers appear immediately
const DEMO_ELECTRICIANS = [
  {
    name: 'Rajesh Sharma',
    email: 'rajesh@voltgo.in',
    phone: '+91 98450 11223',
    specialization: 'MCB, Wiring & Fault Tracing',
    experience_years: 8,
    license_number: 'KA-EL-4421',
    rating: 4.9,
    total_jobs: 412,
    lat: 12.9784,
    lng: 77.6012,
  },
  {
    name: 'Imran Khan',
    email: 'imran@voltgo.in',
    phone: '+91 98450 33445',
    specialization: 'Fans, Capacitors & Lighting',
    experience_years: 5,
    license_number: 'KA-EL-5182',
    rating: 4.8,
    total_jobs: 289,
    lat: 12.9668,
    lng: 77.5901,
  },
  {
    name: 'Karthik Nair',
    email: 'karthik@voltgo.in',
    phone: '+91 98450 66778',
    specialization: 'Switchboards & Home Automation',
    experience_years: 6,
    license_number: 'KA-EL-6090',
    rating: 4.9,
    total_jobs: 341,
    lat: 12.9739,
    lng: 77.6145,
  },
];

async function runSeed() {
  console.log('[Seed] Seeding VoltGo database...');

  for (const s of DEFAULT_SERVICES) {
    await pool.query(
      `INSERT INTO services (slug, name, category, description, icon, base_price, estimated_duration_min, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         category = VALUES(category),
         description = VALUES(description),
         icon = VALUES(icon),
         base_price = VALUES(base_price),
         estimated_duration_min = VALUES(estimated_duration_min),
         sort_order = VALUES(sort_order),
         is_active = 1`,
      [
        s.slug,
        s.name,
        s.category,
        s.description,
        s.icon,
        s.base_price,
        s.estimated_duration_min,
        s.sort_order,
      ]
    );
  }
  console.log(`[Seed] Upserted ${DEFAULT_SERVICES.length} services.`);

  const passwordHash = await bcrypt.hash('password123', 10);

  // Demo customer
  await pool.query(
    `INSERT INTO users (name, email, phone, password_hash, role, avatar_url)
     VALUES (?, ?, ?, ?, 'customer', ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    [
      'Ananya Verma',
      'customer@voltgo.in',
      '+91 99001 22334',
      passwordHash,
      'https://api.dicebear.com/8.x/initials/svg?seed=Ananya%20Verma&backgroundColor=111827&textColor=facc15',
    ]
  );

  // Demo electricians
  for (const e of DEMO_ELECTRICIANS) {
    await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role, avatar_url)
       VALUES (?, ?, ?, ?, 'electrician', ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      [
        e.name,
        e.email,
        e.phone,
        passwordHash,
        `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(e.name)}&backgroundColor=facc15&textColor=111827`,
      ]
    );

    const [uRows] = await pool.query('SELECT id FROM users WHERE email = ?', [e.email]);
    const userId = uRows[0].id;

    await pool.query(
      `INSERT INTO electricians
         (user_id, specialization, experience_years, license_number, rating, total_jobs, is_online, is_available, current_lat, current_lng, last_location_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         specialization = VALUES(specialization),
         is_online = 1,
         is_available = 1,
         current_lat = VALUES(current_lat),
         current_lng = VALUES(current_lng),
         last_location_at = NOW()`,
      [
        userId,
        e.specialization,
        e.experience_years,
        e.license_number,
        e.rating,
        e.total_jobs,
        e.lat,
        e.lng,
      ]
    );
  }

  console.log('[Seed] Done! Demo logins (password: password123):');
  console.log('       Customer:    customer@voltgo.in');
  console.log('       Electrician: rajesh@voltgo.in | imran@voltgo.in | karthik@voltgo.in');
  await pool.end();
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
