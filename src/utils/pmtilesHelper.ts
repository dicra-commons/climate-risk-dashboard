import { PMTiles } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";

export interface PmtilesDistrictData {
  fid: number;
  district: string;
  state: string;
  cvi: number;
  haz_dr: number;
  haz_eq: number;
  haz_fr: number;
  haz_fl: number;
  haz_cy: number;
  haz_ex_pr: number;
  haz_ht_stress: number;
  haz_ls: number;
  haz_ur_fl: number;
  tot_risk: number;
  area_km2: number;
  centroid?: string;
  [key: string]: any;
}

let cachedDistricts: PmtilesDistrictData[] | null = null;
let loadingPromise: Promise<PmtilesDistrictData[]> | null = null;

const lon2tile = (lon: number, zoom: number): number => {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
};

const lat2tile = (lat: number, zoom: number): number => {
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

export async function getAllDistrictsFromPmtiles(): Promise<PmtilesDistrictData[]> {
  if (cachedDistricts) {
    return cachedDistricts;
  }
  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    const pmtilesUrl = `${import.meta.env.VITE_REACT_DATA_URL}/climaterisk/data/dcrp_districts_data.pmtiles`;
    const p = new PMTiles(pmtilesUrl);

    const zoom = 4;
    const minX = lon2tile(68.0, zoom);
    const maxX = lon2tile(97.5, zoom);
    const minY = lat2tile(37.5, zoom);
    const maxY = lat2tile(7.5, zoom);

    const allFeaturesMap: Record<number, PmtilesDistrictData> = {};

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        try {
          const res = await p.getZxy(zoom, x, y);
          if (!res) continue;
          const pbf = new PbfReader(res.data);
          const tile = new VectorTile(pbf as any);

          for (const layerName of Object.keys(tile.layers)) {
            const layer = tile.layers[layerName];
            for (let i = 0; i < layer.length; i++) {
              const f = layer.feature(i);
              const props = f.properties as any;
              if (props.fid !== undefined && props.district) {
                allFeaturesMap[props.fid] = {
                  ...props,
                  fid: Number(props.fid),
                  cvi: Number(props.cvi ?? 0),
                  haz_dr: Number(props.haz_dr ?? 0),
                  haz_eq: Number(props.haz_eq ?? 0),
                  haz_fr: Number(props.haz_fr ?? 0),
                  haz_fl: Number(props.haz_fl ?? 0),
                  haz_cy: Number(props.haz_cy ?? 0),
                  haz_ex_pr: Number(props.haz_ex_pr ?? 0),
                  haz_ht_stress: Number(props.haz_ht_stress ?? 0),
                  haz_ls: Number(props.haz_ls ?? 0),
                  haz_ur_fl: Number(props.haz_ur_fl ?? 0),
                  tot_risk: Number(props.tot_risk ?? 0),
                  area_km2: Number(props.area_km2 ?? 0),
                };
              }
            }
          }
        } catch (e) {
          console.error(`Error loading pmtiles tile ${zoom}/${x}/${y}:`, e);
        }
      }
    }

    cachedDistricts = Object.values(allFeaturesMap);
    return cachedDistricts;
  })();

  return loadingPromise;
}
