import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { RoadSegment, VehicleMarker, IncidentMarker, CityInfo, WeatherCondition } from '../types';
import { ZoomIn, ZoomOut, Navigation, Globe } from 'lucide-react';

interface InteractiveMapProps {
  roads: RoadSegment[];
  vehicles: VehicleMarker[];
  incidents: IncidentMarker[];
  selectedRoad: RoadSegment | null;
  onSelectRoad: (road: RoadSegment) => void;
  activeCity: CityInfo;
  showTraffic: boolean;
  showHeatmap: boolean;
  showSatellite: boolean;
  showIncidents: boolean;
  showCameras: boolean;
  showPolice: boolean;
  showEV: boolean;
  showLandmarks: boolean;
  showConstruction: boolean;
  weatherCondition?: WeatherCondition;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  roads,
  vehicles,
  incidents,
  selectedRoad,
  onSelectRoad,
  activeCity,
  showTraffic,
  showHeatmap,
  showSatellite,
  showIncidents,
  showCameras,
  showPolice,
  showEV,
  showLandmarks,
  showConstruction,
  weatherCondition = 'Clear',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  // Map Tile Layers
  const lightTileUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  const darkTileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const lat =
      activeCity?.center &&
      typeof activeCity.center.lat === 'number' &&
      !isNaN(activeCity.center.lat)
        ? activeCity.center.lat
        : 12.9716;
    const lng =
      activeCity?.center &&
      typeof activeCity.center.lng === 'number' &&
      !isNaN(activeCity.center.lng)
        ? activeCity.center.lng
        : 77.5946;
    const zoom =
      typeof activeCity?.zoom === 'number' && !isNaN(activeCity.zoom) ? activeCity.zoom : 12;

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom,
      zoomControl: false,
      attributionControl: false,
    });

    const tileUrl = showSatellite ? darkTileUrl : lightTileUrl;
    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    const layersGroup = L.layerGroup().addTo(map);
    layersGroupRef.current = layersGroup;

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Pan to Active City smoothly when selected
  useEffect(() => {
    if (
      mapInstanceRef.current &&
      activeCity?.center &&
      typeof activeCity.center.lat === 'number' &&
      !isNaN(activeCity.center.lat) &&
      typeof activeCity.center.lng === 'number' &&
      !isNaN(activeCity.center.lng)
    ) {
      const zoom = typeof activeCity.zoom === 'number' && !isNaN(activeCity.zoom) ? activeCity.zoom : 12;
      mapInstanceRef.current.flyTo([activeCity.center.lat, activeCity.center.lng], zoom, {
        duration: 1.2,
        easeLinearity: 0.25,
      });
    }
  }, [activeCity]);

  // Update Base Tile on Satellite Toggle
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    const url = showSatellite ? darkTileUrl : lightTileUrl;
    tileLayerRef.current.setUrl(url);
  }, [showSatellite]);

  // Center map when selected road changes
  useEffect(() => {
    if (
      mapInstanceRef.current &&
      selectedRoad?.center &&
      typeof selectedRoad.center.lat === 'number' &&
      !isNaN(selectedRoad.center.lat) &&
      typeof selectedRoad.center.lng === 'number' &&
      !isNaN(selectedRoad.center.lng)
    ) {
      mapInstanceRef.current.panTo([selectedRoad.center.lat, selectedRoad.center.lng], {
        animate: true,
        duration: 0.8,
      });
    }
  }, [selectedRoad]);

  // Render Map Overlays (Road Polylines, Heatmaps, Moving Vehicles, Incidents, Weather Effect)
  useEffect(() => {
    if (!mapInstanceRef.current || !layersGroupRef.current) return;

    const group = layersGroupRef.current;
    group.clearLayers();

    // Google Maps Style Traffic Color Helper
    const getRoadColor = (status: string) => {
      switch (status) {
        case 'clear':
          return '#34A853'; // Green - Free Flow
        case 'moderate':
          return '#FBBC04'; // Yellow - Moderate
        case 'congested':
          return '#FA7B17'; // Orange - Heavy
        case 'severe':
          return '#EA4335'; // Red / Dark Red - Severe
        default:
          return '#1A73E8';
      }
    };

    // Filter roads for current active city or show all
    const activeRoads = roads.filter((r) => r.cityId === activeCity.id || !r.cityId);
    const displayRoads = activeRoads.length > 0 ? activeRoads : roads;

    // 1. Render Traffic Road Polylines & Hierarchy
    if (showTraffic) {
      displayRoads.forEach((road) => {
        if (!road || !road.coordinates) return;
        const isSelected = selectedRoad?.id === road.id;
        const color = getRoadColor(road.status);

        const validCoords = road.coordinates.filter(
          (c) => c && typeof c.lat === 'number' && !isNaN(c.lat) && typeof c.lng === 'number' && !isNaN(c.lng)
        );

        if (validCoords.length >= 2) {
          const latLngs = validCoords.map((c) => [c.lat, c.lng] as [number, number]);

          // Casing width based on road hierarchy
          let casingWeight = 8;
          let polyWeight = 5;
          if (road.type === 'Expressway' || road.type === 'National Highway') {
            casingWeight = isSelected ? 12 : 10;
            polyWeight = isSelected ? 8 : 6;
          } else if (road.type === 'Arterial Road' || road.type === 'State Highway') {
            casingWeight = isSelected ? 10 : 8;
            polyWeight = isSelected ? 7 : 5;
          }

          // Crisp Polyline Casing
          const casing = L.polyline(latLngs, {
            color: '#ffffff',
            weight: casingWeight,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round',
          });
          group.addLayer(casing);

          // Core Traffic Polyline
          const polyline = L.polyline(latLngs, {
            color: color,
            weight: polyWeight,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round',
          });

          polyline.on('click', () => {
            onSelectRoad(road);
          });

          const popupContent = `
            <div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 6px; min-width: 230px;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
                <span style="font-weight: 800; font-size: 13px; color: #0f172a;">${road.name}</span>
                <span style="padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; background: ${color}15; color: ${color}; border: 1px solid ${color}40;">
                  ${road.status}
                </span>
              </div>
              <div style="font-size: 11px; color: #64748b; margin-bottom: 8px;">
                <span style="background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-weight: 700; color: #475569;">${road.type}</span>
              </div>
              <div style="font-size: 11px; color: #475569; margin-bottom: 8px; display: flex; justify-content: space-between;">
                <span>Speed: <b style="color: #0f172a;">${road.currentSpeedKmh} km/h</b></span>
                <span>Limit: <b>${road.speedLimitKmh} km/h</b></span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #334155; margin-bottom: 4px;">
                <span>Congestion Load</span>
                <span style="color: ${color};">${road.congestionIndex.toFixed(0)}%</span>
              </div>
              <div style="width: 100%; height: 6px; background: #e2e8f0; border-radius: 9999px; overflow: hidden; margin-bottom: 8px;">
                <div style="width: ${road.congestionIndex}%; height: 100%; background: ${color};"></div>
              </div>
              ${
                road.incidentAlert
                  ? `<div style="padding: 6px 8px; background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; font-size: 11px; font-weight: 700; color: #991b1b;">
                      <b>Alert:</b> ${road.incidentAlert}
                     </div>`
                  : ''
              }
            </div>
          `;

          polyline.bindPopup(popupContent, { closeButton: false, offset: [0, -5] });
          group.addLayer(polyline);
        }

        // Center Pin Badge
        if (road.center && typeof road.center.lat === 'number' && !isNaN(road.center.lat) && typeof road.center.lng === 'number' && !isNaN(road.center.lng)) {
          const pinIcon = L.divIcon({
            className: 'custom-road-pin',
            html: `
              <div style="
                background: ${color};
                color: white;
                font-size: 10px;
                font-weight: 800;
                padding: 2px 7px;
                border-radius: 9999px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                border: 2px solid white;
                white-space: nowrap;
                transform: translate(-50%, -50%);
              ">
                ${road.congestionIndex.toFixed(0)}%
              </div>
            `,
          });

          const pinMarker = L.marker([road.center.lat, road.center.lng], { icon: pinIcon });
          pinMarker.on('click', () => onSelectRoad(road));
          group.addLayer(pinMarker);

          // Pulsing Aura Marker for High Congestion
          if (road.congestionIndex > 65) {
            const pulseIcon = L.divIcon({
              className: 'custom-pulse-pin',
              html: `
                <div style="
                  width: 32px;
                  height: 32px;
                  border-radius: 50%;
                  background: ${color}40;
                  border: 2px solid ${color};
                  transform: translate(-50%, -50%);
                  animation: pulse 1.8s infinite ease-in-out;
                "></div>
              `,
            });
            const pulseMarker = L.marker([road.center.lat, road.center.lng], { icon: pulseIcon });
            group.addLayer(pulseMarker);
          }
        }
      });
    }

    // 2. Render Heatmap Density Layer
    if (showHeatmap) {
      displayRoads.forEach((road) => {
        if (road && road.center && typeof road.center.lat === 'number' && !isNaN(road.center.lat) && typeof road.center.lng === 'number' && !isNaN(road.center.lng)) {
          if (road.congestionIndex > 30) {
            const color = getRoadColor(road.status);
            const circle = L.circle([road.center.lat, road.center.lng], {
              radius: road.congestionIndex * 12,
              color: color,
              fillColor: color,
              fillOpacity: 0.28,
              stroke: false,
            });
            group.addLayer(circle);
          }
        }
      });
    }

    // 3. Render Animated Live Indian Vehicle Markers
    vehicles.forEach((v) => {
      if (!v || !v.position || typeof v.position.lat !== 'number' || isNaN(v.position.lat) || typeof v.position.lng !== 'number' || isNaN(v.position.lng)) {
        return;
      }
      let iconHtml = '🚗';
      let bg = '#1A73E8';
      let label = 'CAR';

      if (v.type === 'auto') {
        iconHtml = '🛺';
        bg = '#E3A008';
        label = 'AUTO';
      } else if (v.type === 'bus') {
        iconHtml = '🚌';
        bg = '#0E9F6E';
        label = 'BUS';
      } else if (v.type === 'truck') {
        iconHtml = '🚚';
        bg = '#7E3AF2';
        label = 'TRUCK';
      } else if (v.type === 'ambulance') {
        iconHtml = '🚑';
        bg = '#E02424';
        label = 'AMBULANCE';
      } else if (v.type === 'police') {
        iconHtml = '🚓';
        bg = '#1C64F2';
        label = 'POLICE';
      }

      const vehicleIcon = L.divIcon({
        className: 'custom-vehicle-icon',
        html: `
          <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            width: 22px;
            height: 22px;
            background: ${bg};
            border: 2px solid white;
            border-radius: 50%;
            box-shadow: 0 3px 8px rgba(0,0,0,0.35);
            font-size: 11px;
            transform: translate(-50%, -50%);
            cursor: pointer;
          " title="${label} (${v.speedKmh.toFixed(0)} km/h)">
            ${iconHtml}
          </div>
        `,
      });

      const vehicleMarker = L.marker([v.position.lat, v.position.lng], { icon: vehicleIcon });
      group.addLayer(vehicleMarker);
    });

    // 4. Render Smart City Incident & Layer Markers
    const activeIncidents = incidents.filter(
      (inc) => !inc.cityId || inc.cityId === activeCity.id
    );

    activeIncidents.forEach((inc) => {
      if (!inc || !inc.position || typeof inc.position.lat !== 'number' || isNaN(inc.position.lat) || typeof inc.position.lng !== 'number' || isNaN(inc.position.lng)) {
        return;
      }
      let badgeBg = '#EA4335';
      let badgeText = 'ACCIDENT';
      let symbol = '⚠️';

      if (inc.type === 'waterlogging') {
        badgeBg = '#0284C7';
        badgeText = 'WATERLOGGED';
        symbol = '🌊';
      } else if (inc.type === 'construction') {
        if (!showConstruction) return;
        badgeBg = '#D97706';
        badgeText = 'METRO WORK';
        symbol = '🚧';
      } else if (inc.type === 'camera') {
        if (!showCameras) return;
        badgeBg = '#2563EB';
        badgeText = 'ITMS CAM';
        symbol = '📷';
      } else if (inc.type === 'police') {
        if (!showPolice) return;
        badgeBg = '#4F46E5';
        badgeText = 'CHECKPOINT';
        symbol = '👮';
      } else if (inc.type === 'ev_charging') {
        if (!showEV) return;
        badgeBg = '#059669';
        badgeText = 'EV FAST';
        symbol = '⚡';
      } else if (inc.type === 'landmark') {
        if (!showLandmarks) return;
        badgeBg = '#7C3AED';
        badgeText = 'LANDMARK';
        symbol = '🏛️';
      } else if (inc.type === 'event') {
        if (!showIncidents) return;
        badgeBg = '#9333EA';
        badgeText = 'EVENT';
        symbol = '🚩';
      } else if (!showIncidents) {
        return;
      }

      const incIcon = L.divIcon({
        className: 'custom-smart-marker',
        html: `
          <div style="
            background: ${badgeBg};
            color: white;
            padding: 3px 8px;
            border-radius: 10px;
            font-size: 10px;
            font-weight: 800;
            box-shadow: 0 4px 12px rgba(0,0,0,0.28);
            border: 1.5px solid white;
            display: flex;
            align-items: center;
            gap: 4px;
            transform: translate(-50%, -50%);
            white-space: nowrap;
          ">
            <span>${symbol}</span>
            <span>${badgeText}</span>
          </div>
        `,
      });

      const incMarker = L.marker([inc.position.lat, inc.position.lng], { icon: incIcon });
      incMarker.bindPopup(`
        <div style="padding: 6px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; min-width: 180px;">
          <div style="font-weight: 800; font-size: 12px; color: ${badgeBg}; margin-bottom: 3px;">
            ${symbol} ${inc.title}
          </div>
          <div style="font-size: 11px; color: #475569; line-height: 1.4;">${inc.description}</div>
        </div>
      `);
      group.addLayer(incMarker);
    });
  }, [
    roads,
    vehicles,
    incidents,
    selectedRoad,
    activeCity,
    showTraffic,
    showHeatmap,
    showIncidents,
    showCameras,
    showPolice,
    showEV,
    showLandmarks,
    showConstruction,
    weatherCondition,
  ]);

  // Zoom handlers
  const handleZoomIn = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
  };

  const handleRecenterCity = () => {
    if (
      mapInstanceRef.current &&
      activeCity?.center &&
      typeof activeCity.center.lat === 'number' &&
      !isNaN(activeCity.center.lat) &&
      typeof activeCity.center.lng === 'number' &&
      !isNaN(activeCity.center.lng)
    ) {
      mapInstanceRef.current.flyTo([activeCity.center.lat, activeCity.center.lng], activeCity.zoom || 12, {
        duration: 1.0,
      });
    }
  };

  const handleWholeIndiaView = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([20.5937, 78.9629], 5, { duration: 1.2 });
    }
  };

  return (
    <div className="relative w-full h-full">
      {/* Leaflet Map Canvas Target */}
      <div ref={mapContainerRef} className="w-full h-full rounded-none" />

      {/* Floating Map Zoom & India Focus Controls */}
      <div className="absolute right-5 bottom-28 z-[400] flex flex-col gap-2">
        <button
          onClick={handleWholeIndiaView}
          className="p-3 bg-white/95 backdrop-blur-2xl text-[#1A73E8] hover:bg-blue-50 rounded-2xl shadow-material border border-slate-200/80 transition-all active:scale-95 flex items-center justify-center"
          title="Zoom to India Overview"
          aria-label="Zoom to India Overview"
        >
          <Globe className="w-5 h-5 text-[#1A73E8]" />
        </button>

        <div className="flex flex-col bg-white/95 backdrop-blur-2xl rounded-2xl shadow-material overflow-hidden border border-slate-200/80">
          <button
            onClick={handleZoomIn}
            className="p-3 text-slate-700 hover:bg-slate-100 transition-colors border-b border-slate-100 active:scale-95"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-5 h-5 text-slate-700" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-3 text-slate-700 hover:bg-slate-100 transition-colors active:scale-95"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        <button
          onClick={handleRecenterCity}
          className="p-3 bg-white/95 backdrop-blur-2xl text-[#1A73E8] hover:bg-blue-50 rounded-2xl shadow-material border border-slate-200/80 transition-all active:scale-95 flex items-center justify-center"
          title={`Recenter ${activeCity.name}`}
          aria-label={`Recenter ${activeCity.name}`}
        >
          <Navigation className="w-5 h-5 fill-[#1A73E8]/10" />
        </button>
      </div>
    </div>
  );
};
