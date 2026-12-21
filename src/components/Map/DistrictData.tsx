export interface DistrictData {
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
  geometry: GeoJSON.Geometry;
  centroid: { lon: number; lat: number } | null;
}
