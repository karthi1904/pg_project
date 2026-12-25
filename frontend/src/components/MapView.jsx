import React, { useEffect, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';

// Custom pulsing user GPS pin
const userPinIcon = L.divIcon({
  className: '',
  html: `
    <div class="volt-user-pin">
      <div class="volt-user-pin-pulse"></div>
      <div class="volt-user-pin-core"></div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Custom SVG electrician marker (idle vs active en-route)
function createElectricianIcon({ active = false, etaMinutes = null }) {
  const boltSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${active ? 22 : 18}" height="${
    active ? 22 : 18
  }" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
    </svg>
  `;
  const tagHtml =
    active && etaMinutes != null
      ? `<span class="volt-elec-pin-tag">${etaMinutes <= 0 ? 'HERE' : `${etaMinutes}m`}</span>`
      : '';

  return L.divIcon({
    className: '',
    html: `
      <div class="volt-elec-pin ${active ? 'volt-elec-pin-active' : ''}">
        <div class="volt-elec-pin-badge">${boltSvg}</div>
        ${tagHtml}
      </div>
    `,
    iconSize: [active ? 48 : 40, active ? 64 : 42],
    iconAnchor: [active ? 24 : 20, active ? 24 : 20],
  });
}

function MapViewportController({ center, routeCoords, shouldRecenter, onRecentered, hasOverlay }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [map]);

  useEffect(() => {
    if (routeCoords && routeCoords.length > 1) {
      const bounds = L.latLngBounds(routeCoords);
      map.fitBounds(bounds, {
        paddingTopLeft: [window.innerWidth >= 768 && hasOverlay ? 440 : 40, 100],
        paddingBottomRight: [40, window.innerWidth >= 768 ? 60 : hasOverlay ? 280 : 60],
        maxZoom: 16,
        animate: true,
        duration: 0.8,
      });
    }
  }, [map, routeCoords, hasOverlay]);

  useEffect(() => {
    if (shouldRecenter && center) {
      map.flyTo([center.lat, center.lng], 15, { duration: 0.9 });
      onRecentered?.();
    }
  }, [map, center, shouldRecenter, onRecentered]);

  return null;
}

function MapClickHandler({ allowPinMove, onMovePin }) {
  useMapEvents({
    click(e) {
      if (allowPinMove && onMovePin) {
        onMovePin(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function MapView({
  center,
  electricians = [],
  activeBooking = null,
  activeElectricianPos = null,
  routeCoords = [],
  liveEtaMin = null,
  shouldRecenter = false,
  onRecentered,
  onMovePin,
  allowPinMove = true,
  hasOverlay = false,
}) {
  const routeKey = useMemo(() => {
    if (!routeCoords || routeCoords.length < 2) return 'none';
    const first = routeCoords[0];
    const last = routeCoords[routeCoords.length - 1];
    return `${routeCoords.length}-${first[0].toFixed(3)}-${last[0].toFixed(3)}`;
  }, [routeCoords]);

  const activeElecIcon = useMemo(
    () => createElectricianIcon({ active: true, etaMinutes: liveEtaMin }),
    [liveEtaMin]
  );

  const idleElecIcon = useMemo(
    () => createElectricianIcon({ active: false }),
    []
  );

  const hasActiveTracker =
    activeBooking &&
    ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeBooking.status) &&
    activeElectricianPos;

  return (
    <div className="absolute inset-0 h-full w-full z-0">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={14}
        zoomControl={false}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          className="volt-map-tiles"
        />

        <ZoomControl position="bottomright" />

        <MapViewportController
          center={center}
          routeCoords={hasActiveTracker ? routeCoords : null}
          shouldRecenter={shouldRecenter}
          onRecentered={onRecentered}
          hasOverlay={hasOverlay}
          key={routeKey === 'none' ? 'idle' : 'active'}
        />

        <MapClickHandler allowPinMove={allowPinMove && !hasActiveTracker} onMovePin={onMovePin} />

        {/* Customer Location Marker */}
        <Marker
          position={[center.lat, center.lng]}
          icon={userPinIcon}
          draggable={allowPinMove && !hasActiveTracker}
          eventHandlers={{
            dragend: (e) => {
              const { lat, lng } = e.target.getLatLng();
              onMovePin?.(lat, lng);
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -14]} className="volt-leaflet-tooltip">
            Your service location
          </Tooltip>
        </Marker>

        {/* OSRM Route Path (Dual-layer Ola-style glow + crisp core line) */}
        {routeCoords.length > 1 && (
          <>
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#111113',
                weight: 9,
                opacity: 0.72,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#facc15',
                weight: 5,
                opacity: 1,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </>
        )}

        {/* Active Tracked Electrician Marker */}
        {hasActiveTracker && (
          <Marker
            position={[activeElectricianPos.lat, activeElectricianPos.lng]}
            icon={activeElecIcon}
            zIndexOffset={1000}
          >
            <Tooltip direction="top" offset={[0, -28]} className="volt-leaflet-tooltip">
              {activeBooking.electrician?.name || 'Electrician'}
              {liveEtaMin != null ? ` • ${liveEtaMin <= 0 ? 'Arrived' : `${liveEtaMin} min`}` : ''}
            </Tooltip>
          </Marker>
        )}

        {/* Nearby Online Electricians (hidden if actively tracking one) */}
        {!hasActiveTracker &&
          electricians
            .filter((e) => e.isOnline && e.lat != null && e.lng != null)
            .map((elec) => (
              <Marker
                key={elec.id}
                position={[elec.lat, elec.lng]}
                icon={idleElecIcon}
              >
                <Tooltip direction="top" offset={[0, -22]} className="volt-leaflet-tooltip">
                  <div>
                    <div className="font-bold">{elec.name}</div>
                    <div className="text-[10px] text-volt-400">
                      ★ {elec.rating} • {elec.etaMinutes ?? 5} min away
                    </div>
                  </div>
                </Tooltip>
              </Marker>
            ))}
      </MapContainer>
    </div>
  );
}
