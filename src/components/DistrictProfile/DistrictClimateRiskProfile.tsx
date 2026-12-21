import { useState, useEffect, useRef } from "react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { getTrend } from "../../api/ApiService";
import "./DistrictClimateRiskProfile.css";
import dicraLogo from "../../assets/icons/nabard-dicra-undp.png";


const C = {
  ink: "#1a1a17",
  inkSoft: "#3a3a35",
  inkMuted: "#6b6b62",
  paper: "#f4f1ea",
  paperWarm: "#ebe6d9",
  paperDeep: "#e0d9c5",
  rule: "#d4ccb6",
  clay: "#a8492a",
  ochre: "#c8923c",
  moss: "#5c6f3e",
  water: "#2d5673",
  deep: "#3a2817",
  tierVeryLow: "#6b8a4d",
  tierLow: "#a3b56a",
  tierModerate: "#d4a23a",
  tierHigh: "#c5562a",
  tierVeryHigh: "#8b2818",
};

const TIER_COLOR: Record<string, string> = {
  "Very Low": C.tierVeryLow,
  "Low": C.tierLow,
  "Moderate": C.tierModerate,
  "High": C.tierHigh,
  "Very High": C.tierVeryHigh,
  "Unknown": C.inkMuted,
};

const HAZARD_LABELS: Record<string, string> = {
  ht_stress: "Extreme Heat",
  ex_pr: "Extreme precipitation",
  dr: "Drought",
  eq: "Earthquake",
  fr: "Fire",
  fl: "Riverine Flood",
  cy: "Cyclone",
  ls: "Landslide",
  ur_fl: "Urban flooding",
};

const titleCaseState = (s: string) =>
  s.split(" ").map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");

const fmtSigned = (v: number, n = 2, unit = "") => {
  if (v === null || v === undefined || isNaN(v)) return "-";
  const sign = v >= 0 ? "+" : "−";
  return `${sign}${Math.abs(v).toFixed(n)}${unit}`;
};

const fmtPct = (v: number, n = 1) =>
  v === null || v === undefined || isNaN(v) ? "-" : fmtSigned(v, n) + "%";

const pctLabel = (p: number) => {
  if (p === null || p === undefined) return "(unranked)";
  const above = (1 - p) * 100;
  if (above <= 5) return <>top <M>5</M>% nationally</>;
  if (above <= 10) return <>top <M>10</M>% nationally</>;
  if (above <= 25) return "top quartile nationally";
  if (above <= 50) return "upper half nationally";
  if (above <= 75) return "lower half nationally";
  return "bottom quartile nationally";
};

const M = ({ children }: any) => <span style={{ fontFamily: "var(--mono)" }}>{children}</span>;

function ledeSentence(p: any) {
  const state = titleCaseState(p.state);
  const wpDict: Record<string, string> = {
    cooling: "an anomalous cooling signal",
    stable: "a stable temperature regime",
    mild_warming: "a mild warming signal",
    moderate_warming: "a clear warming signal",
    strong_warming: "a strong warming signal",
    unknown: "an indeterminate temperature record",
  };
  const wp = wpDict[p.warming_class || "unknown"];

  const pct = p.delta_rainfall_pct;
  const hasPct = pct !== null && pct !== undefined && Math.abs(pct) >= 0.1;
  const pctVal = hasPct ? Math.abs(pct).toFixed(1) : null;

  let rpPrefix = "broadly stable annual rainfall";
  let rpSuffix = "";
  if (hasPct) {
    if (p.rainfall_class === "strong_drying") { rpPrefix = "a marked decline of "; rpSuffix = "% in annual rainfall"; }
    else if (p.rainfall_class === "drying") { rpPrefix = "a decline of "; rpSuffix = "% in annual rainfall"; }
    else if (p.rainfall_class === "wettening") { rpPrefix = "an increase of "; rpSuffix = "% in annual rainfall"; }
    else if (p.rainfall_class === "strong_wettening") { rpPrefix = "a substantial increase of "; rpSuffix = "% in annual rainfall"; }
    else { rpPrefix = "broadly stable annual rainfall"; }
  }

  const tierDict: Record<string, string> = {
    "Very Low": "low-risk", "Low": "low-risk",
    "Moderate": "moderate-risk",
    "High": "high-risk", "Very High": "very high-risk",
    "Unknown": "",
  };
  const td = tierDict[p.tot_risk_tier || "Unknown"];

  const rpNode = hasPct && pctVal
    ? <>{rpPrefix}<M>{pctVal}</M>{rpSuffix}</>
    : rpPrefix;

  return (
    <>{p.district}, a {td} district in {state}, has recorded {wp} and {rpNode} over the past three decades, when measured against the <M>1991-2010</M> reference period.</>
  );
}


function findingWarming(p: any) {
  if (p.delta_tmax_c == null || p.delta_tmin_c == null) return <>Temperature record incomplete.</>;
  const phrase = (v: number) => {
    if (Math.abs(v) < 0.01) return <>remained essentially unchanged</>;
    return <>{v > 0 ? "risen" : "fallen"} by <M>{Math.abs(v).toFixed(2)}</M> °C</>;
  };
  return <>Peak daytime temperatures have {phrase(p.delta_tmax_c)} and overnight lows have {phrase(p.delta_tmin_c)}, comparing the <M>2016-2025</M> mean to the <M>1991-2010</M> baseline.</>;
}

function findingRainfall(p: any) {
  if (p.delta_rainfall_pct == null) return <>Rainfall record incomplete.</>;
  if (Math.abs(p.delta_rainfall_pct) < 0.1) {
    return <>Annual mean rainfall has remained essentially unchanged, with the <M>1991-2010</M> baseline of <M>{(p.rain_baseline_mm || 0).toFixed(0)}</M> mm broadly matched by the <M>2016-2025</M> mean of <M>{(p.rain_recent_mm || 0).toFixed(0)}</M> mm.</>;
  }
  const dir = p.delta_rainfall_pct > 0 ? "risen" : "fallen";
  return <>Annual mean rainfall has {dir} by <M>{Math.abs(p.delta_rainfall_mm || 0).toFixed(0)}</M> mm (<M>{fmtPct(p.delta_rainfall_pct)}</M>), from a <M>1991-2010</M> baseline of <M>{(p.rain_baseline_mm || 0).toFixed(0)}</M> mm to a <M>2016-2025</M> mean of <M>{(p.rain_recent_mm || 0).toFixed(0)}</M> mm.</>;
}

function findingHazards(p: any) {
  const top = [p.top_hazard_1, p.top_hazard_2, p.top_hazard_3].filter(Boolean);
  const parts: any[] = top.map((code: string) => {
    const v = p[`haz_${code}`];
    const tier = p[`haz_${code}_tier`];
    if (v === null || v === undefined) return null;
    return <>{(HAZARD_LABELS as Record<string, string>)[code]} (<M>{v.toFixed(1)}</M> of <M>10</M>, {tier.toLowerCase()})</>;
  }).filter(Boolean);
  if (!parts.length) return <>Hazard data incomplete.</>;
  const list = parts.length === 1 ? parts[0]
    : parts.reduce((acc: any[], part: any, i: number) => {
      if (i === 0) return [part];
      if (i === parts.length - 1) return [...acc, ", and ", part];
      return [...acc, ", ", part];
    }, []);
  return <>The dominant climate hazards by intensity score are {list}.</>;
}

function findingComposite(p: any) {
  if (p.tot_risk_avg == null) return <>Composite risk score not available.</>;
  return <>The composite climate risk score is <M>{p.tot_risk_avg.toFixed(2)}</M> of <M>10</M>, classifying this district in the {p.tot_risk_tier} tier ({pctLabel(p.tot_risk_avg_pctile_india)}).</>;
}


function HazardBars({ p, w = 660 }: any) {
  const rows = Object.entries(HAZARD_LABELS).map(([code, label]) => ({
    code, label,
    v: p[`haz_${code}`] ?? 0,
    tier: p[`haz_${code}_tier`] || "Unknown",
  })).sort((a: any, b: any) => b.v - a.v);

  const padL = 210, padR = 140;
  const barFull = w - padL - padR;
  const rowH = 28;
  const h = rowH * rows.length + 6;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: "block" }}>
      {rows.map(({ label, v, tier }: { label: string; v: number; tier: string }, i: number) => {
        const y = i * rowH + 14;
        const color = TIER_COLOR[tier];
        const fillW = (v / 10) * barFull;
        return (
          <g key={label}>
            <rect x={padL} y={y - 4} width={barFull} height={6}
              fill={C.paperDeep} rx={1} />
            <rect x={padL} y={y - 4} width={fillW} height={6} fill={color} rx={1} />
            <text x={padL - 18} y={y + 2} textAnchor="end"
              fontFamily="'Inter', 'Inter Tight', system-ui, sans-serif" fontWeight={600} fontSize={11} fill={C.ink}>
              {label}
            </text>
            <text x={padL + barFull + 8} y={y + 1}
              fontFamily="JetBrains Mono, monospace" fontWeight={500} fontSize={10}
              letterSpacing={1} fill={color}>
              {tier.toUpperCase()}
            </text>
            <text x={w - 8} y={y + 1} textAnchor="end"
              fontFamily="JetBrains Mono, monospace" fontSize={10} fill={C.inkMuted}>
              {v.toFixed(1)} / 10
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function MiniMap({ geometry, w = 300, h = 280 }: any) {
  if (!geometry) return <svg width={w} height={h} />;
  const rings = geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.type === "MultiPolygon" ? geometry.coordinates : [];

  const allX: number[] = [], allY: number[] = [];
  rings.forEach((poly: any) => poly.forEach((ring: any) => ring.forEach(([x, y]: any) => {
    allX.push(x); allY.push(y);
  })));
  if (!allX.length) return <svg width={w} height={h} />;

  const minX = Math.min(...allX), maxX = Math.max(...allX);
  const minY = Math.min(...allY), maxY = Math.max(...allY);
  const rngX = (maxX - minX) || 1e-9;
  const rngY = (maxY - minY) || 1e-9;
  const pad = 10;
  const aspect = rngX / rngY;
  const targetA = (w - 2 * pad) / (h - 2 * pad);
  let scale, ox, oy;
  if (aspect > targetA) {
    scale = (w - 2 * pad) / rngX;
    ox = pad; oy = (h - rngY * scale) / 2;
  } else {
    scale = (h - 2 * pad) / rngY;
    ox = (w - rngX * scale) / 2; oy = pad;
  }
  const proj = (x: number, y: number) => [ox + (x - minX) * scale, oy + (maxY - y) * scale];

  const paths = rings.map((poly: any) =>
    poly.map((ring: any) =>
      ring.map(([x, y]: any, i: any) => {
        const [px, py] = proj(x, y);
        return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
      }).join(" ") + " Z"
    ).join(" ")
  );

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: "block" }}>
      {paths.map((d: any, i: any) => (
        <path key={i} d={d} fill={C.paperDeep} stroke={C.clay} strokeWidth={1} strokeLinejoin="round" />
      ))}
    </svg>
  );
}

//  PAGE COMPONENTS
function PageHeader({ state, district }: any) {
  return (
    <div className="page-header">
      <img src={dicraLogo} alt="DICRA Logo" style={{ height: "20px", objectFit: "contain" }} />
      <span>DCRP · {state} · {district}</span>
    </div>
  );
}
function PageFooter({ n, total = 7 }: any) {
  return (
    <div className="page-footer">
      <span style={{ fontFamily: "var(--sans)" }}>climate.dicra.org . DCRP v<M>01</M></span>
      <span>
        <span style={{ fontFamily: "var(--mono)" }}>{n}</span>
        {" / "}
        <span style={{ fontFamily: "var(--mono)" }}>{total}</span>
      </span>
    </div>
  );
}

function Cover({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  return (
    <section className="page cover">
      <div className="cover-content">
        <div className="cover-header">
          <div className="cover-logo">
            <img src={dicraLogo} alt="DICRA" className="logo-dicra-cover" style={{ height: "66px", objectFit: "contain" }} />
          </div>
          <div className="cover-partners">
            {/* <div className="partner-block">
              <span className="partner-label">An initiative of</span>
              <div className="partner-logos">
                <img src={Nabard2} alt="NABARD" className="logo-partner-cover" />
                <img src={Undp} alt="UNDP" className="logo-partner-cover" />
              </div>
            </div> */}
          </div>
        </div>

        <div className="cover-title">
          <span className="cover-eyebrow" style={{ fontFamily: "var(--sans)" }}>District Climate Risk Profile</span>
          <h1 className="cover-h1">{p.district}</h1>
          <h2 className="cover-h2">{stateDisplay}</h2>
          <p className="cover-sub">A diagnostic assessment of climate vulnerability based on historical weather observation and hazard risk.

          </p>
        </div>

        <div className="cover-meta">
          {/* <div className="cover-meta-item">
            <div className="label">State</div>
            <div className="value">{stateDisplay}</div>
          </div> */}
          <div className="cover-meta-item">
            <div className="label">Edition</div>
            <div className="value">DCRP v<span style={{ fontFamily: "var(--mono)" }}>01</span> | May <M>2026</M></div>
          </div>
          {/* <div className="cover-meta-item">
            <div className="label">Pages</div>
            <div className="value"><M>7</M></div>
          </div> */}
          {/* <div className="cover-meta-item">
            <div className="label">Classification</div>
            <div className="value">Public</div>
          </div> */}
        </div>
      </div>
    </section>
  );
}

function TableOfContents({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  const entries = [
    ["01", "Executive Summary", "03"],
    ["02", "District Profile", "04"],
    ["03", "Historical Climate Trends", "05"],
    ["04", "Hazard Assessment", "06"],
    ["05", "Methodology & Data Sources", "07"],
  ];
  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="eyebrow" style={{ color: C.clay, marginTop: "14mm" }}>IN THIS VOLUME</div>
      <h1 className="toc-h1">Contents</h1>
      <p className="lede" style={{ maxWidth: "100%" }}>
        This report provides a comprehensive overview of the district's demographic, environmental, and developmental profile. It presents key insights, historical trends, hazard assessments, and the methodology used to compile and analyze the data, offering a structured reference for planning and decision-making.
      </p>
      {entries.map(([n, t, pg]) => (
        <div className="toc-row" key={n}>
          <div className="toc-n" style={{ fontFamily: "var(--mono)" }}> {n}</div>
          <div className="toc-t">{t}</div>
          <div className="toc-p" style={{ fontFamily: "var(--mono)" }}>{pg}</div>
        </div>
      ))}
      <PageFooter n={2} />
    </section>
  );
}

function ExecutiveSummary({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  const topCode = p.top_hazard_1;
  const topTier = topCode ? (p[`haz_${topCode}_tier`] || "Unknown") : "Unknown";
  const warmingTag = (() => {
    const cls = p.warming_class;
    if (cls === "strong_warming") return ["CRITICAL", C.tierVeryHigh];
    if (cls === "moderate_warming" || cls === "cooling") return ["NOTABLE", C.tierHigh];
    if (cls === "mild_warming") return ["MODERATE", C.tierModerate];
    return ["STABLE", C.tierLow];
  })();
  const rainTag = (() => {
    const cls = p.rainfall_class;
    if (cls === "strong_drying" || cls === "strong_wettening") return ["CRITICAL", C.tierVeryHigh];
    if (cls === "drying" || cls === "wettening") return ["NOTABLE", C.tierHigh];
    return ["STABLE", C.tierLow];
  })();

  const Tag = ({ label, color }: any) => (
    <div className="finding-tag" data-tier={String(label).toLowerCase()} style={{ color, fontWeight: 700 }}>{label}</div>
  );

  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="section-header">
        <div className="section-num" style={{ fontFamily: "var(--mono)" }}>01</div>
        <div>
          <div className="section-eyebrow">SYNOPSIS</div>
          <div className="section-title">Executive Summary</div>
        </div>
      </div>

      <div className="es-grid">
        <div>
          <p className="lede" style={{ marginTop: 0 }}>The DiCRA climate Risk Profile is a diagnostic assessment of climate vulnerability based on three decades of IMD observation and a nine-hazard composite risk index</p>

          <p className="lede" style={{ marginTop: 0 }}>{ledeSentence(p)}</p>
          <div className="cite">
            <div className="small" style={{ color: C.clay }}>COMPOSITE RISK</div>
            <div className="cite-body">{findingComposite(p)}</div>
          </div>
        </div>
        <div className="stat-sidebar">
          <h3>AT A GLANCE</h3>
          <div className="stat-row">
            <div className="stat-num" style={{ fontFamily: "var(--mono)" }}>{fmtSigned(p.delta_tmax_c, 2)}<small style={{ fontFamily: "var(--sans)" }}> °C</small></div>
            <div className="stat-desc">Change in peak daytime temperature, <M>2016-2025</M> mean vs <M>1991-2010</M> baseline</div>
          </div>
          <div className="stat-row">
            <div className="stat-num" style={{ fontFamily: "var(--mono)" }}>{fmtSigned(p.delta_tmin_c, 2)}<small style={{ fontFamily: "var(--sans)" }}> °C</small></div>
            <div className="stat-desc">Change in overnight low temperature, same period</div>
          </div>
          <div className="stat-row">
            <div className="stat-num" style={{ fontFamily: "var(--mono)" }}>{fmtPct(p.delta_rainfall_pct, 1)}</div>
            <div className="stat-desc">Change in annual rainfall (<M>{fmtSigned(p.delta_rainfall_mm, 0, " mm")}</M>)</div>
          </div>
          <div className="stat-row">
            <div className="stat-num" style={{ fontFamily: "var(--mono)" }}>{(p.tot_risk_avg ?? 0).toFixed(2)}<small style={{ fontFamily: "var(--sans)" }}> / 10</small></div>
            <div className="stat-desc">
              Composite climate risk score · {p.tot_risk_tier || "Unknown"} tier · {pctLabel(p.tot_risk_avg_pctile_india)}
            </div>
          </div>
        </div>
      </div>

      <div className="eyebrow" style={{ marginTop: "10mm" }}>PRINCIPAL FINDINGS</div>
      <table className="findings-table">
        <tbody>
          <tr className="finding">
            <td className="finding-num" style={{ fontFamily: "var(--mono)" }}>F.01</td>
            <td className="finding-body">{findingWarming(p)}</td>
            <td className="finding-tag-cell">
              <Tag label={warmingTag[0]} color={warmingTag[1]} />
            </td>
          </tr>
          <tr className="finding">
            <td className="finding-num" style={{ fontFamily: "var(--mono)" }}>F.02</td>
            <td className="finding-body">{findingRainfall(p)}</td>
            <td className="finding-tag-cell">
              <Tag label={rainTag[0]} color={rainTag[1]} />
            </td>
          </tr>
          <tr className="finding">
            <td className="finding-num" style={{ fontFamily: "var(--mono)" }}>F.03</td>
            <td className="finding-body">{findingHazards(p)}</td>
            <td className="finding-tag-cell">
              <Tag label={topTier.toUpperCase()} color={TIER_COLOR[topTier]} />
            </td>
          </tr>
          <tr className="finding">
            <td className="finding-num" style={{ fontFamily: "var(--mono)" }}>F.04</td>
            <td className="finding-body">{findingComposite(p)}</td>
            <td className="finding-tag-cell">
              <Tag label={(p.tot_risk_tier || "Unknown").toUpperCase()} color={TIER_COLOR[p.tot_risk_tier || "Unknown"]} />
            </td>
          </tr>
        </tbody>
      </table>

      <PageFooter n={3} />
    </section>
  );
}

function DistrictProfile({ p, geometry }: any) {
  const stateDisplay = titleCaseState(p.state);
  let clon = "-", clat = "-";
  if (p.centroid) {
    let clonVal = NaN, clatVal = NaN;
    if (typeof p.centroid === "string") {
      const parts = p.centroid.split(",").map((s: string) => parseFloat(s.trim()));
      if (parts.length === 2) {
        clonVal = parts[0];
        clatVal = parts[1];
      }
    } else if (typeof p.centroid === "object") {
      clonVal = typeof p.centroid.lon === "number" ? p.centroid.lon : parseFloat(p.centroid.lon || "0");
      clatVal = typeof p.centroid.lat === "number" ? p.centroid.lat : parseFloat(p.centroid.lat || "0");
    }
    if (!isNaN(clonVal)) clon = clonVal.toFixed(2);
    if (!isNaN(clatVal)) clat = clatVal.toFixed(2);
  }
  const area = (p.area_km2 || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="section-header">
        <div className="section-num" style={{ fontFamily: "var(--mono)" }}>02</div>
        <div>
          <div className="section-eyebrow">GEOGRAPHY</div>
          <div className="section-title">District Profile</div>
        </div>
      </div>

      <div className="cards">
        <div className="card"><div className="card-label">AREA</div><div className="card-v" style={{ fontFamily: "var(--mono)" }}>{area} <small style={{ fontFamily: "var(--sans)" }}>km²</small></div><div className="card-d"></div></div>
        <div className="card"><div className="card-label">CENTROID</div><div className="card-v" style={{ fontSize: "14pt", fontFamily: "var(--mono)" }}>{clat}°N<br />{clon}°E</div><div className="card-d"></div></div>
        <div className="card"><div className="card-label">HOTTEST YEAR</div><div className="card-v" style={{ fontFamily: "var(--mono)" }}>{p.hottest_year || "-"}</div><div className="card-d" style={{ fontFamily: "var(--mono)" }}>{p.hottest_tmax_c} <span style={{ fontFamily: "var(--sans)" }}>°C peak Tmax</span></div></div>
        <div className="card"><div className="card-label">WETTEST YEAR</div><div className="card-v" style={{ fontFamily: "var(--mono)" }}>{p.wettest_year || "-"}</div><div className="card-d" style={{ fontFamily: "var(--mono)" }}>{(p.wettest_rainfall_mm || 0).toFixed(0)} <span style={{ fontFamily: "var(--sans)" }}>mm</span></div></div>
      </div>

      <div className="profile-grid">
        <div>
          <div className="eyebrow">GEOGRAPHIC SETTING</div>
          <p className="prose">
            {p.district} sits in {stateDisplay}, covering <M>{area}</M> km² centered at  <M>{clat}</M>°N  <M>{clon}</M>°E (WGS-84). The record analysed here spans <M>35</M> years (<M>1991-2025</M>) of IMD-gridded daily observations aggregated to annual statistics: mean rainfall, annual maximum of daily Tmax, and annual minimum of daily Tmin.
          </p>
          <p className="prose">
            The hottest year on record was <strong><M>{p.hottest_year}</M></strong> at <M>{p.hottest_tmax_c}</M> °C peak Tmax. The wettest was <strong><M>{p.wettest_year}</M></strong> with <M>{(p.wettest_rainfall_mm || 0).toFixed(0)}</M> mm; the driest was <strong><M>{p.driest_year}</M></strong> at <M>{(p.driest_rainfall_mm || 0).toFixed(0)}</M> mm.
          </p>
        </div>
        <div className="map-block">
          <div className="eyebrow" style={{ fontSize: "8pt" }}>DISTRICT OUTLINE</div>
          <div style={{ margin: "4mm 0" }}>
            <MiniMap geometry={geometry} w={300} h={260} />
          </div>
          {/* <div className="small">Geometry: dicra-commons district vintage</div> */}
        </div>
      </div>

      <PageFooter n={4} />
    </section>
  );
}

function ClimateTrends({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  const cell = (v: number | null | undefined, d: number) => v === null || v === undefined ? "-" : v.toFixed(d);
  const decadal = (arr: any, ys: any) => {
    if (!arr || !p.years) return null;
    const vals = p.years.map((y: number, i: number) => ({ y, v: arr[i] }))
      .filter((d: any) => ys.has(d.y) && d.v !== null && d.v !== undefined)
      .map((d: any) => d.v);
    return vals.length ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null;
  };
  const d1 = new Set([1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000]);
  const d2 = new Set([2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010]);
  const d3 = new Set([2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);

  // Build recharts-compatible arrays from p.years / p.tmax_ts / p.tmin_ts / p.rain_ts
  const tempData: any[] = p.tempData || (p.years && p.tmax_ts
    ? p.years.map((y: number, i: number) => ({ year: y, max: p.tmax_ts[i], min: p.tmin_ts?.[i] }))
    : []);
  const rainData: any[] = p.rainData || (p.years && p.rain_ts
    ? p.years.map((y: number, i: number) => ({ year: y, value: p.rain_ts[i] }))
    : []);

  // Axis helpers (same as RightPanel)
  const getXTicks = (min: number, max: number) => {
    const ticks = [min];
    const startDecade = Math.ceil(min / 10) * 10;
    for (let y = startDecade; y < max; y += 10) { if (y > min) ticks.push(y); }
    if (!ticks.includes(max)) ticks.push(max);
    return ticks;
  };

  const rainYears = rainData.map((d: any) => d.year);
  const minRainYear = rainYears.length > 0 ? Math.min(...rainYears) : 1991;
  const maxRainYear = rainYears.length > 0 ? Math.max(...rainYears) : 2025;
  const rainXTicks = getXTicks(minRainYear, maxRainYear);
  const maxRainVal = rainData.length > 0 ? Math.max(...rainData.map((d: any) => d.value)) : 4000;
  const rainMaxCeil = Math.ceil(maxRainVal / 1000) * 1000;
  const rainDomainMax = rainMaxCeil > maxRainVal ? rainMaxCeil : rainMaxCeil + 1000;
  const rainTicksStep = rainDomainMax / 4;
  const rainYTicks = Array.from({ length: 5 }, (_: any, i: number) => Math.round(rainTicksStep * i));

  const tempYears = tempData.map((d: any) => d.year);
  const minTempYear = tempYears.length > 0 ? Math.min(...tempYears) : 1991;
  const maxTempYear = tempYears.length > 0 ? Math.max(...tempYears) : 2025;
  const tempXTicks = getXTicks(minTempYear, maxTempYear);
  const minTempVals = tempData.map((d: any) => d.min).filter((v: any) => v !== null);
  const maxTempVals = tempData.map((d: any) => d.max).filter((v: any) => v !== null);
  const absoluteMinTemp = minTempVals.length > 0 ? Math.min(...minTempVals) : 15;
  const absoluteMaxTemp = maxTempVals.length > 0 ? Math.max(...maxTempVals) : 38;
  const tempDomainMin = Math.floor(absoluteMinTemp / 5) * 5;
  const tempDomainMax = Math.ceil(absoluteMaxTemp / 5) * 5;
  const tempYTicks: number[] = [];
  for (let t = tempDomainMin; t <= tempDomainMax; t += 5) { tempYTicks.push(t); }

  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="section-header">
        <div className="section-num" style={{ fontFamily: "var(--mono)" }}>03</div>
        <div>
          <div className="section-eyebrow"><M>35</M> YEARS OF OBSERVED CHANGE · <M>1991-2025</M></div>
          <div className="section-title">Historical Climate Trends</div>
        </div>
      </div>
      <p className="lede" style={{ marginTop: "6mm" }}>
        IMD-gridded observations resolved to district scale, presented as annual aggregates with linear trend fits.
      </p>

      {/* Temperature Chart (Recharts) */}
      <div className="chart-block">
        <h4 style={{ fontFamily: "var(--sans)" }}>Annual Temperature Range</h4>
        <div className="chart-subtitle" style={{ fontFamily: "var(--sans)" }}>°C · ANNUAL TMAX &amp; ANNUAL TMIN · LINEAR TREND</div>
        <div style={{ width: "100%", height: 200, marginTop: "3mm", position: "relative" }}>
          {p.isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-gray-800/70 z-20">
              <svg className="animate-spin h-6 w-6 text-[#a8492a]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#c47b55" strokeWidth="4"></circle>
                <path className="opacity-75" fill="#c47b55" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}
          {tempData.length === 0 && !p.isLoading ? (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-muted)", fontSize: "9pt", background: "rgba(255,255,255,0.4)" }}>Timeseries data not available</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={tempData} margin={{ top: 10, right: 10, bottom: 0, left: -25 }}>
                <CartesianGrid stroke="#d4ccb6" strokeWidth={0.4} vertical={false} />
                <XAxis dataKey="year" type="number" domain={[minTempYear, maxTempYear]} ticks={tempXTicks} tickLine={false} axisLine={false} tick={{ fill: "#6b6b62", fontSize: 8, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }} />
                <YAxis dataKey="max" type="number" domain={[tempDomainMin, tempDomainMax]} ticks={tempYTicks} tickFormatter={(v) => v.toFixed(0)} tickLine={false} axisLine={false} tick={{ fill: "#6b6b62", fontSize: 8, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length > 0) {
                      const data = payload[0].payload;
                      return (
                        <div style={{ background: "white", border: "1px solid #d4ccb6", padding: "6px 10px", borderRadius: 4, fontSize: 11 }}>
                          <div style={{ fontWeight: 600, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }}>{data.year}</div>
                          <div style={{ color: "#2d5673" }}>Min: <strong style={{ fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }}>{(data.min ?? 0).toFixed(1)}</strong>°C</div>
                          <div style={{ color: "#a8492a" }}>Max: <strong style={{ fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }}>{(data.max ?? 0).toFixed(1)}</strong>°C</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line name="Max Temp" dataKey="max" stroke="#a8492a" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} type="monotone" />
                <Line name="Min Temp" dataKey="min" stroke="#2d5673" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} type="monotone" />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 6, fontSize: 10 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#a8492a", display: "inline-block" }} /> Max Temp</span>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#2d5673", display: "inline-block" }} /> Min Temp</span>
        </div>
      </div>

      {/* Rainfall Chart (Recharts) */}
      <div className="chart-block">
        <h4>Annual Rainfall</h4>
        <div className="chart-subtitle">MM · TOTAL YEARLY PRECIPITATION</div>
        <div style={{ width: "100%", height: 200, marginTop: "3mm", position: "relative" }}>
          {p.isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-gray-800/70 z-20">
              <svg className="animate-spin h-6 w-6 text-[#2d5673]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#c47b55" strokeWidth="4"></circle>
                <path className="opacity-75" fill="#c47b55" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}
          {rainData.length === 0 && !p.isLoading ? (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-muted)", fontSize: "9pt", background: "rgba(255,255,255,0.4)" }}>Timeseries data not available</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rainData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }} barGap={0}>
                <CartesianGrid stroke="#d4ccb6" strokeWidth={0.4} vertical={false} />
                <XAxis dataKey="year" type="number" domain={[minRainYear, maxRainYear]} ticks={rainXTicks} tickLine={false} axisLine={false} tick={{ fill: "#6b6b62", fontSize: 8, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }} />
                <YAxis dataKey="value" type="number" domain={[0, rainDomainMax]} ticks={rainYTicks} tickLine={false} axisLine={false} tick={{ fill: "#6b6b62", fontSize: 8, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length > 0) {
                      const data = payload[0].payload;
                      return (
                        <div style={{ background: "white", border: "1px solid #d4ccb6", padding: "6px 10px", borderRadius: 4, fontSize: 11 }}>
                          <div style={{ fontWeight: 600, fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }}>{data.year}</div>
                          <div style={{ color: "#2d5673" }}>Rainfall: <strong style={{ fontFamily: '"Space Mono", "JetBrains Mono", "Menlo", monospace' }}>{data.value}</strong> mm</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="value" fill="#2d5673" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 6, fontSize: 10 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#2d5673", display: "inline-block" }} /> Annual Rainfall</span>
        </div>
      </div>

      <div className="eyebrow" style={{ marginTop: "7mm" }}>DECADAL COMPARISON</div>
      <table className="data-table">
        <thead><tr>
          <th>INDICATOR</th><th><M>1991-2000</M></th><th><M>2001-2010</M></th><th><M>2011-2025</M></th><th>Δ</th>
        </tr></thead>
        <tbody>
          <tr>
            <td>Tmax (annual max, °C)</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmax_ts, d1), 2)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmax_ts, d2), 2)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmax_ts, d3), 2)}</td>
            <td style={{ color: C.clay, fontFamily: "var(--mono)" }}>{fmtSigned(p.delta_tmax_c, 2, " °C")}</td>
          </tr>
          <tr>
            <td>Tmin (annual min, °C)</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmin_ts, d1), 2)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmin_ts, d2), 2)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.tmin_ts, d3), 2)}</td>
            <td style={{ color: C.clay, fontFamily: "var(--mono)" }}>{fmtSigned(p.delta_tmin_c, 2, " °C")}</td>
          </tr>
          <tr>
            <td>Annual rainfall (mm)</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.rain_ts, d1), 0)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.rain_ts, d2), 0)}</td>
            <td style={{ fontFamily: "var(--mono)" }}>{cell(decadal(p.rain_ts, d3), 0)}</td>
            <td style={{ color: C.clay, fontFamily: "var(--mono)" }}>{fmtPct(p.delta_rainfall_pct, 1)}</td>
          </tr>
        </tbody>
      </table>
      <PageFooter n={5} />
    </section>
  );
}

function HazardAssessment({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  const tier = p.tot_risk_tier || "Unknown";
  const color = TIER_COLOR[tier];
  const tierItems = [
    ["0.0-2.0", "Very Low", C.tierVeryLow],
    ["2.0-4.0", "Low", C.tierLow],
    ["4.0-6.0", "Moderate", C.tierModerate],
    ["6.0-8.0", "High", C.tierHigh],
    ["8.0-10.0", "Very High", C.tierVeryHigh],
  ];
  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="section-header">
        <div className="section-num" style={{ fontFamily: "var(--mono)" }}>04</div>
        <div>
          <div className="section-eyebrow">HAZARD RISK INDEX</div>
          <div className="section-title">Hazard Assessment</div>
        </div>
      </div>
      <p className="lede" style={{ marginTop: "6mm" }}>
        Hazard intensity scores on a 0-10 scale, drawn from the DiCRA national hazard index. Five-tier classification follows IPCC AR6 vocabulary.
      </p>

      <div style={{ marginTop: "6mm" }}>
        <HazardBars p={p} />
      </div>

      <div className="hazard-summary">
        <div className="cite">
          <div className="small" style={{ color: C.clay }}>COMPOSITE CLIMATE RISK</div>
          <div className="composite-score" style={{ fontFamily: "var(--mono)" }}>
            {(p.tot_risk_avg ?? 0).toFixed(2)}<span className="composite-unit" style={{ fontFamily: "var(--sans)" }}> / 10</span>
          </div>
          <div style={{ marginTop: "3mm" }}>
            <span className="tier-badge" style={{ background: color }}>{tier.toUpperCase()} TIER</span>
          </div>
          <div className="small" style={{ marginTop: "3mm", color: "var(--ink-muted)" }}>
            {pctLabel(p.tot_risk_avg_pctile_india)}
          </div>
        </div>
        <div className="stat-sidebar" style={{ borderLeftColor: C.ochre }}>
          <h3>TIER SCALE</h3>
          <div className="tier-legend">
            {tierItems.map(([range, label, col]) => (
              <div key={label}>
                <span className="swatch" style={{ background: col }} />
                <M>{range}</M> &nbsp; {label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <PageFooter n={6} />
    </section>
  );
}

function Methodology({ p }: any) {
  const stateDisplay = titleCaseState(p.state);
  return (
    <section className="page">
      <PageHeader state={stateDisplay} district={p.district} />
      <div className="section-header">
        <div className="section-num" style={{ fontFamily: "var(--mono)" }}>05</div>
        <div>
          <div className="section-eyebrow">DATA · METHODOLOGY</div>
          <div className="section-title">Methodology & Sources</div>
        </div>
      </div>

      <div className="profile-grid" style={{ marginTop: "6mm" }}>
        <div>
          <div className="eyebrow">DATA SOURCES</div>
          <p className="prose">All numeric claims in this document are derived from two source datasets, joined at the (state, district) level across <M>785</M> Indian districts.</p>
          <div style={{ marginTop: "4mm" }}>
            <div className="small" style={{ color: C.clay }}>CLIMATE OBSERVATIONS</div>
            <p className="prose" style={{ fontSize: "9.5pt" }}>India Meteorological Department gridded products (rainfall <M>0.25°</M> × <M>0.25°</M>, temperature <M>1°</M> × <M>1°</M>), <M>1991-2025</M>, aggregated to district polygons. Annual statistics: mean rainfall, annual maximum of daily Tmax, annual minimum of daily Tmin.</p>
          </div>
          <div style={{ marginTop: "4mm" }}>
            <div className="small" style={{ color: C.clay }}>HAZARD INDEX</div>
            <p className="prose" style={{ fontSize: "9.5pt" }}>DiCRA nine-hazard district risk index (<M>0-10</M> scale per hazard: heat stress, extreme precipitation, drought, earthquake, forest fire, flood, cyclone, landslide, urban flooding), with pre-computed composite score.</p>
          </div>
          <div style={{ marginTop: "4mm" }}>
            <div className="small" style={{ color: C.clay }}>GEOMETRY</div>
            <p className="prose" style={{ fontSize: "9.5pt" }}>District polygons from the dicra-commons district vintage, in WGS-84.</p>
          </div>
        </div>
        <div>
          <div className="eyebrow">COMPUTATION</div>
          <p className="prose"><strong>Baseline period:</strong> <M>1991-2010</M> (<M>20</M> years).<br /><strong>Recent period:</strong> <M>2016-2025</M> (<M>10</M> years).</p>
          <p className="prose"><strong>Delta:</strong> recent-period mean minus baseline-period mean.</p>
          <p className="prose"><strong>Trend slope:</strong> ordinary least squares fit over the full <M>35</M>-year record, reported per decade.</p>
          <p className="prose"><strong>Tier classification:</strong> hazard scores binned at <M>2.0</M> / <M>4.0</M> / <M>6.0</M> / <M>8.0</M> into five tiers (Very Low → Very High), following IPCC AR6 vocabulary.</p>
          <p className="prose"><strong>National percentile:</strong> rank of this district's composite score within the distribution of all <M>785</M> districts.</p>
          <div className="cite" style={{ marginTop: "6mm" }}>
            <div className="small" style={{ color: C.clay }}>SUGGESTED CITATION</div>
            <p style={{ fontFamily: "var(--sans)", fontSize: "10pt", lineHeight: 1.5, marginTop: "2mm" }}>
              DiCRA (<M>2026</M>). District Climate Risk Profile: {p.district}, {stateDisplay}. Climate Portal, NABARD-UNDP-mistEO.
            </p>
          </div>
        </div>

      </div>
      <div className="closing-logos" style={{ marginTop: "20mm" }}>
        <img src={dicraLogo} alt="DICRA" className="closing-logo-main" style={{ height: "60px", objectFit: "contain" }} />
        <div style={{ width: "100%" }}>
          {/* <div className="closing-partner-label">An initiative of</div> */}
          {/* <div className="closing-partners" style={{ borderTop: "none", paddingTop: "0" }}>
            <img src={Nabard} alt="NABARD" className="closing-partner-logo" />
            <img src={Undp} alt="UNDP" className="closing-partner-logo" />
          </div> */}
        </div>

        <div style={{ textAlign: "center", fontFamily: '"Inter", "Inter Tight", system-ui, sans-serif', fontSize: "8pt", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--ink-muted)", marginTop: "12px" }}>
          End of Document<br />
        </div>
      </div>
      <PageFooter n={7} />
    </section>
  );
}


//  MAIN
export default function DistrictClimateRiskProfile({ district, onSelectDistrictClick }: any) {
  if (!district) return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 dark:bg-[#202228] text-gray-500 gap-4">
      {/* <span>Please select a district to view the profile.</span>
      {onSelectDistrictClick && (
        <button
          onClick={onSelectDistrictClick}
          style={{
            fontFamily: '"Inter", "Inter Tight", system-ui, sans-serif',
            fontSize: "9pt",
            background: "var(--deep)",
            color: "var(--paper)",
            border: "1px solid var(--ochre)",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          SELECT DISTRICT
        </button>
      )} */}
    </div>
  );

  const [trendData, setTrendData] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTrendData({});
    if (!district || !district.fid) return;
    const fetchTrendData = async () => {
      setIsLoading(true);
      try {
        const response = await getTrend(district.fid);
        const resData = response?.data?.data;
        if (resData) {
          const years = resData.temperature?.map((d: any) => d.year) || [];
          const tmax_ts = resData.temperature?.map((d: any) => d.max) || [];
          const tmin_ts = resData.temperature?.map((d: any) => d.min) || [];
          const rain_ts = resData.rainfall?.map((d: any) => d.value) || [];
          const tempData = resData.temperature || [];
          const rainData = resData.rainfall || [];
          setTrendData({ years, tmax_ts, tmin_ts, rain_ts, tempData, rainData });
        }
      } catch (err) {
        console.error("Error fetching trend data in DistrictClimateRiskProfile:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTrendData();
  }, [district?.fid]);

  const handleExportPdf = async () => {
    if (!profileRef.current || isExporting) return;
    setIsExporting(true);
    const cleanups: (() => void)[] = [];

    try {
      const [html2canvasModule, jsPDFModule] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const html2canvas = html2canvasModule.default;
      const { jsPDF } = jsPDFModule;

      const nativeGetComputedStyle = window.getComputedStyle;
      const oklchFallbacks: Record<string, string> = {
        color: "#1a1a17",
        "background-color": "transparent",
        "border-color": "#d4ccb6",
        fill: "none",
        stroke: "none",
      };
      (window as any).getComputedStyle = function (el: Element, pseudo?: string | null) {
        const s = nativeGetComputedStyle(el, pseudo);
        return new Proxy(s, {
          get(target, prop) {
            if (prop === "getPropertyValue") {
              return function (property: string) {
                const val = target.getPropertyValue(property);
                if (typeof val === "string" && val.includes("oklch")) {
                  return oklchFallbacks[property] ?? "transparent";
                }
                return val;
              };
            }
            const v = (target as any)[prop];
            if (typeof v === "function") return v.bind(target);
            if (typeof v === "string" && v.includes("oklch")) {
              return oklchFallbacks[String(prop)] ?? "transparent";
            }
            return v;
          },
        });
      };
      cleanups.push(() => { window.getComputedStyle = nativeGetComputedStyle; });

      const pages = profileRef.current.querySelectorAll<HTMLElement>("section.page");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const A4_W = 210;
      const A4_H = 297;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];

        const canvas = await html2canvas(page, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#f4f1ea", // Match C.paper
          logging: false,
          imageTimeout: 15000,
          onclone: (doc) => {
            doc.querySelectorAll<HTMLElement>(".no-print")
              .forEach((el) => { el.style.display = "none"; });

            doc.querySelectorAll<HTMLElement>(".drop-cap")
              .forEach((el) => { el.style.marginTop = "-8px"; });

            doc.querySelectorAll<HTMLElement>(".tier-badge")
              .forEach((el) => {
                el.style.color = "#ffffff";
                el.style.display = "inline-block";
                el.style.paddingTop = "0px";
                el.style.paddingBottom = "10px";
                el.style.paddingLeft = "9px";
                el.style.paddingRight = "9px";
                el.style.lineHeight = "1";
                el.style.fontFamily = "var(--sans)";
                el.style.transform = "translateY(-5px)";
              });
          },
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.92);
        const naturalH = A4_W * (canvas.height / canvas.width);

        if (i > 0) pdf.addPage();

        const overlapX = 0.5;
        if (naturalH <= A4_H) {
          pdf.addImage(imgData, "JPEG", -overlapX, (A4_H - naturalH) / 2, A4_W + (2 * overlapX), naturalH);
        } else {
          const scale = A4_H / naturalH;
          const scaledW = A4_W * scale;
          const xOff = (A4_W - scaledW) / 2;
          pdf.addImage(imgData, "JPEG", xOff - overlapX, 0, scaledW + (2 * overlapX), A4_H);
        }
      }

      const fileName = `DCRP_${(district.district || "District").replace(/\s+/g, "_")}_2026.pdf`;
      pdf.save(fileName);

    } catch (err) {
      console.error("[PDF] Export failed:", err);
      alert("PDF export failed. Please try again.");
    } finally {
      cleanups.forEach((fn) => fn());
      setIsExporting(false);
    }
  };

  const p = { ...district, ...trendData, isLoading };
  const geometry = district.geometry || { type: "Polygon", coordinates: [] };

  return (
    <div style={{ height: "100%", overflowY: "auto", background: "#b5ab93", fontFamily: '"Inter", "Inter Tight", system-ui, sans-serif' }}>
      <div className="toolbar no-print">
        <div className="toolbar-title">DICRA CLIMATE RISK PROFILE</div>
        <div className="toolbar-spacer" />
        {/* {onSelectDistrictClick && (
          <button onClick={onSelectDistrictClick}>
            SELECT DISTRICT
          </button>
        )} */}
        <label className="toolbar-meta">DISTRICT</label>
        <div
          role="button"
          tabIndex={0}
          aria-label="Change district"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectDistrictClick?.(e);
            }
          }}
          onClick={onSelectDistrictClick}
          style={{ padding: "5px 10px", background: "var(--deep)", border: "1px solid var(--ochre)", borderRadius: "2px", color: "var(--paper)", fontSize: "9pt", fontFamily: '"Inter", "Inter Tight", system-ui, sans-serif', cursor: "pointer" }}>
          {p.district}, {titleCaseState(p.state)}
          {/* {p.district}, {titleCaseState(p.state)}, {p.tot_risk_tier} */}
        </div>

        <button onClick={handleExportPdf} disabled={isExporting} style={{ fontFamily: '"Inter", "Inter Tight", system-ui, sans-serif' }}>
          {isExporting ? "EXPORTING..." : "EXPORT TO PDF"}
        </button>
      </div>
      <div ref={profileRef} className="pages">
        <Cover p={p} />
        <TableOfContents p={p} />
        <ExecutiveSummary p={p} />
        <DistrictProfile p={p} geometry={geometry} />
        <ClimateTrends p={p} />
        <HazardAssessment p={p} />
        <Methodology p={p} />
      </div>
    </div>
  );
}
