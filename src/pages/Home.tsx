import React, { useState, useRef, useEffect } from "react";
import PmtilesMap, {
  type PmtilesMapHandle,
} from "../components/Map/PmtilesMap";
import Sidebar from "../components/Sidebar/Sidebar";
import Header from "../components/Header/Header";
import Modal from "../components/Modal/Modal";
import InitialModal from "../components/Modal/InitialModal";
import RightPanel from "../components/RightPanel/RightPanel";
import ClimateDetails from "../components/ClimateDetails/ClimateDetails";
import Analytics from "../components/Analytics/Analytics";
import DistrictProfile from "../components/DistrictProfile/DistrictClimateRiskProfile";
import { getDistrict } from "../api/ApiService";
import SearchPage from "../components/SearchPage/SearchPage";
import { PMTiles } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { featureCollection, union } from "@turf/turf";
import districtsData from "../components/districts.json";
import { useTheme } from "../hooks/use-theme";

// Vite's BASE_URL is "/" at the root and "/climate/" when served under a path
// prefix. History writes below must carry it or a refresh lands on the wrong site.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");


const getUrlParams = () => {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const district = params.get("district");
  return { district };
};

const Home: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [selectedState, setSelectedState] = useState("");

  // Initialize states based on window.location.pathname and search parameters
  const [activeTab, setActiveTab] = useState<"map" | "analytics" | "info" | "profile" | "search">(() => {
    const path = window.location.pathname;
    if (path === `${BASE}/analytics`) return "analytics";
    if (path === `${BASE}/profile`) {
      const { district } = getUrlParams();
      if (district) return "profile";
    }
    return "map";
  });
  const [searchOpen, setSearchOpen] = useState<boolean>(() => {
    const path = window.location.pathname;
    if (path === `${BASE}/profile`) {
      const { district } = getUrlParams();
      return !district;
    }
    return false;
  });

  const [districtData] = useState<any>(null);
  const [viewMoreData, setViewMoreData] = useState(null);
  const [viewMoreRequested, setViewMoreRequested] = useState(false);

  const [selectedDistrict, setSelectedDistrict] = useState<any | null>(null);

  const [welcomeModal, setWelcomeModal] = useState(() => {
    const path = window.location.pathname;
    return path === `${BASE}/map` || path === `${BASE}/` || path === BASE;
  });
  const [viewMore, setViewMore] = useState(false);
  const mapRef = useRef<PmtilesMapHandle>(null);
  const [isResolvingGeometry, setIsResolvingGeometry] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  // Normalize initial path to /map if unknown
  useEffect(() => {
    const path = window.location.pathname;
    if (path !== `${BASE}/map` && path !== `${BASE}/analytics` && path !== `${BASE}/profile`) {
      window.history.replaceState(null, "", `${BASE}/map`);
    }
  }, []);

  // Load district from URL query parameters on mount
  useEffect(() => {
    const loadDistrictFromUrl = async () => {
      const { district: districtName } = getUrlParams();
      if (window.location.pathname === `${BASE}/profile` && districtName && !selectedDistrict) {
        const cleanSearchName = decodeURIComponent(districtName).replace(/\s+/g, "").toLowerCase();
        const found = districtsData.find(
          (d) => d.district.replace(/\s+/g, "").toLowerCase() === cleanSearchName
        );
        if (found) {
          setIsResolvingGeometry(true);
          try {
            const resolved = await resolveDistrictGeometry(found);
            setSelectedDistrict({
              ...found,
              ...resolved.properties,
              geometry: resolved.geometry
            });
          } catch (err) {
            console.error("Error loading district from URL:", err);
            setSelectedDistrict({
              ...found,
              geometry: { type: "Polygon", coordinates: [] }
            });
          } finally {
            setIsResolvingGeometry(false);
          }
        } else {
          setSearchOpen(true);
          setActiveTab("map");
        }
      }
    };
    loadDistrictFromUrl();
  }, []);

  // Listen to popstate event (browser back/forward button clicks)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      const districtName = params.get("district");

      if (path === `${BASE}/analytics`) {
        setActiveTab("analytics");
        setSearchOpen(false);
      } else if (path === `${BASE}/profile`) {
        if (districtName) {
          setSearchOpen(false);
          setActiveTab("profile");
          const cleanSearchName = decodeURIComponent(districtName).replace(/\s+/g, "").toLowerCase();
          // Check if we need to load/change the selected district
          const currentDistrictClean = selectedDistrict?.district.replace(/\s+/g, "").toLowerCase();
          if (!selectedDistrict || currentDistrictClean !== cleanSearchName) {
            const found = districtsData.find(
              (d) => d.district.replace(/\s+/g, "").toLowerCase() === cleanSearchName
            );
            if (found) {
              const loadGeometry = async () => {
                setIsResolvingGeometry(true);
                try {
                  const resolved = await resolveDistrictGeometry(found);
                  setSelectedDistrict({
                    ...found,
                    ...resolved.properties,
                    geometry: resolved.geometry
                  });
                } catch (err) {
                  setSelectedDistrict({
                    ...found,
                    geometry: { type: "Polygon", coordinates: [] }
                  });
                } finally {
                  setIsResolvingGeometry(false);
                }
              };
              loadGeometry();
            }
          }
        } else {
          setSearchOpen(true);
          setActiveTab("map");
        }
      } else {
        setActiveTab("map");
        setSearchOpen(false);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [selectedDistrict]);

  // Sync state changes to browser URL path
  useEffect(() => {
    let targetPath = `${BASE}/map`;
    if (searchOpen) {
      targetPath = `${BASE}/profile`;
    } else if (activeTab === "analytics") {
      targetPath = `${BASE}/analytics`;
    } else if (activeTab === "profile" && selectedDistrict) {
      const cleanDistrictName = selectedDistrict.district.replace(/\s+/g, "");
      targetPath = `${BASE}/profile?district=${encodeURIComponent(cleanDistrictName)}`;
    } else if (activeTab === "map" || activeTab === "info") {
      targetPath = `${BASE}/map`;
    }

    const currentUrl = window.location.pathname + window.location.search;
    if (currentUrl !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
  }, [activeTab, searchOpen, selectedDistrict]);

  const handleTabChange = (tab: "map" | "analytics" | "info" | "profile" | "search") => {
    if (tab === "profile") {
      setSearchOpen(true);
    } else {
      setSearchOpen(false); // Close search when switching to other tabs
      if (tab === "map") {
        setSelectedState("");
        setSelectedDistrict(null);
      }
      setActiveTab(tab);
    }
  };

  const lon2tile = (lon: number, zoom: number) => {
    return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
  };
  const lat2tile = (lat: number, zoom: number) => {
    return Math.floor(
      ((1 -
        Math.log(
          Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)
        ) /
        Math.PI) /
        2) *
      Math.pow(2, zoom)
    );
  };

  const resolveDistrictGeometry = async (district: any) => {
    if (!district.centroid) return district.geometry || { type: "Polygon", coordinates: [] };

    try {
      const zoom = 5;
      const centerX = lon2tile(district.centroid.lon, zoom);
      const centerY = lat2tile(district.centroid.lat, zoom);
      const pmtilesUrl = `${import.meta.env.VITE_REACT_DATA_URL}/climaterisk/data/dcrp_districts.pmtiles`;
      const p = new PMTiles(pmtilesUrl);

      const features: any[] = [];
      // Query 3x3 tiles around the centroid at zoom level 5 to collect all clipped pieces
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const x = centerX + dx;
          const y = centerY + dy;
          try {
            const res = await p.getZxy(zoom, x, y);
            if (!res) continue;
            const pbf = new PbfReader(res.data);
            const tile = new VectorTile(pbf as any);
            if (tile.layers.districts) {
              const layer = tile.layers.districts;
              for (let i = 0; i < layer.length; i++) {
                const feature = layer.feature(i);
                if (
                  feature.properties.district &&
                  String(feature.properties.district).trim().toLowerCase() === district.district.toLowerCase()
                ) {
                  features.push(feature.toGeoJSON(x, y, zoom));
                }
              }
            }
          } catch (e) {
            // ignore specific tile error
          }
        }
      }

      if (features.length > 0) {
        if (features.length === 1) {
          return { geometry: features[0].geometry, properties: features[0].properties };
        } else {
          const fc = featureCollection(features) as any;
          const unioned = union(fc);
          return { geometry: unioned ? unioned.geometry : features[0].geometry, properties: features[0].properties };
        }
      }
    } catch (err: any) {
      console.error("Error resolving unclipped geometry:", err);
      if (err instanceof Error) {
        console.error(err.stack);
      }
    }
    return { geometry: district.geometry || { type: "Polygon", coordinates: [] }, properties: {} };
  };

  const handleSelectDistrictFromSearch = async (district: any) => {
    setIsResolvingGeometry(true);
    try {
      const resolved = await resolveDistrictGeometry(district);
      setSelectedDistrict({
        ...district,
        ...resolved.properties,
        geometry: resolved.geometry
      });
      setActiveTab("profile");
    } catch (err) {
      console.error("Error handling search district select:", err);
      setSelectedDistrict({
        ...district,
        geometry: district.geometry || { type: "Polygon", coordinates: [] }
      });
      setActiveTab("profile");
    } finally {
      setIsResolvingGeometry(false);
    }
  };

  const handleViewProfile = async () => {
    if (!selectedDistrict) return;
    setIsResolvingGeometry(true);
    try {
      const resolved = await resolveDistrictGeometry(selectedDistrict);
      setSelectedDistrict({
        ...selectedDistrict,
        ...resolved.properties,
        geometry: resolved.geometry
      });
      setActiveTab("profile");
    } catch (err) {
      console.error("Error handling view profile geometry load:", err);
      setActiveTab("profile");
    } finally {
      setIsResolvingGeometry(false);
    }
  };
  // Fetch district data
  useEffect(() => {
    const fetchData = async () => {
      if (!viewMoreRequested || !selectedDistrict?.fid) return;

      try {
        const response = await getDistrict(selectedDistrict.fid);
        console.log("View More API Response:", response?.data);

        setViewMoreData(response?.data);
        setViewMore(true);
      } catch (err) {
        console.error("Error fetching district data:", err);
      } finally {
        setViewMoreRequested(false);
      }
    };

    fetchData();
  }, [viewMoreRequested, selectedDistrict]);

  useEffect(() => {
    setTimeout(() => {
      // mapRef.current?.resizeMap?.();
    }, 350); // matches duration-300
  }, [selectedDistrict]);

  return (
    <div
      className={`flex flex-col md:flex-row h-screen pb-16 md:pb-0 ${theme === "dark" ? "bg-[#202228] text-white" : "bg-gray-50 text-black"
        }`}
    >
      <a
        href="#main-content"
        onClick={(e) => {
          // HashRouter owns the hash, so move focus without changing the route.
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[1000] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[#C26C39] focus:shadow-lg focus:outline-2 focus:outline-[#C26C39]"
      >
        Skip to main content
      </a>
      <Sidebar
        activeTab={searchOpen ? "profile" : activeTab}
        setActiveTab={handleTabChange}
        expanded={sidebarExpanded}
        setExpanded={setSidebarExpanded}
      />

      <div className="flex flex-col flex-1">
        <Header
          theme={theme}
          toggleTheme={toggleTheme}
          selectedState={selectedState}
          setSelectedState={setSelectedState}
          onInfoClick={() => setWelcomeModal(true)}
          activeTab={activeTab}
          onToggleSidebar={() => setSidebarExpanded(!sidebarExpanded)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 relative flex focus:outline-none bg-[#F5F5F5] dark:bg-[#202228]"
          style={{ minHeight: 0 }}
        >
          {/* Map container - always full width, RightPanel floats over it */}
          <div className="h-full w-full">
            {activeTab === "map" && (
              <>
                <PmtilesMap
                  ref={mapRef}
                  selectedState={selectedState}
                  rightPanelOpen={!!selectedDistrict}
                  onDistrictClick={(feature) => {
                    setSelectedDistrict(feature);
                    // console.log("--- District Clicked:", feature.district, "---");
                    // console.log("fid:", feature.fid);
                    // console.log("Meteorological drought:", feature.haz_dr);
                    // console.log("cvi:", feature.cvi);
                    // console.log("Earthquake:", feature.haz_eq);
                    // console.log("fire:", feature.haz_fr);
                    // console.log("flood:", feature.haz_fl);
                    // console.log("cyclone:", feature.haz_cy);
                    // console.log("precipitation:", feature.haz_ex_pr);
                    // console.log("heat stress:", feature.haz_ht_stress);
                    // console.log("landslide:", feature.haz_ls);
                    // console.log("urban flood:", feature.haz_ur_fl);
                  }}
                />
              </>
            )}
            {activeTab === "analytics" && <Analytics />}
            {activeTab === "profile" && (
              <DistrictProfile district={selectedDistrict} onSelectDistrictClick={() => setSearchOpen(true)} />
            )}

          </div>

          {/* Right Panel */}
          {activeTab === "map" && (
            <RightPanel
              selectedDistrict={selectedDistrict}
              onClose={() => setSelectedDistrict(null)}
              onClearHighlight={() => mapRef.current?.clearHighlight()}
              districtData={districtData}
              onViewMore={(apiData: any) => {
                setViewMoreData(apiData);
                setViewMore(true);
              }}
              setViewMoreRequested={setViewMoreRequested}
              onViewProfile={handleViewProfile}
            />
          )}
        </main>
      </div>

      {/* Initial Modal */}
      <InitialModal
        open={welcomeModal}
        onClose={() => setWelcomeModal(false)}
        selectedState={selectedState}
        setSelectedState={setSelectedState}
      />

      {/* View More Modal */}
      <Modal
        open={viewMore}
        onClose={() => setViewMore(false)}
        title={selectedDistrict?.district}
      >
        {selectedDistrict && (
          <ClimateDetails
            district={selectedDistrict.district}
            state={selectedDistrict.state}
            area={selectedDistrict.area}
            tot_risk={selectedDistrict.tot_risk}
            onClose={() => setViewMore(false)}
            apiData={viewMoreData}
          />
        )}
      </Modal>

      {isResolvingGeometry && (
        <div className="fixed inset-0 z-[9999] bg-white/80 dark:bg-[#202228]/80 backdrop-blur-sm flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-[#C47B55] border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-700 dark:text-gray-200 font-medium">Loading District Profile...</p>
          </div>
        </div>
      )}

      {searchOpen && (
        <SearchPage
          onSelectDistrict={(district) => {
            setSearchOpen(false);
            handleSelectDistrictFromSearch(district);
          }}
          onClose={() => setSearchOpen(false)}
          isResolvingGeometry={isResolvingGeometry}
        />
      )}
    </div>
  );
};

export default Home;
