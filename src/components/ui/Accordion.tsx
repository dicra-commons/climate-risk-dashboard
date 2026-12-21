import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
// import { RISK_ICON_MAP } from "../RightPanel/riskIcons";

interface AccordionProps {
  icon: React.ReactNode;           
  label: string;                   
  badge: React.ReactNode;         
  children: React.ReactNode;       
}

const Accordion: React.FC<AccordionProps> = ({ icon, label, badge, children }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-gray-200 dark:border-gray-700 pb-3">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-3"
      >
        <div className="flex items-center gap-3">
          {icon}
          <span className="text-gray-900 dark:text-white font-medium">
            {label}
          </span>
          
          {open ? (
            <ChevronUp className="w-4 h-4 text-gray-500 dark:text-gray-300" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-300" />
          )}
        </div>

        <div className="flex items-center gap-2" style={{ fontFamily: "Space Mono, monospace"}}>
          {badge}

        </div>
      </button>

      {open && (
        <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
};

export default Accordion;
