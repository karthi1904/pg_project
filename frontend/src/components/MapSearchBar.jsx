import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Crosshair, X, Loader2, MapPin, Wrench } from 'lucide-react';
import { searchAddresses } from '../services/geoApi';

export default function MapSearchBar({
  address,
  onSelectAddress,
  onRecenterGps,
  gpsLoading,
  onOpenMobileMenu,
  onOpenServices,
  showServicesHint = false,
  selectedServiceCount = 0,
}) {
  const [query, setQuery] = useState(address || '');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setQuery(address || '');
  }, [address]);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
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
    const label = item.shortLabel || item.label;
    setQuery(label);
    setDropdownOpen(false);
    setResults([]);
    onSelectAddress({ lat: item.lat, lng: item.lng, address: label });
  };

  return (
    <div
      ref={wrapperRef}
      className="absolute top-3 left-3 right-3 z-20 flex items-center gap-2 pointer-events-none"
    >
      {/* Mobile Sidebar Hamburger */}
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="md:hidden pointer-events-auto p-2.5 rounded-2xl bg-zinc-950 text-volt-400 border border-zinc-800 shadow-float shrink-0"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Clean Floating Search Pill */}
      <div className="relative flex-1 max-w-md pointer-events-auto">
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

        {/* Autocomplete Dropdown */}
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

      {/* Compact Services Quick Button (mobile / optional hint when drawer closed) */}
      {showServicesHint && (
        <button
          type="button"
          onClick={onOpenServices}
          className="md:hidden pointer-events-auto ml-auto flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-volt-400 text-zinc-950 text-xs font-extrabold shadow-float shrink-0"
        >
          <Wrench className="w-4 h-4" />
          {selectedServiceCount > 0 && <span>{selectedServiceCount}</span>}
        </button>
      )}
    </div>
  );
}
