import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Zap, Loader2 } from 'lucide-react';
import MapView from './components/MapView';
import MapSearchBar from './components/MapSearchBar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import LoginPage from './components/LoginPage';
import ServiceDrawer from './components/ServiceDrawer';
import SearchingOverlay from './components/SearchingOverlay';
import LiveTrackingCard from './components/LiveTrackingCard';
import ElectricianDashboard from './components/ElectricianDashboard';
import BookingHistoryModal from './components/BookingHistoryModal';
import { useAuth } from './context/AuthContext';
import { api } from './services/api';
import { getSocket } from './services/socket';
import { fetchOsrmRoute, reverseGeocode, haversineKm } from './services/geoApi';
import {
  DEFAULT_CENTER,
  FALLBACK_SERVICES,
  createDemoElectriciansNear,
} from './data/fallbackData';

export default function App() {
  const { user, token, loading: authLoading, isAuthenticated, logout, updateElectricianLocal } =
    useAuth();

  // Theme & Shell Navigation State
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'map'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDrawerOpen, setServicesDrawerOpen] = useState(false);
  const [partnerPanelOpen, setPartnerPanelOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // API Connectivity
  const [backendOnline, setBackendOnline] = useState(false);

  // Location & Map
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [address, setAddress] = useState(DEFAULT_CENTER.address);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [shouldRecenter, setShouldRecenter] = useState(false);

  // Services & Nearby Electricians
  const [services, setServices] = useState(FALLBACK_SERVICES);
  const [electricians, setElectricians] = useState(() =>
    createDemoElectriciansNear(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng)
  );
  const [selectedItems, setSelectedItems] = useState({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Customer Active Booking & Live Tracking
  const [activeBooking, setActiveBooking] = useState(null);
  const [notifiedCount, setNotifiedCount] = useState(0);
  const [routeCoords, setRouteCoords] = useState([]);
  const [activeElectricianPos, setActiveElectricianPos] = useState(null);
  const [liveEtaMin, setLiveEtaMin] = useState(null);
  const [liveDistanceKm, setLiveDistanceKm] = useState(null);
  const [routeProgressPct, setRouteProgressPct] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const simIndexRef = useRef(0);
  const simTimerRef = useRef(null);
  const routeCoordsRef = useRef([]);
  const centerRef = useRef(center);

  useEffect(() => {
    routeCoordsRef.current = routeCoords;
  }, [routeCoords]);

  useEffect(() => {
    centerRef.current = center;
  }, [center]);

  // Electrician Partner Dashboard State
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [incomingJob, setIncomingJob] = useState(null);
  const [partnerActiveJob, setPartnerActiveJob] = useState(null);
  const [isStreamingGps, setIsStreamingGps] = useState(false);
  const partnerSimRef = useRef(null);

  const selectedServiceCount = Object.values(selectedItems).reduce((sum, q) => sum + (q || 0), 0);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Sync partner online status when user logs in
  useEffect(() => {
    if (user?.role === 'electrician' && user.electrician) {
      setPartnerOnline(Boolean(user.electrician.isOnline));
    }
  }, [user]);

  // Load services & nearby electricians from API (gracefully fall back to demo data)
  const loadInitialData = useCallback(async (lat, lng) => {
    try {
      const [svcRes, elecRes] = await Promise.all([
        api.getServices(),
        api.getNearbyElectricians(lat, lng),
      ]);
      setBackendOnline(true);
      if (svcRes.services?.length) setServices(svcRes.services);
      if (elecRes.electricians?.length) {
        setElectricians(elecRes.electricians);
      } else {
        setElectricians(createDemoElectriciansNear(lat, lng));
      }
    } catch {
      setBackendOnline(false);
      setServices(FALLBACK_SERVICES);
      setElectricians(createDemoElectriciansNear(lat, lng));
    }
  }, []);

  useEffect(() => {
    loadInitialData(center.lat, center.lng);
  }, [loadInitialData, center.lat, center.lng]);

  // Auto-detect user GPS once authenticated
  const detectGps = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported by this browser.', 'warn');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCenter({ lat, lng });
        setShouldRecenter(true);
        const resolved = await reverseGeocode(lat, lng);
        setAddress(resolved);
        setGpsLoading(false);
        showToast('GPS location detected!');
      },
      () => {
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      detectGps();
    }
  }, [isAuthenticated, detectGps]);

  // Compute OSRM route when an electrician accepts or tracking begins
  const loadRoute = useCallback(async (startLat, startLng, endLat, endLng) => {
    const route = await fetchOsrmRoute(startLat, startLng, endLat, endLng);
    setRouteCoords(route.coordinates);
    setActiveElectricianPos({ lat: startLat, lng: startLng });
    setLiveDistanceKm(route.distanceKm);
    setLiveEtaMin(route.durationMin);
    setRouteProgressPct(0);
    simIndexRef.current = 0;
    return route;
  }, []);

  // Stop simulation helper
  const stopSimulation = useCallback(() => {
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setIsSimulating(false);
  }, []);

  useEffect(() => () => stopSimulation(), [stopSimulation]);

  // Real-time Socket.io listeners (only when authenticated)
  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket(token);

    const onPresence = (data) => {
      setElectricians((prev) => {
        if (!data.isOnline) return prev.filter((e) => e.id !== data.id);
        const exists = prev.some((e) => e.id === data.id);
        if (exists) return prev.map((e) => (e.id === data.id ? { ...e, ...data } : e));
        return [...prev, data];
      });
    };

    const onLocationBroadcast = ({ electricianId, lat, lng }) => {
      setElectricians((prev) =>
        prev.map((e) => (e.id === electricianId ? { ...e, lat, lng } : e))
      );
    };

    const onIncomingBooking = (payload) => {
      setIncomingJob(payload);
      showToast('New electrical job request received!', 'info');
    };

    const onBookingAccepted = async ({ booking }) => {
      setActiveBooking(booking);
      setServicesDrawerOpen(false);
      showToast(`${booking.electrician?.name || 'An electrician'} accepted your request!`, 'info');
      const fallbackCenter = centerRef.current;
      const startLat =
        booking.electricianStartLat ?? booking.electrician?.lat ?? fallbackCenter.lat + 0.012;
      const startLng =
        booking.electricianStartLng ?? booking.electrician?.lng ?? fallbackCenter.lng + 0.01;
      await loadRoute(startLat, startLng, booking.customerLat, booking.customerLng);
    };

    const onBookingLocation = ({ lat, lng, etaMinutes, distanceKm }) => {
      setActiveElectricianPos({ lat, lng });
      if (etaMinutes != null) setLiveEtaMin(etaMinutes);
      if (distanceKm != null) setLiveDistanceKm(distanceKm);
      const coords = routeCoordsRef.current;
      if (coords.length > 1) {
        const totalDist = haversineKm(
          coords[0][0],
          coords[0][1],
          coords[coords.length - 1][0],
          coords[coords.length - 1][1]
        );
        const currCenter = centerRef.current;
        const remaining = distanceKm ?? haversineKm(lat, lng, currCenter.lat, currCenter.lng);
        const pct = totalDist > 0 ? Math.min(100, Math.max(0, (1 - remaining / totalDist) * 100)) : 0;
        setRouteProgressPct(pct);
      }
    };

    const onStatusUpdated = ({ booking }) => {
      setActiveBooking((prev) => (prev?.id === booking.id ? booking : prev));
      setPartnerActiveJob((prev) => (prev?.id === booking.id ? booking : prev));
      if (booking.status === 'completed') {
        stopSimulation();
        showToast('Service completed! Thank you for using VoltGo.');
      }
    };

    socket.on('electrician:presence', onPresence);
    socket.on('electrician:location_broadcast', onLocationBroadcast);
    socket.on('booking:incoming', onIncomingBooking);
    socket.on('booking:accepted', onBookingAccepted);
    socket.on('booking:location_update', onBookingLocation);
    socket.on('booking:status_updated', onStatusUpdated);

    return () => {
      socket.off('electrician:presence', onPresence);
      socket.off('electrician:location_broadcast', onLocationBroadcast);
      socket.off('booking:incoming', onIncomingBooking);
      socket.off('booking:accepted', onBookingAccepted);
      socket.off('booking:location_update', onBookingLocation);
      socket.off('booking:status_updated', onStatusUpdated);
    };
  }, [isAuthenticated, token, loadRoute, showToast, stopSimulation]);

  // Navigation Handlers
  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'map') {
      // Pure clean map-only view when clicking Live Map
      setServicesDrawerOpen(false);
      setPartnerPanelOpen(false);
    }
  };

  const handleToggleServicesDrawer = () => {
    setPartnerPanelOpen(false);
    if (activeTab !== 'map') {
      setActiveTab('map');
      setServicesDrawerOpen(true);
    } else {
      setServicesDrawerOpen((open) => !open);
    }
  };

  const handleTogglePartnerPanel = () => {
    setServicesDrawerOpen(false);
    if (activeTab !== 'map') {
      setActiveTab('map');
      setPartnerPanelOpen(true);
    } else {
      setPartnerPanelOpen((open) => !open);
    }
  };

  const handleQuickSelectService = (serviceId) => {
    setSelectedItems((prev) => ({
      ...prev,
      [serviceId]: prev[serviceId] ? prev[serviceId] : 1,
    }));
    setPartnerPanelOpen(false);
    setActiveTab('map');
    setServicesDrawerOpen(true);
  };

  const handleLogout = () => {
    stopSimulation();
    clearInterval(partnerSimRef.current);
    setActiveBooking(null);
    setPartnerActiveJob(null);
    setIncomingJob(null);
    setRouteCoords([]);
    setActiveElectricianPos(null);
    setServicesDrawerOpen(false);
    setPartnerPanelOpen(false);
    setActiveTab('dashboard');
    logout();
  };

  // Move customer pin on map click/drag
  const handleMovePin = async (lat, lng) => {
    setCenter({ lat, lng });
    const resolved = await reverseGeocode(lat, lng);
    setAddress(resolved);
  };

  // Service selection handlers
  const handleToggleService = (serviceId) => {
    setSelectedItems((prev) => ({
      ...prev,
      [serviceId]: prev[serviceId] ? 0 : 1,
    }));
  };

  const handleChangeQuantity = (serviceId, qty) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[serviceId];
      else next[serviceId] = Math.min(20, qty);
      return next;
    });
  };

  // Simulate Electrician Accepting
  const triggerSimulatedAccept = useCallback(
    async (bookingToAccept) => {
      const targetBooking = bookingToAccept || activeBooking;
      if (!targetBooking) return;

      const nearest =
        electricians[0] || createDemoElectriciansNear(center.lat, center.lng)[0];

      const acceptedBooking = {
        ...targetBooking,
        status: 'en_route',
        electricianId: nearest.id,
        electrician: nearest,
        electricianStartLat: nearest.lat,
        electricianStartLng: nearest.lng,
        estimatedEtaMin: nearest.etaMinutes || 5,
        distanceKm: nearest.distanceKm || 1.6,
      };
      setActiveBooking(acceptedBooking);
      setServicesDrawerOpen(false);
      await loadRoute(nearest.lat, nearest.lng, targetBooking.customerLat, targetBooking.customerLng);
      showToast(`${nearest.name} is on the way!`);
    },
    [activeBooking, electricians, center.lat, center.lng, loadRoute, showToast]
  );

  // Confirm & Broadcast Booking
  const handleConfirmBooking = async () => {
    const chosen = services
      .filter((s) => (selectedItems[s.id] || 0) > 0)
      .map((s) => ({
        serviceId: s.id,
        name: s.name,
        quantity: selectedItems[s.id],
        unitPrice: s.basePrice,
        lineTotal: s.basePrice * selectedItems[s.id],
      }));

    if (chosen.length === 0) return;

    setSubmitting(true);
    const estTotal = chosen.reduce((acc, i) => acc + i.lineTotal, 0);

    try {
      if (backendOnline && user?.role === 'customer') {
        const res = await api.createBooking({
          items: chosen.map((c) => ({ serviceId: c.serviceId, quantity: c.quantity })),
          pickupAddress: address,
          customerLat: center.lat,
          customerLng: center.lng,
          notes,
        });
        setActiveBooking(res.booking);
        setServicesDrawerOpen(false);
        setNotifiedCount(res.notifiedElectricians || electricians.length);
        getSocket(token).emit('booking:join', { bookingId: res.booking.id });
        showToast('Booking broadcast to nearby electricians!');
      } else {
        const demoBooking = {
          id: Date.now(),
          bookingCode: `VG-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
          status: 'pending',
          pickupAddress: address,
          customerLat: center.lat,
          customerLng: center.lng,
          estimatedTotal: estTotal,
          startOtp: String(Math.floor(1000 + Math.random() * 9000)),
          items: chosen,
          notes,
        };
        setActiveBooking(demoBooking);
        setServicesDrawerOpen(false);
        setNotifiedCount(electricians.length);
        showToast('Demo broadcast started! Click simulate or wait 3s...');
        setTimeout(() => {
          setActiveBooking((curr) => {
            if (curr?.id === demoBooking.id && curr.status === 'pending') {
              triggerSimulatedAccept(demoBooking);
            }
            return curr;
          });
        }, 3000);
      }
    } catch (err) {
      showToast(err.message || 'Could not create booking', 'warn');
    } finally {
      setSubmitting(false);
    }
  };

  // Start / Pause smooth GPS movement along OSRM route coordinates
  const handleToggleSimulation = () => {
    if (isSimulating) {
      stopSimulation();
      return;
    }
    if (routeCoords.length < 2) return;

    setIsSimulating(true);
    const totalPoints = routeCoords.length;
    const stepSize = Math.max(1, Math.floor(totalPoints / 35));

    simTimerRef.current = setInterval(() => {
      simIndexRef.current = Math.min(totalPoints - 1, simIndexRef.current + stepSize);
      const [lat, lng] = routeCoords[simIndexRef.current];
      const pct = Math.round((simIndexRef.current / (totalPoints - 1)) * 100);
      const remDist = haversineKm(lat, lng, center.lat, center.lng);
      const remEta = remDist <= 0.08 ? 0 : Math.max(1, Math.round((remDist / 24) * 60));

      setActiveElectricianPos({ lat, lng });
      setRouteProgressPct(pct);
      setLiveDistanceKm(Number(remDist.toFixed(2)));
      setLiveEtaMin(remEta);

      if (backendOnline && activeBooking?.id) {
        getSocket(token).emit('electrician:location_update', {
          electricianId: activeBooking.electricianId,
          bookingId: activeBooking.id,
          lat,
          lng,
          distanceKm: remDist,
          etaMinutes: remEta,
        });
      }

      if (simIndexRef.current >= totalPoints - 1) {
        stopSimulation();
        setActiveBooking((prev) => (prev ? { ...prev, status: 'arrived' } : prev));
        showToast('Your electrician has arrived! Share your OTP to start work.');
      }
    }, 650);
  };

  const handleResetSimulation = () => {
    stopSimulation();
    simIndexRef.current = 0;
    if (routeCoords.length > 0) {
      const [startLat, startLng] = routeCoords[0];
      setActiveElectricianPos({ lat: startLat, lng: startLng });
      const dist = haversineKm(startLat, startLng, center.lat, center.lng);
      setLiveDistanceKm(Number(dist.toFixed(2)));
      setLiveEtaMin(Math.max(1, Math.round((dist / 24) * 60)));
    }
    setRouteProgressPct(0);
    setActiveBooking((prev) => (prev ? { ...prev, status: 'en_route' } : prev));
  };

  const handleCancelBooking = async () => {
    stopSimulation();
    if (backendOnline && activeBooking?.id && activeBooking.status !== 'completed') {
      try {
        await api.updateBookingStatus(activeBooking.id, 'cancelled');
      } catch {
        // Ignore if demo booking
      }
    }
    setActiveBooking(null);
    setRouteCoords([]);
    setActiveElectricianPos(null);
    setRouteProgressPct(0);
    setSelectedItems({});
    setNotes('');
  };

  const handleCompleteDemo = () => {
    stopSimulation();
    setActiveBooking((prev) => (prev ? { ...prev, status: 'completed' } : prev));
    showToast('Service marked complete!');
  };

  // Electrician Dashboard Actions
  const handleTogglePartnerOnline = async () => {
    const next = !partnerOnline;
    setPartnerOnline(next);

    if (backendOnline && user?.role === 'electrician') {
      try {
        await api.updateElectricianStatus(next, center.lat + 0.008, center.lng + 0.006);
        const socket = getSocket(token);
        socket.emit(next ? 'electrician:go_online' : 'electrician:go_offline', {
          electricianId: user.electrician?.id,
          lat: center.lat + 0.008,
          lng: center.lng + 0.006,
        });
        updateElectricianLocal({ isOnline: next });
      } catch (err) {
        showToast(err.message || 'Could not update online status', 'warn');
      }
    }
    showToast(next ? 'You are now ONLINE for jobs!' : 'You are now Offline.');
  };

  const handlePartnerAccept = async (job) => {
    const startLat = center.lat + 0.011;
    const startLng = center.lng + 0.009;
    try {
      if (backendOnline && user?.role === 'electrician' && job.id < 1000000000) {
        const res = await api.acceptBooking(job.id, startLat, startLng);
        setPartnerActiveJob(res.booking);
        getSocket(token).emit('booking:join', { bookingId: job.id });
      } else {
        setPartnerActiveJob({ ...job, status: 'en_route' });
      }
      setIncomingJob(null);
      await loadRoute(startLat, startLng, job.customerLat || center.lat, job.customerLng || center.lng);
      showToast('Job accepted! Head to the customer location.');
    } catch (err) {
      showToast(err.message || 'Could not accept job', 'warn');
    }
  };

  const handlePartnerVerifyOtp = async (bookingId, otp) => {
    if (backendOnline && user?.role === 'electrician' && bookingId < 1000000000) {
      const res = await api.verifyBookingOtp(bookingId, otp);
      setPartnerActiveJob(res.booking);
      showToast('OTP verified! Work started.');
      return;
    }
    setPartnerActiveJob((prev) =>
      prev ? { ...prev, status: 'in_progress', otpVerified: true } : prev
    );
    showToast('Demo OTP verified! Work started.');
  };

  const handlePartnerUpdateStatus = async (bookingId, status) => {
    if (backendOnline && user?.role === 'electrician' && bookingId < 1000000000) {
      const res = await api.updateBookingStatus(bookingId, status);
      if (status === 'completed') {
        setPartnerActiveJob(null);
        setRouteCoords([]);
        setIsStreamingGps(false);
        clearInterval(partnerSimRef.current);
      } else {
        setPartnerActiveJob(res.booking);
      }
      showToast(`Booking status updated to ${status.replace('_', ' ')}`);
      return;
    }
    if (status === 'completed') {
      setPartnerActiveJob(null);
      setRouteCoords([]);
      setIsStreamingGps(false);
      clearInterval(partnerSimRef.current);
      showToast('Job completed! Payment recorded.');
    } else {
      setPartnerActiveJob((prev) => (prev ? { ...prev, status } : prev));
    }
  };

  const handleTogglePartnerGps = () => {
    if (isStreamingGps) {
      clearInterval(partnerSimRef.current);
      setIsStreamingGps(false);
      return;
    }
    if (routeCoords.length < 2 || !partnerActiveJob) return;
    setIsStreamingGps(true);
    let idx = 0;
    const step = Math.max(1, Math.floor(routeCoords.length / 25));

    partnerSimRef.current = setInterval(() => {
      idx = Math.min(routeCoords.length - 1, idx + step);
      const [lat, lng] = routeCoords[idx];
      setActiveElectricianPos({ lat, lng });

      const remDist = haversineKm(
        lat,
        lng,
        partnerActiveJob.customerLat || center.lat,
        partnerActiveJob.customerLng || center.lng
      );
      getSocket(token).emit('electrician:location_update', {
        electricianId: user?.electrician?.id || 101,
        bookingId: partnerActiveJob.id,
        lat,
        lng,
        distanceKm: remDist,
        etaMinutes: Math.max(0, Math.round((remDist / 24) * 60)),
      });

      if (idx >= routeCoords.length - 1) {
        clearInterval(partnerSimRef.current);
        setIsStreamingGps(false);
        showToast('Reached customer doorstep!');
      }
    }, 800);
  };

  const handleTriggerTestJob = () => {
    setIncomingJob({
      booking: {
        id: Date.now(),
        bookingCode: `VG-${Math.random().toString(16).slice(2, 7).toUpperCase()}`,
        pickupAddress: address,
        customerLat: center.lat,
        customerLng: center.lng,
        estimatedTotal: 548,
        customer: { name: 'Ananya Verma' },
        items: [
          { quantity: 1, name: 'Meter Box / MCB Repair' },
          { quantity: 1, name: 'Fan Capacitor Replacement' },
        ],
      },
      distanceKm: 1.4,
      etaMinutes: 4,
    });
  };

  // Initial token verification splash
  if (authLoading) {
    return (
      <div className="h-screen w-screen bg-zinc-950 flex flex-col items-center justify-center gap-4 text-white">
        <div className="w-14 h-14 rounded-2xl bg-volt-400 text-zinc-950 flex items-center justify-center shadow-lg shadow-volt-400/20">
          <Zap className="w-8 h-8 fill-zinc-950" />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin text-volt-400" />
          Loading VoltGo...
        </div>
      </div>
    );
  }

  // Auth Gate: Login page ALWAYS appears first before entering the app
  if (!isAuthenticated) {
    return (
      <LoginPage
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        backendOnline={backendOnline}
        onSuccess={(loggedInUser) => {
          setActiveTab('dashboard');
          setServicesDrawerOpen(false);
          setPartnerPanelOpen(false);
          showToast(`Welcome, ${loggedInUser.name}!`);
        }}
      />
    );
  }

  const isElectrician = user?.role === 'electrician';
  const showServicesDrawer = activeTab === 'map' && servicesDrawerOpen && !activeBooking;
  const showPartnerPanel = activeTab === 'map' && partnerPanelOpen;
  const showSearching = activeTab === 'map' && activeBooking?.status === 'pending' && !showPartnerPanel;
  const showTracking =
    activeTab === 'map' &&
    activeBooking &&
    activeBooking.status !== 'pending' &&
    !showPartnerPanel;
  const hasMapOverlay = showServicesDrawer || showPartnerPanel || showSearching || showTracking;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-100 dark:bg-zinc-950">
      {/* Persistent Side Menu Bar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        servicesDrawerOpen={servicesDrawerOpen}
        onToggleServicesDrawer={handleToggleServicesDrawer}
        partnerPanelOpen={partnerPanelOpen}
        onTogglePartnerPanel={handleTogglePartnerPanel}
        onOpenHistory={() => setHistoryModalOpen(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={user}
        onLogout={handleLogout}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        backendOnline={backendOnline}
        selectedServiceCount={selectedServiceCount}
        hasActiveBooking={Boolean(activeBooking || partnerActiveJob)}
        hasIncomingJob={Boolean(incomingJob)}
      />

      {/* Main Content Workspace */}
      <main className="relative flex-1 h-full overflow-hidden">
        {/* Toast Notification Pill */}
        {toast && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-950 text-white border border-volt-400/70 shadow-float text-xs font-bold flex items-center gap-2 animate-slide-up pointer-events-none whitespace-nowrap">
            <span
              className={`w-2 h-2 rounded-full ${
                toast.type === 'warn' ? 'bg-rose-400' : 'bg-volt-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        )}

        {activeTab === 'dashboard' ? (
          <DashboardView
            user={user}
            services={services}
            nearbyCount={electricians.filter((e) => e.isOnline).length}
            address={address}
            activeBooking={activeBooking}
            partnerOnline={partnerOnline}
            onTogglePartnerOnline={handleTogglePartnerOnline}
            partnerActiveJob={partnerActiveJob}
            incomingJob={incomingJob}
            backendOnline={backendOnline}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenMap={() => handleSelectTab('map')}
            onOpenServices={() => {
              setPartnerPanelOpen(false);
              setActiveTab('map');
              setServicesDrawerOpen(true);
            }}
            onOpenPartnerPanel={() => {
              setServicesDrawerOpen(false);
              setActiveTab('map');
              setPartnerPanelOpen(true);
            }}
            onQuickSelectService={handleQuickSelectService}
            onSelectBooking={(booking) => {
              setServicesDrawerOpen(false);
              setActiveTab('map');
              if (isElectrician) {
                setPartnerActiveJob(booking);
                setPartnerPanelOpen(true);
              } else {
                setActiveBooking(booking);
              }
            }}
            onOpenHistory={() => setHistoryModalOpen(true)}
          />
        ) : (
          /* Pure Live Map View — Services only open when clicked from Side Menu */
          <div className="relative h-full w-full">
            <MapView
              center={center}
              electricians={electricians}
              activeBooking={showPartnerPanel ? partnerActiveJob : activeBooking}
              activeElectricianPos={activeElectricianPos}
              routeCoords={routeCoords}
              liveEtaMin={liveEtaMin}
              shouldRecenter={shouldRecenter}
              onRecentered={() => setShouldRecenter(false)}
              onMovePin={handleMovePin}
              allowPinMove={!showPartnerPanel && !activeBooking}
              hasOverlay={hasMapOverlay}
            />

            <MapSearchBar
              address={address}
              onSelectAddress={({ lat, lng, address: label }) => {
                setCenter({ lat, lng });
                setAddress(label);
                setShouldRecenter(true);
              }}
              onRecenterGps={detectGps}
              gpsLoading={gpsLoading}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onOpenServices={handleToggleServicesDrawer}
              showServicesHint={!showServicesDrawer && !showPartnerPanel && !activeBooking}
              selectedServiceCount={selectedServiceCount}
            />

            {/* Side-Menu Triggered Services Drawer */}
            {showServicesDrawer && (
              <ServiceDrawer
                services={services}
                selectedItems={selectedItems}
                onToggleService={handleToggleService}
                onChangeQuantity={handleChangeQuantity}
                nearbyCount={electricians.filter((e) => e.isOnline).length}
                address={address}
                notes={notes}
                onChangeNotes={setNotes}
                onConfirm={handleConfirmBooking}
                submitting={submitting}
                backendOnline={backendOnline}
                onClose={() => setServicesDrawerOpen(false)}
              />
            )}

            {/* Side-Menu Triggered Partner Console (for Electricians) */}
            {showPartnerPanel && (
              <ElectricianDashboard
                user={user}
                isOnline={partnerOnline}
                onToggleOnline={handleTogglePartnerOnline}
                incomingJob={incomingJob}
                onAcceptJob={handlePartnerAccept}
                onRejectJob={() => setIncomingJob(null)}
                activeJob={partnerActiveJob}
                onVerifyOtp={handlePartnerVerifyOtp}
                onUpdateJobStatus={handlePartnerUpdateStatus}
                isStreamingGps={isStreamingGps}
                onToggleGpsStream={handleTogglePartnerGps}
                onOpenAuth={() => {}}
                onCreateTestJob={handleTriggerTestJob}
                backendOnline={backendOnline}
                onClose={() => setPartnerPanelOpen(false)}
              />
            )}

            {/* Active Customer Booking Overlays */}
            {showSearching && (
              <SearchingOverlay
                booking={activeBooking}
                notifiedCount={notifiedCount}
                onCancel={handleCancelBooking}
                onQuickSimulateAccept={() => triggerSimulatedAccept(activeBooking)}
              />
            )}

            {showTracking && (
              <LiveTrackingCard
                booking={activeBooking}
                liveEtaMin={liveEtaMin}
                liveDistanceKm={liveDistanceKm}
                progressPct={routeProgressPct}
                isSimulating={isSimulating}
                onToggleSimulation={handleToggleSimulation}
                onResetSimulation={handleResetSimulation}
                onCancel={handleCancelBooking}
                onCompleteDemo={handleCompleteDemo}
              />
            )}
          </div>
        )}
      </main>

      {/* Booking History Modal */}
      <BookingHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        onSelectBooking={(booking) => {
          setServicesDrawerOpen(false);
          setActiveTab('map');
          if (isElectrician) {
            setPartnerActiveJob(booking);
            setPartnerPanelOpen(true);
          } else {
            setActiveBooking(booking);
          }
        }}
      />
    </div>
  );
}
