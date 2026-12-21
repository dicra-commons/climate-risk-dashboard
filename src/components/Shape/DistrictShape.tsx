// import React, { useMemo } from "react";
// import { ComposableMap, Geographies, Geography } from "react-simple-maps";

// interface DistrictShapeProps {
//   geometry: GeoJSON.Geometry;
//   className?: string;
// }

// const DistrictShape: React.FC<DistrictShapeProps> = ({ 
//   geometry, 
//   className = "w-full h-full" 
// }) => {
//   const { geoData, center, scale } = useMemo(() => {
//     if (!geometry) return { geoData: null, center: [0, 0] as [number, number], scale: 1 };

//     // Calculate bounds and center from geometry
//     let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    
//     const extractBounds = (geom: GeoJSON.Geometry) => {
//       if (geom.type === "Polygon") {
//         geom.coordinates.flat().forEach(([lon, lat]) => {
//           minLon = Math.min(minLon, lon);
//           maxLon = Math.max(maxLon, lon);
//           minLat = Math.min(minLat, lat);
//           maxLat = Math.max(maxLat, lat);
//         });
//       } else if (geom.type === "MultiPolygon") {
//         geom.coordinates.flat(2).forEach(([lon, lat]) => {
//           minLon = Math.min(minLon, lon);
//           maxLon = Math.max(maxLon, lon);
//           minLat = Math.min(minLat, lat);
//           maxLat = Math.max(maxLat, lat);
//         });
//       }
//     };

//     extractBounds(geometry);
    
//     // Calculate center
//     const center: [number, number] = [
//       (minLon + maxLon) / 2,
//       (minLat + maxLat) / 2
//     ];
    
//     // Calculate scale based on bounds size
//     const width = maxLon - minLon;
//     const height = maxLat - minLat;
//     const maxDimension = Math.max(width, height);
    
//     // Auto-adjust scale - larger shapes get smaller scale, smaller shapes get larger scale
//     const scale = maxDimension > 0 ? 8000 / maxDimension : 10000;

//     const geoData = {
//       type: "FeatureCollection" as const,
//       features: [
//         {
//           type: "Feature" as const,
//           properties: { name: "district" },
//           geometry: geometry
//         }
//       ]
//     };

//     console.log("Auto-calculated:", { center, scale, bounds: { minLon, maxLon, minLat, maxLat } });

//     return { geoData, center, scale };
//   }, [geometry]);

//   if (!geoData) {
//     return (
//       <div className={`${className} flex items-center justify-center bg-gray-100`}>
//         <span className="text-gray-400 text-sm">No shape data</span>
//       </div>
//     );
//   }

//   return (
//     <div className={className}>
//       <ComposableMap
//         projection="geoMercator"
//         projectionConfig={{
//           scale: scale,
//           center: center,
//         }}
//         style={{
//           width: "100%",
//           height: "100%",
//         }}
//       >
//         <Geographies geography={geoData}>
//           {({ geographies }) =>
//             geographies.map((geo) => (
//               <Geography
//                 key={geo.rsmKey}
//                 geography={geo}
//                 fill="#f5c29f"
//                 stroke="#c47b55"
//                 strokeWidth={0.5}
//                 style={{
//                   default: { outline: 'none' },
//                   hover: { outline: 'none' },
//                   pressed: { outline: 'none' },
//                 }}
//               />
//             ))
//           }
//         </Geographies>
//       </ComposableMap>
//     </div>
//   );
// };

// export default DistrictShape;