export const SNAPSHOT_DATE = "2026-11-05";
export const CURRENT_PE = 38.76;
export const START_DATE = "1990-01-01";

// Only these quoted levels are supplied by the reference image. The monthly
// series below is a deterministic visual reconstruction, not a market feed.
export const metrics = [
  {
    key: "highest",
    label: "历史最高值",
    value: 44.2,
    color: "#363ab8",
    date: "1999 / 12",
  },
  {
    key: "tenYear",
    label: "十年均值",
    value: 32.83,
    color: "#ed5574",
    date: "过去十年",
  },
  {
    key: "twentyYear",
    label: "二十年均值",
    value: 27.88,
    color: "#15a28f",
    date: "过去二十年",
  },
  {
    key: "historical",
    label: "历史均值",
    value: 17.26,
    color: "#6574d8",
    date: "长期历史",
  },
  {
    key: "tenLow",
    label: "近十年低点",
    value: 24.82,
    color: "#c77e37",
    date: "2020 / 03",
  },
  {
    key: "twentyLow",
    label: "近二十年低点",
    value: 13.32,
    color: "#50947c",
    date: "2009 / 03",
  },
] as const;

type Anchor = [string, number];
const peAnchors: Anchor[] = [
  ["1990-01", 17.1],
  ["1990-10", 14.8],
  ["1991-05", 19.6],
  ["1993-12", 21.4],
  ["1994-12", 20],
  ["1996-01", 25],
  ["1996-12", 25.7],
  ["1997-10", 31.6],
  ["1998-04", 34.3],
  ["1998-08", 32.1],
  ["1999-01", 40.6],
  ["1999-12", 44.2],
  ["2000-08", 42.5],
  ["2001-03", 34.2],
  ["2001-09", 28.8],
  ["2002-03", 30.3],
  ["2002-10", 22.1],
  ["2003-03", 21.4],
  ["2004-01", 27.5],
  ["2005-01", 26.2],
  ["2006-06", 25.4],
  ["2007-05", 27.4],
  ["2007-12", 26.3],
  ["2008-10", 16.1],
  ["2009-03", 13.32],
  ["2009-12", 20.2],
  ["2010-04", 21.8],
  ["2010-08", 19.8],
  ["2011-03", 23.5],
  ["2011-10", 20.1],
  ["2012-04", 21.7],
  ["2012-11", 21],
  ["2013-12", 24.8],
  ["2014-12", 26.3],
  ["2015-05", 27],
  ["2016-02", 24],
  ["2016-12", 27.9],
  ["2017-12", 32.1],
  ["2018-01", 33.3],
  ["2018-12", 28.3],
  ["2019-12", 30.5],
  ["2020-03", 24.82],
  ["2020-12", 34],
  ["2021-11", 38.58],
  ["2022-10", 27.1],
  ["2023-07", 31.1],
  ["2023-10", 29.2],
  ["2024-08", 35.4],
  ["2024-12", 37.8],
  ["2025-04", 32.7],
  ["2025-12", 39.2],
  ["2026-03", 37.1],
  ["2026-08", 40.99],
  ["2026-11", 38.76],
];

const tenAnchors: Anchor[] = [
  ["1990-01", 11.5],
  ["1993-01", 14],
  ["1996-01", 17.1],
  ["1998-01", 20.6],
  ["2000-01", 25],
  ["2002-01", 29],
  ["2004-01", 30.2],
  ["2006-01", 31.1],
  ["2007-06", 30.9],
  ["2009-01", 28.7],
  ["2011-01", 24.5],
  ["2013-01", 23.2],
  ["2016-01", 23],
  ["2018-01", 23.7],
  ["2020-01", 25.8],
  ["2022-01", 28.1],
  ["2024-01", 29.7],
  ["2026-11", 32.83],
];
const twentyAnchors: Anchor[] = [
  ["1990-01", 12.1],
  ["1994-01", 12.5],
  ["1997-01", 14.3],
  ["2000-01", 18],
  ["2003-01", 21.8],
  ["2006-01", 24.5],
  ["2009-01", 26],
  ["2012-01", 26.5],
  ["2017-01", 27.1],
  ["2019-01", 26.9],
  ["2021-01", 25.6],
  ["2024-01", 26.4],
  ["2026-11", 27.88],
];
const historicalAnchors: Anchor[] = [
  ["1990-01", 14.1],
  ["1995-01", 14.3],
  ["2002-01", 15.4],
  ["2009-01", 15.8],
  ["2014-01", 16],
  ["2020-01", 16.4],
  ["2026-11", 17.26],
];

function monthIndex(date: string) {
  const [year, month] = date.split("-").map(Number);
  return year * 12 + month - 1;
}

function interpolate(anchors: Anchor[], index: number, jagged = false) {
  const right = anchors.findIndex(([date]) => monthIndex(date) >= index);
  if (right <= 0) return anchors[right === 0 ? 0 : anchors.length - 1][1];
  const [start, low] = anchors[right - 1];
  const [end, high] = anchors[right];
  const t = (index - monthIndex(start)) / (monthIndex(end) - monthIndex(start));
  const noise = jagged
    ? Math.sin(index * 2.37) * Math.sin(t * Math.PI) * 0.85
    : 0;
  return +Math.min(
    Math.max(low, high),
    Math.max(Math.min(low, high), low + (high - low) * t + noise),
  ).toFixed(2);
}

export interface DataPoint {
  date: string;
  timestamp: number;
  pe: number;
  tenYear: number;
  twentyYear: number;
  historical: number;
}

export const chartData: DataPoint[] = Array.from({ length: 443 }, (_, i) => {
  const year = 1990 + Math.floor(i / 12);
  const month = String((i % 12) + 1).padStart(2, "0");
  const date = i === 442 ? SNAPSHOT_DATE : `${year}-${month}-01`;
  const index = monthIndex(date);
  return {
    date,
    timestamp: Date.parse(date),
    pe: interpolate(peAnchors, index, true),
    tenYear: interpolate(tenAnchors, index),
    twentyYear: interpolate(twentyAnchors, index),
    historical: interpolate(historicalAnchors, index),
  };
});

export const series = [
  { key: "pe", name: "席勒市盈率", color: "#393caf", dashed: false },
  { key: "tenYear", name: "十年均值", color: "#ed5574", dashed: false },
  { key: "twentyYear", name: "二十年均值", color: "#15a28f", dashed: false },
  { key: "historical", name: "历史均值", color: "#8590e6", dashed: false },
  { key: "tenLow", name: "近十年低点", color: "#c58b50", dashed: true },
  { key: "twentyLow", name: "近二十年低点", color: "#6c9d88", dashed: true },
] as const;

export type SeriesKey = (typeof series)[number]["key"];
export function distance(value: number) {
  return (value / CURRENT_PE - 1) * 100;
}
