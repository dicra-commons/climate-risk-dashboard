import React, { useState, useEffect } from "react";
import { ChevronRight } from "lucide-react";
import Accordion from "../ui/Accordion";
import riskDescriptions from "./riskDescriptions.json";
import { RISK_ICON_MAP } from "./riskIcons";
import { getTrend } from "../../api/ApiService";
import { useTheme } from "../../hooks/use-theme";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface DistrictData {
  fid: number | null;
  district: string;
  state: string;
  area_km2: number;
  tot_risk: number;
  haz_dr: number;
  haz_eq: number;
  haz_fr: number;
  haz_fl: number;
  haz_cy: number;
  haz_ex_pr: number;
  haz_ht_stress: number;
  haz_ls: number;
  haz_ur_fl: number;
  cvi?: number;

  geometry: GeoJSON.Geometry;
  centroid: { lon: number; lat: number } | null;
}

interface RightPanelProps {
  selectedDistrict: DistrictData | null;
  onClose: () => void;
  onViewMore: (apiData: any) => void;
  onClearHighlight: () => void;
  districtData: any;
  setViewMoreRequested: React.Dispatch<React.SetStateAction<boolean>>;
  onViewProfile: () => void;
}

const RISK_KEYS = [
  "haz_dr",
  "haz_eq",
  "haz_fr",
  "haz_fl",
  "haz_cy",
  "haz_ex_pr",
  "haz_ht_stress",
  "haz_ls",
  "haz_ur_fl",
] as const;

type RiskKey = (typeof RISK_KEYS)[number];

const RISK_JSON_KEY: Record<RiskKey, keyof typeof riskDescriptions> = {
  haz_dr: "drought",
  haz_eq: "earthquake",
  haz_fr: "fire",
  haz_fl: "flood",
  haz_cy: "cyclone",
  haz_ex_pr: "extreme_precipitation",
  haz_ht_stress: "heat_stress",
  haz_ls: "landslide",
  haz_ur_fl: "urban_flood",
};
const RISK_LABELS: Record<RiskKey, string> = {
  haz_dr: "Drought",
  haz_eq: "Earthquake",
  haz_fr: "Fire",
  haz_fl: "Riverine Flood",
  haz_cy: "Cyclone",
  haz_ex_pr: "Precipitation",
  haz_ht_stress: "Heat Stress",
  haz_ls: "Landslide",
  haz_ur_fl: "Urban Flood",
};

const getSeverity = (value: number): "low" | "medium" | "high" | "extreme" => {
  if (value <= 2.5) return "low";
  if (value <= 5) return "medium";
  if (value <= 7.5) return "high";
  return "extreme";
};

const getBadgeColor = (severity: "low" | "medium" | "high" | "extreme") => {
  switch (severity) {
    case "low":
      return "#00B050";
    case "medium":
      return "#FFB100";
    case "high":
      return "#FF7F32";
    case "extreme":
      return "#8F3301";
  }
};

const RightPanel: React.FC<RightPanelProps> = ({
  selectedDistrict,
  onClose,
  // onViewMore,
  onClearHighlight,
  // districtData,
  setViewMoreRequested,
  onViewProfile,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [isLoading, setIsLoading] = useState(false);
  const [tempData, setTempData] = useState<any[]>([]);
  const [rainData, setRainData] = useState<any[]>([]);

  useEffect(() => {
    setTempData([]);
    setRainData([]);
    if (!selectedDistrict || selectedDistrict.fid === null) return;
    const fid = selectedDistrict.fid;

    const fetchTrendData = async () => {
      setIsLoading(true);
      try {
        const response = await getTrend(fid);
        const resData = response?.data?.data;
        if (resData) {
          if (resData.temperature && resData.temperature.length > 0) {
            setTempData(resData.temperature);
          }
          if (resData.rainfall && resData.rainfall.length > 0) {
            setRainData(resData.rainfall);
          }
        }
      } catch (err) {
        console.error("Error fetching trend data in RightPanel:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTrendData();
  }, [selectedDistrict?.fid]);

  if (!selectedDistrict) return null;

  // Dynamic domains and ticks calculations
  // 1. Rainfall Chart
  const rainYears = rainData.map((d) => d.year);
  const minRainYear = rainYears.length > 0 ? Math.min(...rainYears) : 1991;
  const maxRainYear = rainYears.length > 0 ? Math.max(...rainYears) : 2025;

  const getXTicks = (min: number, max: number) => {
    const ticks = [min];
    const startDecade = Math.ceil(min / 10) * 10;
    for (let y = startDecade; y < max; y += 10) {
      if (y > min) ticks.push(y);
    }
    if (!ticks.includes(max)) ticks.push(max);
    return ticks;
  };
  const rainXTicks = getXTicks(minRainYear, maxRainYear);

  const maxRainVal = rainData.length > 0 ? Math.max(...rainData.map((d) => d.value)) : 4000;
  const rainMaxCeil = Math.ceil(maxRainVal / 1000) * 1000;
  const rainDomainMax = rainMaxCeil > maxRainVal ? rainMaxCeil : rainMaxCeil + 1000;
  const rainTicksStep = rainDomainMax / 4;
  const rainYTicks = Array.from({ length: 5 }, (_, i) => Math.round(rainTicksStep * i));

  // 2. Temperature Chart
  const tempYears = tempData.map((d) => d.year);
  const minTempYear = tempYears.length > 0 ? Math.min(...tempYears) : 1991;
  const maxTempYear = tempYears.length > 0 ? Math.max(...tempYears) : 2025;
  const tempXTicks = getXTicks(minTempYear, maxTempYear);

  const minTempVals = tempData.map((d) => d.min);
  const maxTempVals = tempData.map((d) => d.max);
  const absoluteMinTemp = minTempVals.length > 0 ? Math.min(...minTempVals) : 15;
  const absoluteMaxTemp = maxTempVals.length > 0 ? Math.max(...maxTempVals) : 38;

  const tempDomainMin = Math.floor(absoluteMinTemp / 5) * 5;
  const tempDomainMax = Math.ceil(absoluteMaxTemp / 5) * 5;
  const tempYTicks = [];
  for (let t = tempDomainMin; t <= tempDomainMax; t += 5) {
    tempYTicks.push(t);
  }

  return (
    <div
      className={`fixed md:absolute inset-0 md:inset-auto md:top-6 md:right-6 md:bottom-6 md:left-auto w-full md:w-[50%] lg:w-[35%] xl:w-[30%] h-full md:h-auto
      bg-white dark:bg-[#202228] flex flex-col p-6 shadow-xl rounded-none md:rounded-xl
      transition-all duration-500 transform z-[1000] md:z-50`}
    >
      {/* Desktop collapse button */}
      <button
        onClick={() => {
          onClearHighlight();
          onClose();
        }}
        className="hidden md:flex absolute top-8 -left-5 bg-white dark:bg-[#202228] rounded-l-sm p-1 w-5 cursor-pointer
          hover:bg-gray-100 dark:hover:bg-gray-800 transition items-center justify-center 
          border border-r-0 border-gray-200 dark:border-gray-700 z-30 shadow-sm"
      >
        <span className="text-gray-700 dark:text-gray-200 font-bold text-lg">
          <ChevronRight size={24} />
        </span>
      </button>

      {/* Mobile Close Button */}
      <button
        onClick={() => {
          onClearHighlight();
          onClose();
        }}
        className="md:hidden absolute top-4 right-4 p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 cursor-pointer z-50 bg-gray-100 dark:bg-gray-800 rounded-full transition"
        aria-label="Close details"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>

      <div className="flex-1 overflow-y-auto pr-2 scroll-hidden space-y-6 mt-6 md:mt-0">
        <div
          className="bg-[#F3EFE6] dark:bg-[#3E322F] rounded-md p-4"
          style={{
            border: "0.9px solid rgba(196, 123, 85, 0.18)",
          }}
        >
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold">{selectedDistrict.district}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-300">{selectedDistrict.state}</p>
              </div>
            </div>
            <p className="text-base">
              <span className="text-gray-500 dark:text-gray-300">AREA:</span>{" "}
              <span>
                {(selectedDistrict.area_km2).toFixed(2)} km²
              </span>
            </p>
          </div>
        </div>
        <div className="flex justify-between">
          <h4 className="text-xl font-normal">Climate Risk Profile</h4>
          <p className="font-normal flex items-center gap-2 justify-between" style={{ fontSize: "12px" }}>
            Last Updated : <span style={{ fontFamily: "Space Mono, monospace" }}>JUNE 2026</span>
          </p>
        </div>

        <div className={selectedDistrict.cvi !== undefined && selectedDistrict.cvi !== null ? "grid grid-cols-2 gap-3" : "w-full"}>
          <div
            className="bg-[#FDFBF6] dark:bg-[#3E322F] rounded-md p-4 flex flex-col justify-between"
            style={{
              border: "0.9px solid rgba(196, 123, 85, 0.18)",
            }}
          >
            <p className="text-sm font-medium flex items-center gap-2 justify-between flex-wrap text-gray-800 dark:text-gray-200">
              Overall Risk Score
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-sm text-white"
                style={{
                  background:
                    selectedDistrict.tot_risk <= 2.5
                      ? "#00B050"
                      : selectedDistrict.tot_risk <= 5
                        ? "#FFB100"
                        : selectedDistrict.tot_risk <= 7.5
                          ? "#FF7F32"
                          : "#8f3301",
                  fontFamily: "Space Mono, monospace",
                }}
              >
                {
                  selectedDistrict.tot_risk <= 2.5
                    ? "LOW"
                    : selectedDistrict.tot_risk <= 5
                      ? "MEDIUM"
                      : selectedDistrict.tot_risk <= 7.5
                        ? "HIGH"
                        : "EXTREME"
                }
              </span>
            </p>

            <div className="flex items-center mt-3 gap-3">
              <div
                className="relative flex-1 h-2 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #00FF00 0%, #FFFF00 40%, #FFA500 70%, #FF0000 100%)",
                }}
              >
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-2 h-3 bg-white border border-gray-600 rounded-full shadow transition-all duration-500"
                  style={{
                    left: `calc(${Math.min(
                      (selectedDistrict.tot_risk / 10) * 100,
                      100
                    )}% - 6px)`,
                  }}
                ></div>
              </div>
              <span className="text-orange-600 font-semibold whitespace-nowrap relative -top-1" style={{ fontFamily: "Space Mono, monospace" }}>
                <span style={{ fontSize: "20px" }}>
                  {selectedDistrict.tot_risk}
                </span>
                /10
              </span>
            </div>
          </div>

          {selectedDistrict.cvi !== undefined && selectedDistrict.cvi !== null && (
            <div
              className="bg-[#FDFBF6] dark:bg-[#3E322F] rounded-md p-4 flex flex-col justify-between"
              style={{
                border: "0.9px solid rgba(196, 123, 85, 0.18)",
              }}
            >
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center gap-2 justify-between flex-wrap leading-tight">
                Vulnerability (CVI)
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-sm text-white"
                  style={{
                    background:
                      selectedDistrict.cvi <= 0.25
                        ? "#00B050"
                        : selectedDistrict.cvi <= 0.5
                          ? "#FFB100"
                          : selectedDistrict.cvi <= 0.75
                            ? "#FF7F32"
                            : "#8f3301",
                    fontFamily: "Space Mono, monospace",
                  }}
                >
                  {
                    selectedDistrict.cvi <= 0.25
                      ? "LOW"
                      : selectedDistrict.cvi <= 0.5
                        ? "MEDIUM"
                        : selectedDistrict.cvi <= 0.75
                          ? "HIGH"
                          : "EXTREME"
                  }
                </span>
              </p>

              <div className="flex items-center mt-3 gap-3">
                <div
                  className="relative flex-1 h-2 rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #00FF00 0%, #FFFF00 40%, #FFA500 70%, #FF0000 100%)",
                  }}
                >
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-2 h-3 bg-white border border-gray-600 rounded-full shadow transition-all duration-500"
                    style={{
                      left: `calc(${Math.min(
                        (selectedDistrict.cvi ?? 0) * 100,
                        100
                      )}% - 6px)`,
                    }}
                  ></div>
                </div>
                <span className="text-orange-600 font-semibold whitespace-nowrap relative -top-1" style={{ fontFamily: "Space Mono, monospace" }}>
                  <span style={{ fontSize: "20px" }}>
                    {typeof selectedDistrict.cvi === "number" ? selectedDistrict.cvi.toFixed(2) : selectedDistrict.cvi}
                  </span>
                  /1
                </span>
              </div>
            </div>
          )}
        </div>


        <h4 className="text-xl font-normal">Hazards</h4>
        <div className="space-y-3">
          {RISK_KEYS.map((key: RiskKey) => {
            const rawValue = selectedDistrict[key];
            const severity = getSeverity(rawValue);
            const title = RISK_LABELS[key];

            const jsonKey = RISK_JSON_KEY[key];
            const description =
              riskDescriptions[jsonKey]?.[severity] ??
              "No description available for this hazard.";
            return (
              <Accordion
                key={key}
                icon={
                  <img
                    src={RISK_ICON_MAP[key]}
                    className="w-8 h-8 opacity-80"
                  />
                }
                label={title}
                badge={
                  <span
                    className="text-xs font-bold px-3 py-1 rounded-sm text-white"
                    style={{ background: getBadgeColor(severity) }}
                  >
                    {severity.toUpperCase()}
                  </span>
                }
              >
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {description}
                </p>
              </Accordion>
            );
          })}
        </div>

        {/* Historical Climate Trends Charts */}
        <div className="mt-6 flex justify-between">
          <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Historical Climate Trends</h4>
          {/* <span className="font-normal flex items-center gap-2 justify-between text-xs text-gray-500">
            1991-2025
          </span> */}
        </div>

        <div className="space-y-4 mt-3 mb-6">
          {/* Temperature Chart */}
          <div
            className="bg-[#FDFBF6] dark:bg-[#3E322F] rounded-md p-4 relative"
            style={{
              border: "0.9px solid rgba(196, 123, 85, 0.18)",
            }}
          >
            <div className="text-sm font-semibold mb-1 text-gray-800 dark:text-gray-200">Temperature Trend</div>
            <div className="text-xs text-gray-400 dark:text-gray-300 mb-4">°C · Daily Observed Ranges</div>
            <div style={{ width: "100%", height: 180, position: "relative" }}>
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-[#3E322F]/70 z-20">
                  <svg className="animate-spin h-6 w-6 text-[#a8492a]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#c47b55" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="#c47b55" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={tempData}
                  margin={{ top: 10, right: 10, bottom: 0, left: -25 }}
                >
                  <CartesianGrid stroke={isDark ? "#574945" : "#d4ccb6"} strokeWidth={0.4} vertical={false} />
                  <XAxis
                    dataKey="year"
                    type="number"
                    domain={[minTempYear, maxTempYear]}
                    ticks={tempXTicks}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? "#d6d3d1" : "#6b6b62", fontSize: 8 }}
                  />
                  <YAxis
                    dataKey="max"
                    type="number"
                    domain={[tempDomainMin, tempDomainMax]}
                    ticks={tempYTicks}
                    tickFormatter={(v) => v.toFixed(0)}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? "#d6d3d1" : "#6b6b62", fontSize: 8 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length > 0) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white dark:bg-[#3E322F] border border-[#d4ccb6] dark:border-[#c47b55]/30 p-2 rounded shadow-lg text-xs font-sans">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">{data.year}</div>
                            <div className="text-[#2d5673] dark:text-sky-300 mt-1">
                              Min: <strong>{data.min.toFixed(1)}°C</strong>
                            </div>
                            <div className="text-[#a8492a] dark:text-orange-300 mt-1">
                              Max: <strong>{data.max.toFixed(1)}°C</strong>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Line
                    name="Max Temp"
                    dataKey="max"
                    stroke="#a8492a"
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={{ r: 3 }}
                    type="monotone"
                  />
                  <Line
                    name="Min Temp"
                    dataKey="min"
                    stroke="#2d5673"
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={{ r: 3 }}
                    type="monotone"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 mt-2 text-xs">
              <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#a8492a" }}></div>
                Max. Temp
              </div>
              <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#2d5673" }}></div>
                Min. Temp
              </div>
            </div>
          </div>

          {/* Rainfall Chart */}
          <div
            className="bg-[#FDFBF6] dark:bg-[#3E322F] rounded-md p-4 relative"
            style={{
              border: "0.9px solid rgba(196, 123, 85, 0.18)",
            }}
          >
            <div className="text-sm font-semibold mb-1 text-gray-800 dark:text-gray-200">Annual Cumulative Rainfall</div>
            <div className="text-xs text-gray-400 dark:text-gray-300 mb-4">mm · Total Yearly Precipitation</div>
            <div style={{ width: "100%", height: 180, position: "relative" }}>
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-[#3E322F]/70 z-20">
                  <svg className="animate-spin h-6 w-6 text-[#2d5673]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#c47b55" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="#c47b55" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rainData}
                  margin={{ top: 10, right: 10, bottom: 0, left: -20 }}
                  barGap={0}
                >
                  <CartesianGrid stroke={isDark ? "#574945" : "#d4ccb6"} strokeWidth={0.4} vertical={false} />
                  <XAxis
                    dataKey="year"
                    type="number"
                    domain={[minRainYear, maxRainYear]}
                    ticks={rainXTicks}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? "#d6d3d1" : "#6b6b62", fontSize: 8 }}
                  />
                  <YAxis
                    dataKey="value"
                    type="number"
                    domain={[0, rainDomainMax]}
                    ticks={rainYTicks}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? "#d6d3d1" : "#6b6b62", fontSize: 8 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length > 0) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white dark:bg-[#3E322F] border border-[#d4ccb6] dark:border-[#c47b55]/30 p-2 rounded shadow-lg text-xs font-sans">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">{data.year}</div>
                            <div className="text-[#2d5673] dark:text-sky-300 mt-1">
                              Rainfall: <strong>{data.value} mm</strong>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" fill="#2d5673" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 mt-2 text-xs">
              <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#2d5673" }}></div>
                Annual Rainfall
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            if (selectedDistrict) {
              console.log("--- District Climate Profile Button Clicked:", selectedDistrict.district, "---");
              console.log("Meteorological drought:", selectedDistrict.haz_dr);
              console.log("Earthquack:", selectedDistrict.haz_eq);
              console.log("fire:", selectedDistrict.haz_fr);
              console.log("flood:", selectedDistrict.haz_fl);
              console.log("cyclone:", selectedDistrict.haz_cy);
              console.log("precipitation:", selectedDistrict.haz_ex_pr);
              console.log("heat stress:", selectedDistrict.haz_ht_stress);
              console.log("landslide:", selectedDistrict.haz_ls);
              console.log("urban flood:", selectedDistrict.haz_ur_fl);
            }
            onViewProfile();
          }}
          className="w-full py-3 px-4 mb-4 text-white font-semibold rounded-lg hover:bg-orange-600 transition cursor-pointer flex items-center justify-center gap-2"
          style={{
            background: "rgba(196, 123, 85, 1)",
            borderRadius: "57.14px",
            color: "#FFFFFF",
          }}
        >
          District Climate Profile
        </button>
        <div className="flex flex-col mb-2 mt-6">
          <span className="text-gray-500 mb-2" style={{ fontSize: "12px" }}>
            <p>Source: DiCRA Climate Risk Model v1.5</p>
          </span>
          <span className="text-gray-500" style={{ fontSize: "12px" }}>
            <p>Disclaimer: The climate risk score and risk index data provided on this website are model-based projections and are intended for informational purposes only.</p>
          </span>
        </div>
      </div>
      {(selectedDistrict.state === "TELANGANA" || selectedDistrict.state === "GUJARAT") && (
        <button
          onClick={() => setViewMoreRequested(true)}
          disabled={
            !(
              selectedDistrict.state === "TELANGANA" ||
              selectedDistrict.state === "GUJARAT"
            )
          }
          className="
      mt-4 py-3 px-4 w-full text-white font-semibold
      transition
      hover:bg-orange-600
      disabled:bg-gray-300 disabled:text-gray-500
      cursor-pointer
    "
          style={{
            background:
              selectedDistrict.state === "TELANGANA" ||
                selectedDistrict.state === "GUJARAT"
                ? "rgba(196, 123, 85, 1)"
                : "gray",
            borderRadius: "57.14px",
            color:
              selectedDistrict.state === "TELANGANA" ||
                selectedDistrict.state === "GUJARAT"
                ? "#FFFFFF"
                : "#000000",
          }}
        >
          View More
        </button>
      )}

    </div>
  );
};

export default RightPanel;
