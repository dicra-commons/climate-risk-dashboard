import { useState, useEffect, useMemo } from "react";
import ScatterChartComponent from "../ui/ScatterChart";
import { getAllDistrictsFromPmtiles, type PmtilesDistrictData } from "../../utils/pmtilesHelper";

const hazards = [
  { key: "haz_dr", label: "Drought", color: "#c47b55" },
  { key: "haz_eq", label: "Earthquake", color: "#c47b55" },
  { key: "haz_fr", label: "Fire", color: "#c47b55" },
  { key: "haz_fl", label: "Riverine Flood", color: "#c47b55" },
  { key: "haz_cy", label: "Cyclone", color: "#c47b55" },
  { key: "haz_ex_pr", label: "Precipitation", color: "#c47b55" },
  { key: "haz_ht_stress", label: "Heat Stress", color: "#c47b55" },
  { key: "haz_ls", label: "Landslide", color: "#c47b55" },
  { key: "haz_ur_fl", label: "Urban Flood", color: "#c47b55" },
];

const Analytics = () => {
  const [selectedHazard, setSelectedHazard] = useState("haz_dr");
  const [districts, setDistricts] = useState<PmtilesDistrictData[]>([]);
  const [selectedState, setSelectedState] = useState<string>("ANDAMAN & NICOBAR");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const data = await getAllDistrictsFromPmtiles();
        setDistricts(data);
      } catch (err) {
        console.error("Failed to load PMTiles data in Analytics:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const statesList = useMemo(() => {
    const uniqueStates = Array.from(new Set(districts.map((d) => d.state)));
    return uniqueStates.filter(Boolean).sort();
  }, [districts]);

  const filteredDistricts = useMemo(() => {
    if (!selectedState) return [];
    return districts.filter((d) => d.state === selectedState);
  }, [districts, selectedState]);

  return (
    <div className="w-full h-full flex flex-col bg-white border rounded-md dark:bg-[#202228] dark:border-gray-800">
      <h2 className="text-gray-700 dark:text-gray-200 p-6 text-2xl font-semibold border-b dark:border-gray-800">
        Analytics
      </h2>

      <div className="flex-1 overflow-auto p-6 space-y-6 scroll-hidden">
        <h3 className="text-xl md:text-xl font-medium text-gray-800 dark:text-gray-100 mb-6">
          District Prioritization for Climate Adaptation Planning
        </h3>
        <p className="text-gray-700 dark:text-gray-300 text-lg mb-8">
          This tool helps users identify priority districts for climate adaptation investments and programme design. It plots each district’s Climate Vulnerability Index on the X-axis against a user-selected parameter on the Y-axis - such as drought or flood proneness, cyclone risk, etc. The resulting visualization enables government agencies, planners, and banks to quickly pinpoint districts that require urgent attention or strategic interventions, supporting evidence-based and climate-resilient decision-making.
        </p>

        <div className="flex flex-col items-center w-full">
          {/* State selector */}
          <div className="w-full max-w-5xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Select State:</span>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="border border-gray-300 dark:border-gray-700 rounded px-3 py-1.5 text-sm outline-none bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 cursor-pointer shadow-sm focus:border-[#c47b55]"
                disabled={isLoading}
              >
                <option value="" className="bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200">-- Choose a State --</option>
                {statesList.map((stateName) => (
                  <option key={stateName} value={stateName} className="bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200">
                    {stateName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Risk selection buttons */}
          <div className="flex flex-wrap gap-2 justify-center mb-6">
            {hazards.map((h) => (
              <button
                key={h.key}
                onClick={() => setSelectedHazard(h.key)}
                className="px-4 py-2 rounded-sm font-semibold text-white cursor-pointer"
                style={{
                  backgroundColor: selectedHazard === h.key ? h.color : "#d1d5dc",
                  color: selectedHazard === h.key ? "#ffffff" : "#374151",
                }}
              >
                {h.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="w-full max-w-5xl h-[450px] flex flex-col items-center justify-center border rounded-lg bg-gray-50/50 dark:bg-gray-800/50">
              <svg className="animate-spin h-8 w-8 text-[#c47b55] mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span className="text-gray-500 dark:text-gray-400 font-medium">Loading PMTiles dataset...</span>
            </div>
          ) : selectedState ? (
            <div className="w-full max-w-5xl h-[450px] mb-2">
              <ScatterChartComponent
                data={filteredDistricts}
                xKey="cvi"
                yKey={selectedHazard}
                color={hazards.find((h) => h.key === selectedHazard)?.color || "#C47B55"}
              />
            </div>
          ) : (
            <div className="w-full max-w-5xl h-[400px] flex flex-col items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50/30 dark:bg-gray-800/10 mb-2">
              <span className="text-gray-500 dark:text-gray-400 font-medium">
                Please select a state to view the climate adaptation analytics chart
              </span>
            </div>
          )}

          <div className="flex flex-col mb-2 mt-6">
            <span className="text-gray-500 mb-2" style={{ fontSize: "12px" }}>
              <p className="text-gray-500 mb-4">Source: DiCRA Climate Risk Model v1.5</p>
              {/* <p>DiCRA Climate Risk Model v1.5</p> */}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Analytics;
