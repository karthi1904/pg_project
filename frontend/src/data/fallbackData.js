/**
 * Fallback catalog & sample nearby electricians used only when the backend API
 * is unreachable so users can still explore the map, OSRM routing, and live
 * simulated tracking right away on localhost.
 */
export const DEFAULT_CENTER = {
  lat: 12.9716,
  lng: 77.5946,
  address: 'MG Road, Bengaluru, Karnataka',
};

export const FALLBACK_SERVICES = [
  {
    id: 1,
    slug: 'wiring-rewiring',
    name: 'Wiring & Rewiring',
    category: 'Wiring',
    description: 'New internal wiring, fault tracing, short-circuit repair, and partial rewiring.',
    icon: 'cable',
    basePrice: 499,
    estimatedDurationMin: 90,
  },
  {
    id: 2,
    slug: 'meter-box-mcb-repair',
    name: 'Meter Box / MCB Repair',
    category: 'Distribution',
    description: 'MCB/RCCB tripping diagnosis, breaker replacement, and distribution board servicing.',
    icon: 'shield-alert',
    basePrice: 349,
    estimatedDurationMin: 45,
  },
  {
    id: 3,
    slug: 'bulb-tube-light-fixing',
    name: 'Bulb & Tube Light Fixing',
    category: 'Lighting',
    description: 'LED bulb, batten tube light, holder replacement, and ceiling panel light installation.',
    icon: 'lightbulb',
    basePrice: 149,
    estimatedDurationMin: 25,
  },
  {
    id: 4,
    slug: 'ceiling-wall-fan-repair',
    name: 'Ceiling/Wall Fan Repair',
    category: 'Appliances',
    description: 'Noise fix, speed issue diagnosis, regulator check, and ceiling or wall fan servicing.',
    icon: 'fan',
    basePrice: 249,
    estimatedDurationMin: 40,
  },
  {
    id: 5,
    slug: 'fan-capacitor-replacement',
    name: 'Fan Capacitor Replacement',
    category: 'Appliances',
    description: 'Fast replacement for slow-spinning ceiling or exhaust fans including capacitor check.',
    icon: 'cpu',
    basePrice: 199,
    estimatedDurationMin: 20,
  },
  {
    id: 6,
    slug: 'switchboard-socket-repair',
    name: 'Switchboard & Socket Repair',
    category: 'Switches',
    description: 'Modular switch replacement, loose socket fix, earthing check, and power plug install.',
    icon: 'plug-zap',
    basePrice: 179,
    estimatedDurationMin: 30,
  },
];

export function createDemoElectriciansNear(lat, lng) {
  return [
    {
      id: 101,
      name: 'Rajesh Sharma',
      phone: '+91 98450 11223',
      avatarUrl:
        'https://api.dicebear.com/8.x/initials/svg?seed=Rajesh%20Sharma&backgroundColor=facc15&textColor=111827',
      specialization: 'MCB, Wiring & Fault Tracing',
      experienceYears: 8,
      rating: 4.9,
      totalJobs: 412,
      isOnline: true,
      isAvailable: true,
      lat: lat + 0.0115,
      lng: lng + 0.0092,
      distanceKm: 1.6,
      etaMinutes: 5,
    },
    {
      id: 102,
      name: 'Imran Khan',
      phone: '+91 98450 33445',
      avatarUrl:
        'https://api.dicebear.com/8.x/initials/svg?seed=Imran%20Khan&backgroundColor=facc15&textColor=111827',
      specialization: 'Fans, Capacitors & Lighting',
      experienceYears: 5,
      rating: 4.8,
      totalJobs: 289,
      isOnline: true,
      isAvailable: true,
      lat: lat - 0.0085,
      lng: lng + 0.0124,
      distanceKm: 1.9,
      etaMinutes: 6,
    },
    {
      id: 103,
      name: 'Karthik Nair',
      phone: '+91 98450 66778',
      avatarUrl:
        'https://api.dicebear.com/8.x/initials/svg?seed=Karthik%20Nair&backgroundColor=facc15&textColor=111827',
      specialization: 'Switchboards & Power Sockets',
      experienceYears: 6,
      rating: 4.9,
      totalJobs: 341,
      isOnline: true,
      isAvailable: true,
      lat: lat + 0.0068,
      lng: lng - 0.0118,
      distanceKm: 1.4,
      etaMinutes: 4,
    },
  ];
}
