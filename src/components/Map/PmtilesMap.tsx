import { useEffect, useRef, forwardRef, useImperativeHandle, useState } from "react";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
// maplibre-gl v6 types setPaintProperty strictly; the style-spec types are no
// longer re-exported from the maplibre-gl entrypoint.
import type { DataDrivenPropertyValueSpecification } from "@maplibre/maplibre-gl-style-spec";
import { Protocol } from "pmtiles";
import "maplibre-gl/dist/maplibre-gl.css";
// import { RotateCcw } from "lucide-react";   
import { stateBounds } from "../stateBound";
import Home from "../../assets/icons/home.svg";
import {
  switchBasemapStyle,
  LIGHT_BASEMAP_STYLE,
  DARK_BASEMAP_STYLE,
  MAP_MAX_BOUNDS,
} from "./Basemap/switchBasemapStyle";
import { useTheme } from "../../hooks/use-theme";

interface PmtilesMapProps {
  selectedState: string;
  onDistrictClick?: (feature: any) => void;
  rightPanelOpen?: boolean;
}

export interface PmtilesMapHandle {
  clearHighlight: () => void;
}

const METRIC_LABELS: Record<string, string> = {
  tot_risk: "Total Risk",
  cvi: "Climate Vulnerability Index",
  haz_dr: "Drought",
  haz_eq: "Earthquake",
  haz_fr: "Forest Fire",
  haz_fl: "Riverine Flood",
  haz_cy: "Cyclone",
  haz_ex_pr: "Precipitation",
  haz_ht_stress: "Heat",
  haz_ls: "Landslide",
  haz_ur_fl: "Urban Flood",
};

interface MetricOption {
  value: string;
  label: string;
  scale: string;
}

interface MetricGroup {
  groupName: string;
  items: MetricOption[];
}

const METRIC_GROUPS: MetricGroup[] = [
  {
    groupName: "Composite",
    items: [
      { value: "tot_risk", label: "Overall Hazard Risk", scale: "1-10" },
    ],
  },
  {
    groupName: "Hazards",
    items: [
      { value: "haz_dr", label: "Drought Risk", scale: "1-10" },
      { value: "haz_eq", label: "Earthquake Risk", scale: "1-10" },
      { value: "haz_fr", label: "Forest Fire Risk", scale: "1-10" },
      { value: "haz_fl", label: "Riverine Flood Risk", scale: "1-10" },
      { value: "haz_cy", label: "Cyclone Risk", scale: "1-10" },
      { value: "haz_ex_pr", label: "Precipitation Risk", scale: "1-10" },
      { value: "haz_ht_stress", label: "Heat Risk", scale: "1-10" },
      { value: "haz_ls", label: "Landslide Risk", scale: "1-10" },
      { value: "haz_ur_fl", label: "Urban Flood Risk", scale: "1-10" },
    ],
  },
  {
    groupName: "Vulnerability",
    items: [
      { value: "cvi", label: "Climate Vulnerability Index", scale: "0-1" },
    ],
  },
];

const PmtilesMap = forwardRef<PmtilesMapHandle, PmtilesMapProps>(
  ({ selectedState, onDistrictClick, rightPanelOpen = false }, ref) => {
    const { theme } = useTheme();
    const isDark = theme === "dark";
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const clickedFid = useRef<number | null>(null);
    const [selectedMetric, setSelectedMetric] = useState("tot_risk");
    const [layerSelectorOpen, setLayerSelectorOpen] = useState(false);

    const selectedMetricRef = useRef(selectedMetric);
    useEffect(() => {
      selectedMetricRef.current = selectedMetric;
    }, [selectedMetric]);

    useImperativeHandle(ref, () => ({
      clearHighlight: () => {
        if (!mapRef.current) return;
        mapRef.current.setFilter("district-highlight", ["==", ["get", "fid"], -1]);
        clickedFid.current = null;
      },
    }));

    // Shift map viewport left on desktop when right panel opens, reset on mobile or close
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const isDesktop = window.matchMedia("(min-width: 768px)").matches;
      if (!isDesktop) return;
      map.easeTo({
        padding: { top: 0, bottom: 0, left: 0, right: rightPanelOpen ? 350 : 0 },
        duration: 300,
      });
    }, [rightPanelOpen]);

    useEffect(() => {
      if (!mapContainer.current) return;

      maplibregl.setWorkerUrl(workerUrl);
      const protocol = new Protocol();
      maplibregl.addProtocol("pmtiles", protocol.tile);

      const pmtilesUrl = `${import.meta.env.VITE_REACT_DATA_URL}/climaterisk/data/dcrp_districts_data.pmtiles`;
      const initialBasemap = isDark ? DARK_BASEMAP_STYLE : LIGHT_BASEMAP_STYLE;

      const map = new maplibregl.Map({
        container: mapContainer.current,
        maxBounds: MAP_MAX_BOUNDS,
        attributionControl: false,
        style: {
          ...initialBasemap,
          sources: {
            ...initialBasemap.sources,
            indiaDistricts: {
              type: "vector",
              url: `pmtiles://${pmtilesUrl}`,
            },
          },
          layers: [
            ...(initialBasemap.layers || []),
            {
              id: "district-fill",
              type: "fill",
              source: "indiaDistricts",
              "source-layer": "zcta",
              paint: {
                "fill-color": [
                  "interpolate",
                  ["linear"],
                  ["get", "tot_risk"],
                  1, "#FFFFFF",
                  2, "#FFF3E0",
                  3, "#FFEACC",
                  4, "#FFE0B2",
                  5, "#FFD699",
                  6, "#FFCC80",
                  7, "#FFB74D",
                  8, "#FB8C00",
                  9, "#F76432",
                  10, "#da4c00ff"
                ],
                "fill-opacity": 1,
              },
            },
            {
              id: "district-boundary",
              type: "line",
              source: "indiaDistricts",
              "source-layer": "zcta",
              paint: { "line-color": "#333", "line-width": 0.1 },
            },
          ],
        },
        center: [80.0, 22.0],
        zoom: 4.2,
        minZoom: 3,
      });

      map.addControl(new maplibregl.NavigationControl(), "bottom-right");
      // The OpenStreetMap credit of the basemap stays visible; bottom-left keeps it clear
      // of the zoom control, the reset button and the Report Issue link on the right.
      map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
      mapRef.current = map;

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        className: "custom-map-tooltip",
        offset: 15
      });

      map.once("style.load", () => {
        map.setMaxBounds(MAP_MAX_BOUNDS);
        if (!map.getLayer("district-highlight")) {
          map.addLayer({
            id: "district-highlight",
            type: "line",
            source: "indiaDistricts",
            "source-layer": "zcta",
            paint: {
              "line-color": "#ff0000",
              "line-width": 1,
            },
            filter: ["==", ["get", "fid"], -1],
          });
        }

        map.setFilter("district-fill", null);
        if (map.getLayer("district-boundary")) {
          map.setFilter("district-boundary", null);
        }

        map.fitBounds(
          [
            [68.0, 7.0],
            [97.5, 37.5],
          ],
          { padding: 40 }
        );
      });

      map.on("mouseenter", "district-fill", () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mousemove", "district-fill", (e) => {
        if (!e.features || e.features.length === 0) return;

        const featureProps = e.features[0].properties;
        if (!featureProps) return;

        const metric = selectedMetricRef.current;
        let val = featureProps[metric];

        if (val === undefined || val === null) {
          popup.remove();
          return;
        }

        if (metric === "cvi" && typeof val === "number") {
          val = Number(val.toFixed(2));
        }

        const label = METRIC_LABELS[metric] || "Risk Score";
        const districtName = featureProps.district || featureProps.district_name || "District";

        const content = `
          <div class="map-tooltip-content">
            <div class="map-tooltip-title">${districtName}</div>
            <div class="map-tooltip-value">${label}: <span class="map-tooltip-score">${val}</span></div>
          </div>
        `;

        popup
          .setLngLat(e.lngLat)
          .setHTML(content)
          .addTo(map);
      });

      map.on("mouseleave", "district-fill", () => {
        map.getCanvas().style.cursor = "";
        popup.remove();
      });

      map.on("click", "district-fill", (e) => {
        if (!e.features || e.features.length === 0) return;

        const featureProps = e.features[0].properties;
        const feature = e.features[0];
        if (!featureProps) return;

        clickedFid.current = Number(featureProps.fid);

        // Highlight clicked
        map.setFilter("district-highlight", [
          "==",
          ["get", "fid"],
          clickedFid.current,
        ]);

        const centroidRaw = featureProps.centroid;
        let centroid = null;

        if (centroidRaw) {
          const [lon, lat] = centroidRaw.split(",").map(Number);
          centroid = { lon, lat };
        }

        onDistrictClick?.({
          ...featureProps,
          geometry: feature.geometry,
          centroid,
        });
      });

      return () => map.remove();
    }, []);

    const isFirstMount = useRef(true);
    useEffect(() => {
      if (isFirstMount.current) {
        isFirstMount.current = false;
        return;
      }
      if (!mapRef.current) return;
      switchBasemapStyle(mapRef.current, isDark);
    }, [isDark]);

    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      const updateColor = () => {
        if (!map.isStyleLoaded() || !map.getLayer("district-fill")) return;

        const fillPaint: DataDrivenPropertyValueSpecification<string> =
          selectedMetric === "cvi"
            ? [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "cvi"], 0],
              0.1, "#FFFFFF",
              0.2, "#FFF3E0",
              0.3, "#FFEACC",
              0.4, "#FFE0B2",
              0.5, "#FFD699",
              0.6, "#FFCC80",
              0.7, "#FFB74D",
              0.8, "#FB8C00",
              0.9, "#F76432",
              1.0, "#da4c00ff"
            ]
            : [
              "interpolate",
              ["linear"],
              ["get", selectedMetric],
              1, "#FFFFFF",
              2, "#FFF3E0",
              3, "#FFEACC",
              4, "#FFE0B2",
              5, "#FFD699",
              6, "#FFCC80",
              7, "#FFB74D",
              8, "#FB8C00",
              9, "#F76432",
              10, "#da4c00ff"
            ];

        map.setPaintProperty("district-fill", "fill-color", fillPaint);
      };

      if (map.isStyleLoaded()) {
        updateColor();
      } else {
        map.once("styledata", updateColor);
      }
    }, [selectedMetric]);

    useEffect(() => {
      const map = mapRef.current;
      if (!map || !map.isStyleLoaded()) return;

      if (!selectedState || selectedState.trim() === "") {
        map.setFilter("district-fill", null);
        if (map.getLayer("district-boundary")) {
          map.setFilter("district-boundary", null);
        }

        map.fitBounds(
          [
            [68.0, 7.0],
            [97.5, 37.5],
          ],
          { padding: 40 }
        );
        return;
      }

      const filter = [
        "==",
        ["get", "state"],
        selectedState.toUpperCase(),
      ] as maplibregl.FilterSpecification;

      map.setFilter("district-fill", filter);
      if (map.getLayer("district-boundary")) {
        map.setFilter("district-boundary", filter);
      }

      const bounds = stateBounds[selectedState.toUpperCase()];
      if (bounds) {
        map.fitBounds(bounds, { padding: 30 });
      }
    }, [selectedState]);

    const resetView = () => {
      const map = mapRef.current;
      if (!map) return;

      map.setFilter("district-highlight", ["==", ["get", "fid"], -1]);

      map.setFilter("district-fill", null);
      if (map.getLayer("district-boundary")) {
        map.setFilter("district-boundary", null);
      }

      map.fitBounds(
        [
          [68.0, 7.0],
          [97.5, 37.5],
        ],
        { padding: 40 }
      );
    };

    return (
      <div
        ref={mapContainer}
        className="w-full h-full overflow-hidden relative bg-white dark:bg-[#141414]"
      >
        {/* Layer Selection Open Button for Mobile */}
        {!layerSelectorOpen && (
          <button
            onClick={() => setLayerSelectorOpen(true)}
            className="md:hidden absolute top-4 left-4 z-20 bg-white dark:bg-[#202228] hover:bg-[#f5f4ef] dark:hover:bg-gray-800 shadow-lg rounded-xl border border-[#e3e1d9] dark:border-gray-700 px-4 py-2.5 flex items-center gap-2 font-sans font-medium text-[13px] text-[#1f1f1d] dark:text-gray-100 cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4l-8 4 8 4 8-4-8-4" /><path d="M4 12l8 4 8-4" /><path d="M4 16l8 4 8-4" />
            </svg>
            Select Layers
          </button>
        )}

        {/* Layer Selector Sidebar Panel */}
        <div className={`absolute top-4 left-4 z-10 w-[300px] max-h-[calc(100%-2rem)] overflow-y-auto bg-white dark:bg-[#202228] shadow-lg rounded-xl border border-[#e3e1d9] dark:border-gray-700 p-4 flex flex-col gap-3 font-sans select-none scrollbar-thin transition-all duration-300 ${layerSelectorOpen ? "flex" : "hidden md:flex"}`}>
          <div className="flex justify-between items-center w-full">
            <p className="text-[13px] font-medium text-[#5f5e5a] dark:text-gray-300 mb-1 flex items-center gap-1.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4l-8 4 8 4 8-4-8-4" /><path d="M4 12l8 4 8-4" /><path d="M4 16l8 4 8-4" />
              </svg>
              Map layers
            </p>
            <button
              onClick={() => setLayerSelectorOpen(false)}
              className="md:hidden p-1 hover:bg-gray-100 rounded-md text-gray-400 hover:text-gray-600 cursor-pointer"
              aria-label="Close Layer Selector"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div className="flex flex-col gap-3.5">
            {METRIC_GROUPS.map((group) => (
              <div key={group.groupName} className="flex flex-col gap-1">
                <p className="text-[10px] font-semibold text-[#8a897f] dark:text-gray-400 hc:text-[#75746B] uppercase tracking-wider mb-1">
                  {group.groupName}
                </p>
                {group.items.map((item) => {
                  const isSelected = selectedMetric === item.value;
                  return (
                    <label
                      key={item.value}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors duration-120 ${isSelected
                        ? "bg-[#e6f1fb] dark:bg-gray-800 text-[#185fa5] dark:text-orange-400"
                        : "hover:bg-[#f5f4ef] dark:hover:bg-gray-800 text-[#1f1f1d] dark:text-gray-200"
                        }`}
                    >
                      <input
                        type="radio"
                        name="layer"
                        value={item.value}
                        checked={isSelected}
                        onChange={() => setSelectedMetric(item.value)}
                        className="w-3.5 h-3.5 accent-[#da4c00ff] cursor-pointer"
                      />
                      <span className={`text-[13px] ${isSelected ? "text-[#da4c00ff] hc:text-[#BE4200] font-semibold" : ""}`}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Legend Section */}
          <div className="border-t border-[#e3e1d9] dark:border-gray-700 mt-2 pt-3 flex flex-col gap-1.5">
            <p className="text-[12px] text-[#5f5e5a] dark:text-gray-300 font-medium">
              {METRIC_LABELS[selectedMetric]}
            </p>

            <>
              <div className="flex h-2.5 rounded-full overflow-hidden">
                <span className="flex-1 bg-[#FFFFFF]"></span>
                <span className="flex-1 bg-[#FFEACC]"></span>
                <span className="flex-1 bg-[#FFE0B2]"></span>
                <span className="flex-1 bg-[#FFE0B2]"></span>
                <span className="flex-1 bg-[#FFD699]"></span>
                <span className="flex-1 bg-[#FFCC80]"></span>
                <span className="flex-1 bg-[#FFB74D]"></span>
                <span className="flex-1 bg-[#FB8C00]"></span>
                <span className="flex-1 bg-[#F76432]"></span>
                <span className="flex-1 bg-[#da4c00ff]"></span>
              </div>
              <div className="flex justify-between text-[11px] text-[#8a897f] hc:text-[#75746B] mt-0.5">
                <span>Low</span>
                <span>High</span>
              </div>
            </>
          </div>
        </div>

        <button
          onClick={resetView}
          aria-label="Reset map view"
          className="absolute z-20 right-2.5 bottom-[130px] bg-white p-0.5 text-sm rounded-sm shadow-2xl flex items-center hover:bg-gray-100 cursor-pointer border-gray-200 border-2"
        >
          <img src={Home} className="w-6" alt="" />
        </button>
        <a
          href="https://docs.google.com/forms/d/1UDcwEoslRA3NkTDyGzV1QKtUglV9wQndXqCUAmBeef0/viewform?edit_requested=true&pli=1"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-2 bottom-1.5 z-30 text-xs text-muted-foreground/80 hover:text-[#C47B55] underline underline-offset-2 transition-colors bg-background/60 backdrop-blur-[2px] px-1.5 py-0.5 rounded select-none cursor-pointer"
        >
          Report Issue
        </a>
      </div>
    );
  }
);

export default PmtilesMap;
