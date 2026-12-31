import snapshot from "./cape.json" with {type:"json"};

export const START_DATE = "1990-01-01";
export const updated = new Date(snapshot.updated).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai", hour12:false});
const rows = snapshot.rows as [string, number][];
const totals = [0];
for (const [,pe] of rows) totals.push(totals.at(-1)! + pe);

function mean(end:number, count:number) {
  return Math.round((totals[end] - totals[end-count])*100/count)/100;
}
export interface DataPoint {
  date: string;
  timestamp: number;
  pe: number;
  tenYear: number;
  twentyYear: number;
  historical: number;
}
export const chartData:DataPoint[] = rows.flatMap(([date,pe],i) => date < START_DATE ? [] : [{
  date, timestamp:Date.parse(date), pe, tenYear:mean(i+1,120),
  twentyYear:mean(i+1,240), historical:mean(i+1,i+1)
}]);
const current = chartData.at(-1)!;
export const SNAPSHOT_DATE = current.date;
export const CURRENT_PE = current.pe;
const peak = rows.reduce((a,b)=>a[1]>=b[1]?a:b);
const low = (n:number)=>rows.slice(-n).reduce((a,b)=>a[1]<=b[1]?a:b);
const month = (date:string)=>date.slice(0,7).replace("-", " / ");
export const metrics = [
  {
    key: "highest",
    label: "历史最高值",
    value: peak[1],
    color: "#363ab8",
    date: month(peak[0]),
  },
  {
    key: "tenYear",
    label: "十年均值",
    value: current.tenYear,
    color: "#ed5574",
    date: "过去十年",
  },
  {
    key: "twentyYear",
    label: "二十年均值",
    value: current.twentyYear,
    color: "#15a28f",
    date: "过去二十年",
  },
  {
    key: "historical",
    label: "历史均值",
    value: current.historical,
    color: "#6574d8",
    date: "长期历史",
  },
  {
    key: "tenLow",
    label: "近十年低点",
    value: low(120)[1],
    color: "#c77e37",
    date: month(low(120)[0]),
  },
  {
    key: "twentyLow",
    label: "近二十年低点",
    value: low(240)[1],
    color: "#50947c",
    date: month(low(240)[0]),
  },
] as const;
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

import daily from "./daily.json" with {type:"json"};
export const dailyUpdated = new Date(daily.updated).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai", hour12:false});
const byMonth = new Map(chartData.map(p => [p.date.slice(0,7), p]));
export const dailyData: DataPoint[] = (daily.rows as [string,number][]).map(([date,pe]) => ({
  ...(byMonth.get(date.slice(0,7)) ?? current),
  date, timestamp: Date.parse(date), pe
}));
