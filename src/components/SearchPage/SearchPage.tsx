import React, { useState, useEffect, useRef } from "react";
import { Search, X, Loader2 } from "lucide-react";
import districtsData from "../districts.json";

interface District {
  fid: number | null;
  district: string;
  state: string;
  area: number;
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
  centroid: { lon: number; lat: number } | null;
}

interface SearchPageProps {
  onSelectDistrict: (district: District) => void;
  onClose: () => void;
  isResolvingGeometry: boolean;
}

const SearchPage: React.FC<SearchPageProps> = ({
  onSelectDistrict,
  onClose,
  isResolvingGeometry,
}) => {
  const [query, setQuery] = useState("");
  const [filteredDistricts, setFilteredDistricts] = useState<District[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Close dropdown or modal on click outside / backdrop click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter districts when query changes
  useEffect(() => {
    if (query.trim() === "") {
      // Show ALL districts when search query is empty
      setFilteredDistricts(districtsData);
      setSelectedIndex(-1);
      return;
    }

    const normalizedQuery = query.toLowerCase();
    const matches = districtsData.filter(
      (item) =>
        item.district.toLowerCase().includes(normalizedQuery) ||
        item.state.toLowerCase().includes(normalizedQuery)
    );

    setFilteredDistricts(matches);
    setSelectedIndex(-1);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      onClose();
      return;
    }

    if (!showDropdown || filteredDistricts.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < filteredDistricts.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredDistricts.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < filteredDistricts.length) {
        selectDistrict(filteredDistricts[selectedIndex]);
      } else if (filteredDistricts.length > 0) {
        selectDistrict(filteredDistricts[0]);
      }
    }
  };

  const selectDistrict = (district: District) => {
    setQuery(`${district.district}, ${district.state}`);
    setShowDropdown(false);
    onSelectDistrict(district);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };



  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-32 bg-black/45 backdrop-blur-sm p-4 transition-all duration-200"
    >
      {/* Loading Overlay */}
      {isResolvingGeometry && (
        <div className="absolute inset-0 bg-white/40 dark:bg-[#202228]/40 backdrop-blur-md z-50 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-[#C26C39] animate-spin mb-4" />
          {/* <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Resolving Boundary Geometry...
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Fetching vector tiles from secure cloud storage
          </p> */}
        </div>
      )}

      {/* Floating Spotlight Search Bar */}
      <div className="w-full max-w-[650px] relative" ref={dropdownRef}>
        <div
          className={`flex items-center w-full bg-white dark:bg-[#202228] border ${showDropdown && filteredDistricts.length > 0
            ? "border-gray-200 dark:border-gray-800 rounded-t-2xl shadow-xl"
            : "border-gray-200 dark:border-gray-800 rounded-full hover:shadow-lg focus-within:shadow-lg focus-within:border-[#C26C39] dark:focus-within:border-[#C26C39]"
            } h-14 px-5 transition-all duration-200`}
        >
          <Search className="w-5 h-5 text-gray-400 dark:text-gray-500 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Search districts"
            className="flex-1 h-full bg-transparent outline-none border-none text-lg text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Search districts"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onClick={() => setShowDropdown(true)}
            onKeyDown={handleKeyDown}
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-2 shrink-0" />
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0"
            title="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Autocomplete Dropdown - Fixed with parent overflow-hidden for rounded corners */}
        {showDropdown && filteredDistricts.length > 0 && (
          <div className="absolute left-0 right-0 bg-white dark:bg-[#202228] border-x border-b border-gray-200 dark:border-gray-800 rounded-b-2xl shadow-2xl overflow-hidden z-40">
            <div className="w-full h-px bg-gray-100 dark:bg-gray-800" />
            <div className="max-h-[300px] overflow-y-auto py-2">
              {filteredDistricts.map((item, index) => (
                <div
                  key={item.district + item.state}
                  onClick={() => selectDistrict(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between px-6 py-3 cursor-pointer transition-all duration-150 ${index === selectedIndex
                    ? "bg-orange-50/80 text-[#C26C39] dark:bg-orange-950/30 dark:text-orange-400 font-semibold"
                    : "bg-transparent text-gray-800 dark:text-gray-200 hover:bg-orange-50/40 dark:hover:bg-orange-950/10 hover:text-[#C26C39] dark:hover:text-orange-400"
                    }`}
                >
                  <div className="flex items-center min-w-0">
                    <Search className={`w-4 h-4 mr-4 shrink-0 transition-colors ${index === selectedIndex ? "text-[#C26C39] dark:text-orange-400" : "text-gray-400 dark:text-gray-500"
                      }`} />
                    <span className="truncate">
                      {item.district}
                    </span>
                    <span className={`text-xs ml-2 truncate transition-colors ${index === selectedIndex ? "text-orange-400/80 dark:text-orange-500/70" : "text-gray-400 dark:text-gray-500"
                      }`}>
                      ({item.state})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
