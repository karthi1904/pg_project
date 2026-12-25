import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Search,
  Crosshair,
  Sun,
  Moon,
  User,
  Wrench,
  Clock,
  LogOut,
  X,
  Loader2,
  MapPin,
} from 'lucide-react';
import { searchAddresses } from '../services/geoApi';

export default function TopBar({
  address,
  onSelectAddress,
  onRecenterGps,
  gpsLoading,
  darkMode,
  onToggleDarkMode,
  viewMode,
  onChangeViewMode,
  user,
  onOpenAuth,
  onOpenHistory,
  onLogout,
  backendOnline,
}) {
  const [query, setQuery] = useState(address || '');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setQuery(address || '');
  }, [address]);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!dropdownOpen || query.trim().length < 3 || query === address) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const items = await searchAddresses(query);
        setResults(items);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query, dropdownOpen, address]);

  const handlePick = (item) => {
    setQuery(item.shortLabel || item.label);
    setDropdownOpen(false);
    setResults([]);
    onSelectAddress({ lat: item.lat, lng: item.lng, address: item.shortLabel || item.label });
  };

  return (
    <header
      ref={wrapperRef}
      className="fixed top-3 left-3 right-3 z-20 flex flex-col md:flex-row md:items-center gap-2 pointer-events-none"
    >
      {/* Left: Brand + Search Bar */}
      <div className="flex items-center gap-2 flex-1 max-w-2xl pointer-events-auto">
        {/* Brand Pill */}
        <div className="flex items-center gap-2 bg-zinc-950 text-white px-3.5 py-2.5 rounded-2xl shadow-float shrink-0 border border-zinc-800">
          <div className="w-7 h-7 rounded-xl bg-volt-400 text-zinc-950 flex items-center justify-center">
            <Zap className="w-4 h-4 fill-zinc-950" />
          </div>
          <div className="leading-none hidden sm:block">
            <div className="font-extrabold text-sm tracking-tight">
              Volt<span className="text-volt-400">Go</span>
            </div>
            <div className="text-[9px] text-zinc-400 font-medium flex items-center gap-1 mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {backendOnline ? 'Live' : 'Demo'}
            </div>
          </div>
        </div>

        {/* Nominatim Search Pill */}
        <div className="relative flex-1">
          <div className="flex items-center bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-float px-3 py-2 focus-within:ring-2 focus-within:ring-volt-400 transition">
            <Search className="w-4 h-4 text-zinc-400 shrink-0 mr-2" />
            <input
              type="text"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search street, area, or landmark..."
              className="w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none truncate"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                }}
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onRecenterGps}
              className="ml-1 p-1.5 rounded-xl bg-volt-400/20 hover:bg-volt-400 text-zinc-900 dark:text-volt-300 dark:hover:text-zinc-950 transition shrink-0"
              title="Use current GPS location"
            >
              {gpsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Search Autocomplete Dropdown */}
          {dropdownOpen && (searching || results.length > 0) && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-float overflow-hidden max-h-64 overflow-y-auto volt-scroll">
              {searching && (
                <div className="px-4 py-3 text-xs text-zinc-500 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-volt-500" />
                  Searching OpenStreetMap...
                </div>
              )}
              {!searching &&
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePick(item)}
                    className="w-full text-left px-4 py-2.5 hover:bg-volt-50 dark:hover:bg-zinc-800 flex items-start gap-2.5 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800 transition"
                  >
                    <MapPin className="w-4 h-4 text-volt-500 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {item.shortLabel}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {item.label}
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: View Switcher, Theme & Auth */}
      <div className="flex items-center justify-between md:justify-end gap-2 pointer-events-auto">
        {/* Customer / Electrician Toggle */}
        <div className="flex items-center bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-float">
          <button
            type="button"
            onClick={() => onChangeViewMode('customer')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              viewMode === 'customer'
                ? 'bg-zinc-950 text-volt-400 dark:bg-volt-400 dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Book</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('electrician')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              viewMode === 'electrician'
                ? 'bg-zinc-950 text-volt-400 dark:bg-volt-400 dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Partner</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Dark/Light Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="p-2.5 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-volt-400 shadow-float hover:scale-105 transition"
            title={darkMode ? 'Switch to light map' : 'Switch to dark map'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Profile / Sign In */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 shadow-float hover:border-volt-400 transition"
              >
                <img
                  src={
                    user.avatarUrl ||
                    `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(
                      user.name
                    )}&backgroundColor=facc15&textColor=111827`
                  }
                  alt={user.name}
                  className="w-7 h-7 rounded-xl object-cover"
                />
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 hidden sm:inline max-w-[96px] truncate">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-float overflow-hidden">
                  <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {user.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 capitalize">
                      {user.role} • {user.phone}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenHistory();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                  >
                    <Clock className="w-3.5 h-3.5 text-volt-500" />
                    My Bookings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold shadow-float transition"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
