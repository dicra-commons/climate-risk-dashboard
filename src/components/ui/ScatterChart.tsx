import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface ScatterChartComponentProps {
  data: any[];
  xKey: string;
  yKey: string;
  color: string;
  highlightedFid?: number | null;
}

// Mapping short keys to full form
const hazardFullName: Record<string, string> = {
  haz_dr: "Drought Risk",
  haz_eq: "Earthquake Risk",
  haz_fr: "Fire Risk",
  haz_fl: "Riverine Flood Risk",
  haz_cy: "Cyclone Risk",
  haz_ex_pr: "Precipitation Risk",
  haz_ht_stress: "Heat Stress Risk",
  haz_ls: "Landslide Risk",
  haz_ur_fl: "Urban Flood Risk",
};

const ScatterChartComponent: React.FC<ScatterChartComponentProps> = ({
  data,
  xKey,
  yKey,
  color,
  highlightedFid,
}) => {
  return (
    <div className="w-full h-full border rounded-lg overflow-hidden p-4 bg-white dark:bg-gray-800">
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 40 }}>
          <CartesianGrid />
          <XAxis
            type="number"
            dataKey={xKey}
            name="CVI"
            domain={["auto", "auto"]}
            label={{
              value: "Climate Vulnerability Index (CVI)",
              position: "bottom",
              offset: 5,
              style: { fontSize: 14, fontWeight: 600, fill: "#374151" },
            }}
          />
          <YAxis
            type="number"
            dataKey={yKey}
            name={hazardFullName[yKey]}
            domain={[1, 10]}
            ticks={[2.5, 5, 7.5, 10]} // force all ticks
            tickFormatter={(value) => {
              switch (value) {
                case 1:
                  return "Low";
                case 2:
                  return "Medium";
                case 3:
                  return "High";
                case 4:
                  return "Extreme";
                default:
                  return value;
              }
            }}
            label={{
              value: hazardFullName[yKey],
              angle: -90,
              offset: -25,
              position: "insideLeft",
              style: { fontSize: 14, fontWeight: 600, fill: "#374151" },
              dy: 30,
            }}
          />

          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            animationDuration={0}
            content={({ active, payload }) => {
              if (active && payload && payload.length > 0) {
                const itemData = payload[0].payload;
                const yLabel = hazardFullName[yKey] || yKey;
                return (
                  <div className="bg-white dark:bg-gray-800 border p-2 rounded shadow-lg text-sm text-gray-800 dark:text-gray-200">
                    <div>
                      <strong>District:</strong> {itemData.district} ({itemData.state})
                    </div>
                    <div>
                      <strong>{yLabel}:</strong> {itemData[yKey]}
                    </div>
                    <div>
                      <strong>CVI:</strong> {typeof itemData.cvi === "number" ? itemData.cvi.toFixed(4) : itemData.cvi}
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Scatter name={hazardFullName[yKey]} data={data} fill={color}>
            {data.map((entry, index) => {
              const isHighlighted = entry.fid === highlightedFid;
              return (
                <Cell
                  key={`cell-${index}`}
                  fill={isHighlighted ? "#FF1744" : color}
                  r={isHighlighted ? 8 : 4}
                  stroke={isHighlighted ? "#000" : undefined}
                  strokeWidth={isHighlighted ? 2 : undefined}
                  style={{ cursor: "pointer" }}
                />
              );
            })}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ScatterChartComponent;

