import React from "react";
// import { Sun, Moon } from "lucide-react";
import states from "../state.json";
import { Info } from "lucide-react";
import dicraLogo from "../../assets/icons/nabard-dicra-undp.png";

interface HeaderProps {
  theme: "light" | "dark";
  toggleTheme?: () => void;
  selectedState: string;
  setSelectedState: (state: string) => void;
  onInfoClick: () => void;
  activeTab: "map" | "analytics" | "info" | "profile" | "search";
  onToggleSidebar: () => void;
}


const Header: React.FC<HeaderProps> = ({
  theme,
  // toggleTheme,
  selectedState,
  setSelectedState,
  onInfoClick,
  activeTab
}) => {
  return (
    <header
      className={`px-4 py-2 border-b ${theme === "dark" ? "border-gray-700" : "border-gray-200"
        }`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:h-16">
        {/* Top Row on Mobile / Left Section on Desktop */}
        <div className="flex items-center justify-between md:justify-start w-full md:w-auto gap-2">
          <div className="flex items-center gap-3">
            <img
              src={dicraLogo}
              alt="DiCRA NABARD UNDP Logo"
              className="h-12 w-auto object-contain"
            />
            <h1 className="font-medium text-lg md:text-[23px]">
              Climate Risk Dashboard
            </h1>
          </div>

          {/* Mobile-only Info Button */}
          <button
            onClick={onInfoClick}
            className="md:hidden p-2 flex items-center justify-center rounded-full border border-gray-300 hover:bg-gray-100 transition flex-none shrink-0"
            aria-label="Information"
          >
            <Info style={{ color: "#C47B55" }} size={20} />
          </button>
        </div>

        {/* Bottom Row on Mobile / Right Section on Desktop */}
        <div className="flex items-center gap-4 w-full md:w-auto">
          {/* Desktop-only Info Button */}
          <button
            onClick={onInfoClick}
            className="hidden md:flex p-2 items-center justify-center rounded-full border border-gray-300 hover:bg-gray-100 transition flex-none shrink-0"
            aria-label="Information"
          >
            <Info style={{ color: "#C47B55" }} size={22} />
          </button>

          {activeTab !== "analytics" && activeTab !== "profile" && activeTab !== "search" && (
            <div className="relative w-full md:w-48">
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                aria-label="Select state"
                className={`appearance-none w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 ${theme === "dark"
                  ? "bg-gray-800 border-gray-700 text-white"
                  : "bg-orange-100 border-gray-300 text-gray-900"
                  }`}
              >
                <option value="" disabled hidden>
                  Select State
                </option>

                {states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>

              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2">
                <svg
                  className="w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
