import React from "react";
import population from "../../assets/icons/pop-density.svg";
import literacy from "../../assets/icons/literacy.svg";
import femaleliteracy from "../../assets/icons/female_literacy.svg";
import gendergap from "../../assets/icons/gender-literacy.svg";
import farmer from "../../assets/icons/tot-farmer.svg";
import smallfarmer from "../../assets/icons/small-farmer.svg";
import croparea from "../../assets/icons/crop-area.svg";
import cropproduction from "../../assets/icons/crop-prod.svg";
import livestockpop from "../../assets/icons/livestock.svg";
import livestockdensity from "../../assets/icons/livestock-density.svg";
import exoticbreed from "../../assets/icons/animal_in_milk.svg";
import crossbreed from "../../assets/icons/pop-density.svg";
import milkprod from "../../assets/icons/milk-prod.svg";
import meatprod from "../../assets/icons/meat_prod.svg";
import croppedarea from "../../assets/icons/gross-croped-area.svg";
import sownarea from "../../assets/icons/net-sown-area.svg";
import irrigatedarea from "../../assets/icons/net-irrigated.svg";
import wasteland from "../../assets/icons/wasteland.svg";
import areaforest from "../../assets/icons/area-under-forest.svg";
import nonagri from "../../assets/icons/non-agri-land.svg";
import creditflow from "../../assets/icons/finance.svg";

interface ClimateDetailsProps {
  district: string;
  state: string;
  area: number;
  tot_risk: number;
  onClose: () => void;
  apiData: any;
  isLoading?: boolean;
}

const ClimateDetails: React.FC<ClimateDetailsProps> = ({
  apiData,
  isLoading
}) => {
  if (isLoading || !apiData) {
    return (
      <div className="flex justify-center items-center h-40">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#C47B55] border-t-transparent"></div>
      </div>
    );
  }
  const formatValue = (v: any) => {
    if (typeof v === "number") {
      return Number.isInteger(v) ? v : v.toFixed(2);
    }
    return v;
  };
  const Card = ({
    title,
    value,
    sub,
    icon,
    unit,
  }: {
    title: string;
    value: string | number;
    sub?: string;
    icon?: string | null;
    unit?: string;
  }) => (
    <div className="rounded-md p-4 bg-[#FDFBF6] border border-[rgba(196,123,85,0.18)]">
      <div className="flex items-center gap-3">
        {icon && <img src={icon} alt={title} className="w-8 h-8" />}

        <div>
          <p className="font-normal mb-2" style={{ color: "#8C8FA5", fontSize: "13px" }}>
            {title}
          </p>

          <div className="flex items-end">
            <p className="font-semibold leading-none" style={{ fontSize: "24px" }}>
              {formatValue(value)}
            </p>

            {unit && (
              <span
                className="ml-2 font-semibold"
                style={{ fontSize: "14px", lineHeight: "1.4" }}
              >
                {unit}
              </span>
            )}
          </div>

          {sub && <p className="text-xs text-gray-500 -mt-1">{sub}</p>}
        </div>
      </div>
    </div>
  );

  const valid = (v: any) =>
    v !== null && v !== undefined && v !== "" && !Number.isNaN(v);

  const demographics = [

    { title: "Population", key: "total_population", icon: population, unit: "" },
    { title: "Rural Population", key: "rural_population", icon: population, unit: "" },
    { title: "SC/ST Population", key: "scst_population", icon: population, unit: "" },
    { title: "Population Density", key: "rural_population_density", icon: population, unit: "/ Km²" },
    { title: "Literacy Rate", key: "literacy", icon: literacy, unit: "%" },
    { title: "Female Literacy Rate", key: "female_literacy", icon: femaleliteracy, unit: "%" },
    { title: "Gender Literacy Gap", key: "gender_gap", icon: gendergap, unit: "%" },
  ];

  const agriculture = [
    { title: "Total Farmers", key: "total_number_farmers", icon: farmer, unit: "" },
    { title: "Small Farmers", key: "small_farmers", icon: smallfarmer, unit: "" },
    { title: "Crop Area", key: "crop_area", icon: croparea, unit: "ha" },
    { title: "Crop Production", key: "crop_production", icon: cropproduction, unit: "MT" },
  ];

  const livestock = [
    { title: "Livestock Population", key: "livestock_population", icon: livestockpop, unit: "" },
    { title: "Livestock Density", key: "livestock_density", icon: livestockdensity, unit: "/ Km²" },
    { title: "Animals in Milk/ Exotic Breed", key: "animals_in_milk_exotic_crossbreed", icon: exoticbreed, unit: "" },
    { title: "Share of Cross Breeds", key: "share_cross_breed", icon: crossbreed, unit: "" },
    { title: "Milk Production", key: "milk_production", icon: milkprod, unit: "MT" },
    { title: "Meat Production", key: "meat_production", icon: meatprod, unit: "MT" },
  ];

  const landUse = [
    { title: "Gross Cropped Area", key: "gross_cropped_area", icon: croppedarea, unit: "ha" },
    { title: "Net Sown Area", key: "net_sown_area", icon: sownarea, unit: "ha" },
    { title: "Net Irrigated Area", key: "net_irrigated_area", icon: irrigatedarea, unit: "ha" },
    { title: "Degraded & Waste Land", key: "degraded_and_waste_land", icon: wasteland, unit: "ha" },
    { title: "Area Under Forest", key: "area_under_forest", icon: areaforest, unit: "Km²" },
    { title: "Non Agricultural Land", key: "land_put_to_non_agricultural_uses", icon: nonagri, unit: "ha" },
  ];

  const finance = [
    { title: "Credit Flow", key: "credit_flow", icon: creditflow, unit: "Cr" },
  ];

  const renderSection = (
    title: string,
    items: { title: string; key: string; unit?: string; icon?: string | null }[]
  ) => {
    const visible = items.filter((i) => valid(apiData?.[i.key]));
    if (visible.length === 0) return null;

    return (
      <>
        <h3 className="text-lg font-semibold mb-3">{title}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {visible.map((item) => (
            <Card
              key={item.key}
              title={item.title}
              value={apiData[item.key]}
              unit={item.unit}
              icon={item.icon}
            />
          ))}

        </div>
      </>
    );
  };

  return (
    <div className="p-2 sm:p-4">
      {renderSection("Demographics", demographics)}
      {renderSection("Agriculture", agriculture)}
      {renderSection("Livestock", livestock)}
      {renderSection("Land Use", landUse)}
      {renderSection("Finance", finance)}
      <span className="text-gray-500 mt-6" style={{ fontSize: "12px" }}>
        <p>Disclaimer:
          The information presented here is aggregated from various third-party sources and is provided for general informational purposes only.</p>
      </span>
    </div>
  );
};

export default ClimateDetails;
