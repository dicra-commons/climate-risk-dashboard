import drought from "../../assets/icons/drought.svg";
import earthquake from "../../assets/icons/earthquake.svg";
import fire from "../../assets/icons/fire.svg";
import flood from "../../assets/icons/riverine-flood.svg";
import cyclone from "../../assets/icons/cyclone.svg";
import extremePrecip from "../../assets/icons/rain.svg";
import heat from "../../assets/icons/ex_heat.svg";
import landslide from "../../assets/icons/landslide.svg";
import urbanFlood from "../../assets/icons/riverine-flood.svg";

export const RISK_ICON_MAP = {
  haz_dr: drought,
  haz_eq: earthquake,
  haz_fr: fire,
  haz_fl: flood,
  haz_cy: cyclone,
  haz_ex_pr: extremePrecip,
  haz_ht_stress: heat,
  haz_ls: landslide,
  haz_ur_fl: urbanFlood,
} as const;
