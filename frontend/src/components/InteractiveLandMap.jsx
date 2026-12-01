import React, { useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Rectangle,
  Polyline,
  Polygon,
  Marker,
  Popup,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Pusat koordinat pesisir Desa Kohod, Kab. Tangerang
const KOHOD_CENTER = [-6.0135, 106.6891];

// Garis batas pantai Desa Kohod (Utara garis = PERAIRAN, Selatan garis = DARAT)
const COASTLINE_POINTS = [
  [-6.0162, 106.6720],
  [-6.0150, 106.6810],
  [-6.0142, 106.6891],
  [-6.0134, 106.6975],
  [-6.0125, 106.7060],
];

// Poligon zona perairan (Laut Jawa)
const SEA_ZONE_POLYGON = [
  [-6.0020, 106.6720],
  [-6.0020, 106.7060],
  [-6.0125, 106.7060],
  [-6.0134, 106.6975],
  [-6.0142, 106.6891],
  [-6.0150, 106.6810],
  [-6.0162, 106.6720],
];

const rejectedAlertIcon = L.divIcon({
  className: 'custom-rejected-marker',
  html: `
    <div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;width:22px;height:22px;border-radius:9999px;background:rgba(220,38,38,0.45);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#dc2626;border:2px solid #ffffff;box-shadow:0 0 6px rgba(0,0,0,0.5);"></span>
    </div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const selectedPinIcon = L.divIcon({
  className: 'custom-selected-pin',
  html: `
    <div style="width:18px;height:18px;border-radius:9999px;background:#0B1F3A;border:3px solid #fbbf24;box-shadow:0 2px 6px rgba(0,0,0,0.6);"></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function getCoastlineLatAtLng(lng) {
  if (lng <= COASTLINE_POINTS[0][1]) return COASTLINE_POINTS[0][0];
  const last = COASTLINE_POINTS[COASTLINE_POINTS.length - 1];
  if (lng >= last[1]) return last[0];

  for (let i = 0; i < COASTLINE_POINTS.length - 1; i++) {
    const [lat1, lng1] = COASTLINE_POINTS[i];
    const [lat2, lng2] = COASTLINE_POINTS[i + 1];
    if (lng >= lng1 && lng <= lng2) {
      const ratio = (lng - lng1) / (lng2 - lng1);
      return lat1 + ratio * (lat2 - lat1);
    }
  }
  return -6.0142;
}

function MapClickHandler({ selectable, certificates, onSelectLocation }) {
  useMapEvents({
    click(e) {
      if (!selectable || !onSelectLocation) return;

      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));

      const boundaryLat = getCoastlineLatAtLng(lng);
      const detectedZone = lat > boundaryLat ? 'PERAIRAN' : 'DARAT';

      const overlappingCert = (certificates || []).find((cert) => {
        const cLat = parseFloat(cert.latitude);
        const cLng = parseFloat(cert.longitude);
        if (Number.isNaN(cLat) || Number.isNaN(cLng)) return false;
        const isActiveStatus = ['PENDING', 'ISSUED', 'REVOKED'].includes(cert.status);
        return (
          isActiveStatus &&
          Math.abs(cLat - lat) < 0.0005 &&
          Math.abs(cLng - lng) < 0.0005
        );
      });

      onSelectLocation({
        latitude: lat.toString(),
        longitude: lng.toString(),
        zone: detectedZone,
        isOverlapping: Boolean(overlappingCert),
        overlappingCert: overlappingCert || null,
      });
    },
  });

  return null;
}

export default function InteractiveLandMap({
  certificates = [],
  eventLogs = [],
  selectable = false,
  selectedCoords = null,
  onSelectLocation = null,
  height = '360px',
}) {
  const rejectedAlerts = useMemo(() => {
    return (eventLogs || [])
      .filter((log) => log.event === 'GeospatialGuardRejected')
      .map((log, idx) => {
        const text = log.detail || '';
        const match = text.match(/\((-?\d+\.\d+),\s*(-?\d+\.\d+)\)/);
        return {
          id: log.id || `rej-${idx}`,
          lat: match ? parseFloat(match[1]) : -6.01245,
          lng: match ? parseFloat(match[2]) : 106.68912,
          detail: text,
          timestamp: log.timestamp || '',
        };
      });
  }, [eventLogs]);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'ISSUED':
        return { color: '#15803d', fillColor: '#22c55e', fillOpacity: 0.45, label: 'ISSUED (Sah)' };
      case 'REVOKED':
        return { color: '#b91c1c', fillColor: '#ef4444', fillOpacity: 0.5, label: 'REVOKED (Dicabut MA)' };
      case 'REJECTED':
        return { color: '#6b7280', fillColor: '#9ca3af', fillOpacity: 0.35, label: 'REJECTED' };
      default:
        return { color: '#b45309', fillColor: '#f59e0b', fillOpacity: 0.45, label: 'PENDING (Proses Kuorum)' };
    }
  };

  return (
    <div className="border border-gray-300 rounded overflow-hidden bg-slate-900">
      {/* Header & Legenda Peta */}
      <div className="bg-[#0B1F3A] text-gray-100 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-gray-700">
        <div className="font-bold uppercase tracking-wider text-[11px]">
          Peta Satelit Spasial Pesisir Desa Kohod (Esri World Imagery)
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 inline-block bg-amber-400 border border-amber-200" />
            Pending
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 inline-block bg-emerald-500 border border-emerald-200" />
            Issued
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 inline-block bg-red-500 border border-red-200" />
            Revoked / Blokir Laut
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-sky-400 inline-block" />
            Batas Garis Pantai
          </span>
        </div>
      </div>

      <div style={{ height }} className="w-full relative z-0">
        <MapContainer
          center={KOHOD_CENTER}
          zoom={14}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />

          <Polygon
            positions={SEA_ZONE_POLYGON}
            pathOptions={{ color: '#38bdf8', weight: 1, fillColor: '#0284c7', fillOpacity: 0.14 }}
          />

          <Polyline
            positions={COASTLINE_POINTS}
            pathOptions={{ color: '#38bdf8', weight: 3, dashArray: '8, 6' }}
          />

          {(certificates || []).map((cert, index) => {
            const lat = parseFloat(cert.latitude);
            const lng = parseFloat(cert.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

            const delta = 0.00035;
            const bounds = [
              [lat - delta, lng - delta],
              [lat + delta, lng + delta],
            ];
            const style = getStatusStyle(cert.status);
            const approveCount = Object.values(cert.votes || {}).filter((v) => v === 'APPROVE').length;

            return (
              <Rectangle
                key={`${cert.id}-${index}`}
                bounds={bounds}
                pathOptions={{
                  color: style.color,
                  fillColor: style.fillColor,
                  fillOpacity: style.fillOpacity,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[195px]">
                    <div className="font-bold text-[#0B1F3A] border-b pb-1">{cert.id}</div>
                    <div><span className="font-semibold">Girik:</span> {cert.girikNumber}</div>
                    <div><span className="font-semibold">Pemohon:</span> {cert.applicantName}</div>
                    <div><span className="font-semibold">Zona:</span> {cert.zone}</div>
                    <div><span className="font-semibold">Status:</span> {style.label}</div>
                    <div><span className="font-semibold">Kuorum:</span> {approveCount}/5 Setuju</div>
                  </div>
                </Popup>
              </Rectangle>
            );
          })}

          {rejectedAlerts.map((alert) => (
            <Marker key={alert.id} position={[alert.lat, alert.lng]} icon={rejectedAlertIcon}>
              <Popup>
                <div className="text-xs space-y-1 max-w-[220px]">
                  <div className="font-bold text-red-700">BLOKIR GEOSPATIAL GUARD</div>
                  <p className="text-gray-700">{alert.detail}</p>
                  {alert.timestamp && <div className="text-gray-400 font-mono">{alert.timestamp}</div>}
                </div>
              </Popup>
            </Marker>
          ))}

          {selectable && selectedCoords?.latitude && selectedCoords?.longitude && (
            <Marker
              position={[parseFloat(selectedCoords.latitude), parseFloat(selectedCoords.longitude)]}
              icon={selectedPinIcon}
            />
          )}

          <MapClickHandler
            selectable={selectable}
            certificates={certificates}
            onSelectLocation={onSelectLocation}
          />
        </MapContainer>
      </div>

      {selectable && (
        <div className="bg-gray-50 px-4 py-2 text-[11px] text-gray-600 border-t border-gray-300">
          Klik titik mana saja pada citra satelit untuk mengisi koordinat &amp; klasifikasi zona (DARAT / PERAIRAN) secara otomatis.
        </div>
      )}
    </div>
  );
}