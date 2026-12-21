import React, { useState } from "react";

const Toggle: React.FC = () => {
  const [selected, setSelected] = useState<"Point" | "District">("Point");

  return (
    <div className="inline-flex bg-gray-100 rounded-full p-1 shadow-inner">
      <button
        onClick={() => setSelected("Point")}
        className={`px-4 py-1 rounded-full text-sm font-medium transition-all ${
          selected === "Point"
            ? "bg-green-600 text-white shadow"
            : "text-gray-600 hover:text-gray-800"
        }`}
      >
        Point
      </button>
      <button
        onClick={() => setSelected("District")}
        className={`px-4 py-1 rounded-full text-sm font-medium transition-all ${
          selected === "District"
            ? "bg-green-600 text-white shadow"
            : "text-gray-600 hover:text-gray-800"
        }`}
      >
        District
      </button>
    </div>
  );
};

export default Toggle;
