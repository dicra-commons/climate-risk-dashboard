import React, { useState } from "react";
// import dicra from "../../assets/icons/dicra.svg";
// import dicraExpand from "../../assets/icons/dicra-expanded.svg";
// import map from "../../assets/icons/map.svg";
// import chart from "../../assets/icons/chart.svg";
// import mapselect from "../../assets/icons/map-select.svg";
// import chartselect from "../../assets/icons/chart-select.svg";
// import file from "../../assets/icons/file.svg";
import fileselect from "../../assets/icons/file-selected.svg";
import {
  FileText,
  LayoutDashboard,
  ChartNoAxesColumnIncreasing,
  ClipboardMinus,
  ChevronRight,
  ChevronLeft,
  Accessibility,
  Sun,
  Moon
} from "lucide-react";
import { AccessibilityMenu } from "../AccessibilityMenu";
import { useTheme } from "../../hooks/use-theme";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: "map" | "analytics" | "info" | "profile" | "search") => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  expanded,
  setExpanded
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const [a11yOpen, setA11yOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const DOCS_URL =
    `${import.meta.env.VITE_REACT_DOCS_URL || 'https://docs.dicra.org'}/docs/core-themes/overview/#climate-dashboard`;

  const topButtons = [
    {
      id: "toggle",
      icon: ChevronRight,
      iconExpanded: ChevronLeft,
      label: expanded ? "Collapse" : "Expand",
      isToggle: true,
    },
    { id: "map", icon: LayoutDashboard, label: "Map" },
    {
      id: "analytics",
      icon: ChartNoAxesColumnIncreasing,
      label: "Analytics",
    },
    {
      id: "profile",
      icon: ClipboardMinus,
      label: "Climate Risk Profile"
    },
    {
      id: "docs",
      icon: FileText,
      iconSelected: fileselect,
      label: "Docs",
    },
  ];

  const bottomButtons = [
    { id: "theme", icon: theme === "dark" ? Sun : Moon, label: "Theme" },
    { id: "accessibility", icon: Accessibility, label: "Accessibility options" },
  ];

  const renderButton = ({
    id,
    icon,
    iconSelected,
    isToggle,
    label,
  }: {
    id: string;
    icon: any;
    iconSelected?: string;
    isToggle?: boolean;
    label: string;
  }) => (
            <div
              key={id}
              className={`relative w-auto md:w-full flex items-center justify-center md:justify-start group ${isToggle ? "hidden md:flex" : "flex"
                }`}
            >
              {/* Active Indicator (except toggle & docs) */}
              {activeTab === id &&
                id !== "docs" &&
                !isToggle && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-14 bg-[#C26C39] hc:bg-[#AE6133] rounded-full hidden md:block"></span>
                )}

              {/* Expand / Collapse Button */}
              {isToggle ? (
                <div
                  className={`flex items-center w-full ${expanded
                    ? "justify-end px-4"
                    : "justify-center"
                    }`}
                >
                  <button
                    onClick={() => setExpanded(!expanded)}
                    className="w-10 h-10 rounded-full text-gray-500 text-[#6C6C6C] hover:text-[#B25D34] hover:bg-sidebar-accent transition-all duration-200 cursor-pointer flex items-center justify-center"
                    aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
                  >
                    {expanded ? (
                      <ChevronLeft size={24} />
                    ) : (
                      <ChevronRight size={24} />
                    )}
                  </button>
                  {/* Tooltip (only when collapsed) */}
                  {!expanded && (
                    <div
                      className="
                        absolute left-16
                        bg-white text-black text-xs
                        px-2 py-1 rounded-md border border-gray-200
                        opacity-0 group-hover:opacity-100
                        transition-opacity duration-200
                        whitespace-nowrap
                        pointer-events-none
                        z-[10000]
                        hidden md:block
                      "
                    >
                      {label}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Button */}
                  <button
                    onClick={() => {
                      if (id === "theme") {
                        toggleTheme();
                      } else if (id === "accessibility") {
                        setA11yOpen(true);
                      } else if (id === "docs") {
                        window.open(
                          DOCS_URL,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      } else {
                        setActiveTab(
                          id as "map" | "analytics" | "info" | "profile" | "search"
                        );
                      }
                    }}
                    onMouseEnter={() => setHovered(id)}
                    onMouseLeave={() => setHovered(null)}
                    aria-label={id === "theme" ? "Dark mode" : label}
                    aria-pressed={id === "theme" ? theme === "dark" : undefined}
                    aria-haspopup={id === "accessibility" ? "dialog" : undefined}
                    aria-expanded={id === "accessibility" ? a11yOpen : undefined}
                    aria-current={activeTab === id && id !== "docs" && id !== "theme" ? "page" : undefined}
                    className={`flex items-center gap-4 rounded-xl w-full cursor-pointer transition-all duration-200 justify-center p-2 ${expanded
                      ? "md:justify-start md:px-4 md:py-2"
                      : "md:justify-center md:p-2"
                      }`}
                  >

                    {typeof icon === "string" ? (
                      <img
                        src={
                          (activeTab === id ||
                            hovered === id
                            ? iconSelected
                            : icon) || undefined
                        }
                        alt={`${id} icon`}
                        className="w-6 h-6 object-contain transition-all duration-200"
                      />
                    ) : (
                      (() => {
                        const IconComponent = icon as React.ComponentType<any>;
                        const isSelected = activeTab === id || hovered === id || (id === "accessibility" && a11yOpen) || id === "theme" || id === "accessibility";
                        return (
                          <IconComponent
                            size={24}
                            className={`transition-all duration-200 ${isSelected ? "text-[#C26C39] hc:text-[#AE6133]" : "text-gray-400 dark:text-gray-500"
                              }`}
                          />
                        );
                      })()
                    )}


                    {expanded && (
                      <span
                        className={`font-medium transition-colors duration-200 ${activeTab === id ||
                          hovered === id ||
                          id === "theme" ||
                          id === "accessibility"
                          ? "text-[#C26C39] hc:text-[#AE6133]"
                          : "text-gray-700 dark:text-gray-200"
                          } hidden md:inline`}
                      >
                        {label}
                      </span>
                    )}
                  </button>

                  {/* Tooltip (only when collapsed) */}
                  {!expanded && (
                    <div
                      className="
                        absolute left-16
                        bg-white text-black text-xs
                        px-2 py-1 rounded-md border border-gray-200
                        opacity-0 group-hover:opacity-100
                        transition-opacity duration-200
                        whitespace-nowrap
                        pointer-events-none
                        z-[10000]
                        hidden md:block
                      "
                    >
                      {label}
                    </div>
                  )}
                </>
              )}
            </div>
  );

  return (
    <div
      className={`flex flex-row md:flex-col bg-white dark:bg-[#202228] h-16 md:h-screen border-t md:border-t-0 md:border-r border-gray-200 dark:border-gray-700 w-full md:w-20 ${expanded ? "md:w-56" : "md:w-20"
        } fixed bottom-0 left-0 right-0 z-[999] md:relative md:bottom-auto md:left-auto md:right-auto md:z-[100] md:-mt-3 transition-all duration-300`}
    >
      <div className="flex flex-row md:flex-col items-center justify-around md:justify-start w-full py-1 md:pt-9 md:pb-[10px] gap-1 md:gap-6 h-full">
        {topButtons.map(renderButton)}
        <div className="hidden md:flex md:flex-col md:w-full md:gap-6 md:mt-auto">
          {bottomButtons.map(renderButton)}
        </div>
      </div>
      <AccessibilityMenu open={a11yOpen} onClose={() => setA11yOpen(false)} />
    </div>
  );
};

export default Sidebar;
