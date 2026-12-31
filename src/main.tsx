import React, { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Globe2,
  Info,
  Maximize2,
  Menu,
  PanelTop,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  chartData, dailyData, dailyUpdated,
  CURRENT_PE,
  distance,
  metrics, updated,
  series,
  SNAPSHOT_DATE,

  type DataPoint,
  type SeriesKey,
} from "./data";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/noto-sans-sc";
import "./styles.css";
const ranges = ["1年", "5年", "10年", "20年", "全部"] as const;
type Range = (typeof ranges)[number] | "自定义";
type Modal = "dates" | "source" | "fullscreen" | null;
const dateLabel = (date: string) => date.replaceAll("-", "/");
const formatMonth = (date: string) => date.slice(0, 7).replace("-", "/");
const now = new Date();
const lag = (now.getUTCFullYear()-Number(SNAPSHOT_DATE.slice(0,4)))*12 + now.getUTCMonth()+1-Number(SNAPSHOT_DATE.slice(5,7));
const dailyStatus = now.getTime() - dailyData.at(-1)!.timestamp > 14 * 86400000
  ? "日度行情更新滞后"
  : dailyData.at(-1)!.date.slice(0,7) > SNAPSHOT_DATE.slice(0,7)
    ? "暂用最近月盈利基准" : "交易日收盘估算";
const statusText = lag > 2 ? "PE10 更新滞后，请检查数据源" : lag > 0 ? "PE10 已校验 · 本月待更新" : "PE10 已校验 · 最新月暂定";
type Frequency = "日度" | "月度";
function bounds(frequency: Frequency, range: Range) {
  const daily = frequency === "日度";
  const points = daily ? dailyData : chartData;
  const end = points.at(-1)!.date;
  if (range === "全部" || range === "自定义") return {start: points[0].date, end};
  const years = parseInt(range);
  if (!daily) return {start: chartData.at(-12 * years)!.date, end};
  const cutoff = String(Number(end.slice(0,4)) - years) + end.slice(4);
  return {start: points.find(p => p.date > cutoff)!.date, end};
}
function App() {
  const [frequency, setFrequency] = useState<Frequency>("日度");
  const daily = frequency === "日度";
  const points = daily ? dailyData : chartData;
  const available = bounds(frequency, "全部");
  const [range, setRange] = useState<Range>("全部");
  const [dates, setDates] = useState(() => bounds("日度", "全部"));
  const [draftDates, setDraftDates] = useState(dates);
  const [dateError, setDateError] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [hidden, setHidden] = useState<Set<SeriesKey>>(new Set());
  const [mobileNav, setMobileNav] = useState(false);
  const [activeNav, setActiveNav] = useState("chart");
  const [exported, setExported] = useState(false);
  const exportTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const data = React.useMemo(() => points.filter(
    (point) => point.date >= dates.start && point.date <= dates.end,
  ), [points, dates]);
  useEffect(() => () => clearTimeout(exportTimer.current), []);
  function selectRange(next: (typeof ranges)[number]) {
    setRange(next);
    setDates(bounds(frequency, next));
  }
  function switchFrequency(next: Frequency) {
    if (next === frequency) return;
    setFrequency(next);
    setExported(false);
    if (range === "自定义") {
      const candidates = next === "日度" ? dailyData : chartData;
      const selected = candidates.filter(p => p.date >= dates.start && p.date <= dates.end);
      if (selected.length >= 2) {
        setDates({
          start: dates.start < candidates[0].date ? candidates[0].date : dates.start,
          end: dates.end > candidates.at(-1)!.date ? candidates.at(-1)!.date : dates.end
        });
        return;
      }
      setRange("全部");
    }
    setDates(bounds(next, range));
  }
  function toggleSeries(key: SeriesKey) {
    setHidden((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }
  function applyDates(event: React.FormEvent) {
    event.preventDefault();
    if (
      !draftDates.start ||
      !draftDates.end ||
      draftDates.start > draftDates.end
    ) {
      setDateError("开始日期不能晚于结束日期。");
      return;
    }
    if (draftDates.start < available.start || draftDates.end > available.end) {
      setDateError(`请选择 ${dateLabel(available.start)} 至 ${dateLabel(available.end)} 之间的日期。`);
      return;
    }
    const matches = points.filter(
      (p) => p.date >= draftDates.start && p.date <= draftDates.end,
    );
    if (matches.length < 2) {
      setDateError("该范围内不足两个数据点，请扩大时间范围。");
      return;
    }
    setDates(draftDates);
    setRange("自定义");
    setModal(null);
  }
  function exportData() {
    const content =
      `\uFEFF日期,席勒市盈率${daily ? "日度估算" : "月度"}（倍）,十年月均值（倍）,二十年月均值（倍）,历史月均值（倍）\r\n` +
      data
        .map((p) =>
          [p.date, p.pe, p.tenYear, p.twentyYear, p.historical].join(","),
        )
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([content], { type: "text/csv;charset=utf-8;" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Shiller-PE_${daily ? "daily-estimate" : "monthly"}_${dates.start}_${dates.end}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    clearTimeout(exportTimer.current);
    setExported(true);
    exportTimer.current = setTimeout(() => setExported(false), 2500);
  }
  function navigate(id: string) {
    setActiveNav(id);
    setMobileNav(false);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const openDates = () => {
    setDraftDates(dates);
    setDateError("");
    setModal("dates");
  };
  return (
    <div className="app-shell">
      {mobileNav && (
        <button
          className="nav-scrim"
          aria-label="关闭导航"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={() => navigate("chart")}
          aria-label="估值观察首页"
        >
          <span className="brand-icon">
            <ChartNoAxesCombined size={23} strokeWidth={2.2} />
          </span>
          <span>
            <strong>
              估值观察<span className="brand-dot">.</span>
            </strong>
            <small>VALUE OBSERVATORY</small>
          </span>
        </a>
        <div className="sidebar-label">
          研究工作台 <span>WORKSPACE</span>
        </div>
        <nav aria-label="主导航">
          <button
            className={activeNav === "chart" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("chart")}
          >
            <PanelTop size={18} />
            席勒市盈率
            <span className="nav-active-dot" />
          </button>
          <button
            className={
              activeNav === "comparison" ? "nav-item active" : "nav-item"
            }
            onClick={() => navigate("comparison")}
          >
            <SlidersHorizontal size={18} />
            估值对照
            <ChevronRight size={15} className="nav-arrow" />
          </button>
          <button
            className={activeNav === "about" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("about")}
          >
            <CircleHelp size={18} />
            指标说明
            <ChevronRight size={15} className="nav-arrow" />
          </button>
        </nav>
        <div className="sidebar-market">
          <span className="market-dot" />
          美国市场<span>US</span>
        </div>
        <div className="sidebar-bottom">
          <div className="perspective-card">
            <span className="perspective-icon">
              <ChartNoAxesCombined size={20} />
            </span>
            <h3>用长线视角，看市场估值</h3>
            <p>
              穿越市场情绪，让历史数据
              <br />
              成为投资决策的坐标。
            </p>
            <button onClick={() => setModal("source")}>
              了解数据来源 <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="sidebar-footer">
            <span className="footer-logo">V</span>
            <span>
              长期主义 · 理性投资<small>Built for perspective.</small>
            </span>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="打开导航"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={20} />
            </button>
            <span>市场分析</span>
            <ChevronRight size={13} />
            <strong>美股估值</strong>
          </div>
          <div className="topbar-right">
            <span className="market-tag">
              <Globe2 size={14} /> S&P 500
            </span>
            <span className="topbar-divider" />
            <span className="workspace-badge">个人研究空间</span>
            <span className="avatar">V</span>
          </div>
        </header>
        <main>
          <section className="page-heading">
            <div>
              <div className="eyebrow">
                <span />
                THE LONG-TERM PERSPECTIVE
              </div>
              <div className="title-row">
                <h1>席勒市盈率</h1>
                <span className="title-tag">Shiller PE / CAPE</span>
              </div>
              <p>透过周期看估值，发现市场的长期位置。</p>
            </div>
            <div className="heading-actions">
              <span className="snapshot-label">
                <Clock3 size={14} />
                月度快照 {formatMonth(SNAPSHOT_DATE)}
              </span>
              <button className="button export-button" onClick={exportData}>
                {exported ? <Check size={16} /> : <ArrowDownToLine size={16} />}
                {exported ? "已导出 CSV" : "导出数据"}
              </button>
            </div>
          </section>
          <section className="kpi-grid" aria-label="估值关键指标">
            <article className="kpi-card current-card">
              <div className="kpi-label">
                月度席勒市盈率{" "}
                <span className="status-pill">
                  <span />
                  参考值
                </span>
              </div>
              <div className="kpi-value">
                {CURRENT_PE.toFixed(2)}<span>倍</span>
                <Sparkline />
              </div>
              <div className="kpi-foot">
                <span className="high-tag">{CURRENT_PE >= metrics[3].value ? "高于均值" : "低于均值"}</span>
                <span>
                  较历史均值 <strong>{((CURRENT_PE / metrics[3].value - 1)*100).toFixed(2)}%</strong>
                </span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot purple" />
                历史最高值 <ArrowUpRight size={16} />
              </div>
              <div className="kpi-value">
                {metrics[0].value.toFixed(2)}<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">{metrics[0].date}</span>
                <span className="distance-tag">
                  <ArrowDown size={12} />
                  距高点 {distance(metrics[0].value).toFixed(2)}%
                </span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot pink" />
                十年均值 <span className="period-tag">10Y</span>
              </div>
              <div className="kpi-value">
                {metrics[1].value.toFixed(2)}<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">长期估值参考</span>
                <span className="negative">距当前 {distance(metrics[1].value).toFixed(2)}%</span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot teal" />
                二十年均值 <span className="period-tag">20Y</span>
              </div>
              <div className="kpi-value">
                {metrics[2].value.toFixed(2)}<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">跨周期估值参考</span>
                <span className="negative">距当前 {distance(metrics[2].value).toFixed(2)}%</span>
              </div>
            </article>
          </section>
          <div className="analysis-grid">
            <section id="chart" className="panel chart-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    历史估值走势 <span className="live-dot" />
                  </h2>
                  <p>{daily ? "标普 500 · 日度估算，参考线按月计算" : "标普 500 · 月度 CAPE"}</p>
                </div>
                <div className="range-tabs frequency-tabs" role="group" aria-label="数据频率">
                  {(["日度", "月度"] as const).map(item => (
                    <button key={item} aria-pressed={frequency === item}
                      className={frequency === item ? "selected" : ""}
                      onClick={() => switchFrequency(item)}>{item}</button>
                  ))}
                </div>
                <button
                  className="icon-button expand-button"
                  title="放大图表"
                  aria-label="放大图表"
                  onClick={() => setModal("fullscreen")}
                >
                  <Maximize2 size={17} />
                </button>
              </div>
              <div className="chart-toolbar">
                <div className="range-tabs" role="group" aria-label="时间范围">
                  {ranges.map((item) => (
                    <button
                      key={item}
                      aria-pressed={range === item}
                      className={range === item ? "selected" : ""}
                      onClick={() => selectRange(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <button
                  className={`button date-button ${range === "自定义" ? "custom-active" : ""}`}
                  onClick={openDates}
                >
                  <CalendarDays size={14} />
                  <span>{range === "自定义" ? "自定义范围" : "自定义"}</span>
                  <ChevronDown size={13} />
                </button>
              </div>
              <div className="chart-meta">
                <span>{daily ? "日度估算" : "月度原值"} · {data.at(-1)!.pe.toFixed(2)} 倍</span>
                <span data-testid="date-range">
                  {dateLabel(dates.start)} <span className="date-dash">—</span>{" "}
                  {dateLabel(dates.end)}
                </span>
              </div>
              <ValuationChart daily={daily} data={data} hidden={hidden} />
              <ChartLegend hidden={hidden} toggle={toggleSeries} />
              <div className="chart-note">
                <Info size={13} />
                <span>
                  {daily ? dailyStatus : statusText} · 更新于 {daily ? dailyUpdated : updated}（北京）
                  <button onClick={() => setModal("source")}>
                    数据说明 <ArrowUpRight size={11} />
                  </button>
                </span>
              </div>
            </section>
            <section id="comparison" className="panel comparison-panel">
              <div className="panel-header">
                <div>
                  <h2>估值对照</h2>
                  <p>以当前市盈率为比较基准</p>
                </div>
                <span className="comparison-icon">
                  <BarChart3 size={18} />
                </span>
              </div>
              <div className="comparison-current">
                <span>
                  <span className="small-dot purple" />
                  月度席勒市盈率
                </span>
                <strong>
                  {CURRENT_PE.toFixed(2)}<small>倍</small>
                </strong>
              </div>
              <div className="comparison-column-label">
                <span>参考指标</span>
                <span>距当前</span>
              </div>
              <div className="metric-list">
                {metrics.map((metric) => (
                  <div className="metric-row" key={metric.key}>
                    <div className="metric-topline">
                      <span className="metric-name">
                        <span
                          className="small-dot"
                          style={{ background: metric.color }}
                        />
                        {metric.label}
                      </span>
                      <span
                        className={
                          distance(metric.value) > 0
                            ? "positive metric-distance"
                            : "negative metric-distance"
                        }
                      >
                        {distance(metric.value) > 0 ? "+" : "−"}
                        {Math.abs(distance(metric.value)).toFixed(2)}%
                      </span>
                    </div>
                    <div className="metric-bottomline">
                      <strong>
                        {metric.value.toFixed(2)}
                        <small>倍</small>
                      </strong>
                      <span>{metric.date}</span>
                    </div>
                    <div className="metric-track">
                      <span
                        style={{
                          width: `${(metric.value / Math.max(50, metrics[0].value)) * 100}%`,
                          background: metric.color,
                        }}
                      />
                      <i style={{ left: `${(CURRENT_PE / Math.max(50, metrics[0].value)) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="comparison-note">
                <span className="baseline-mark" />
                虚线标记为当前估值位置
              </div>
            </section>
          </div>
          <section id="about" className="about-panel">
            <div className="about-icon">
              <CircleHelp size={21} />
            </div>
            <div className="about-copy">
              <h3>
                什么是席勒市盈率？
                <span>Cyclically Adjusted Price-to-Earnings Ratio</span>
              </h3>
              <p>
                席勒市盈率（CAPE）以过去十年经通胀调整后的平均盈利计算估值，平滑经济周期的短期波动，是观察市场长期估值水平的参考指标。
              </p>
            </div>
            <button className="about-button" onClick={() => setModal("source")}>
              了解指标与数据 <ArrowRight size={16} />
            </button>
          </section>
          <footer className="page-footer">
            <span>
              © 2026 估值观察<span className="footer-separator">/</span>
              让数据提供视角，让时间验证价值。
            </span>
            <span>
              <ShieldCheck size={13} />
              仅供研究参考，不构成投资建议
            </span>
          </footer>
        </main>
      </div>
      {modal && (
        <Dialog
          title={
            modal === "dates"
              ? "选择时间范围"
              : modal === "source"
                ? "指标与数据说明"
                : "历史估值走势"
          }
          onClose={() => setModal(null)}
          wide={modal === "fullscreen"}
        >
          {modal === "dates" ? (
            <form onSubmit={applyDates}>
              <p className="dialog-description">
                选择想要观察的区间，探索不同时期的市场估值。
              </p>
              <div className="date-inputs">
                <label>
                  开始日期
                  <input
                    autoFocus
                    type="date"
                    aria-label="开始日期"
                    min={available.start}
                    max={available.end}
                    value={draftDates.start}
                    onChange={(e) =>
                      setDraftDates({ ...draftDates, start: e.target.value })
                    }
                    required
                  />
                </label>
                <span>—</span>
                <label>
                  结束日期
                  <input
                    type="date"
                    aria-label="结束日期"
                    min={available.start}
                    max={available.end}
                    value={draftDates.end}
                    onChange={(e) =>
                      setDraftDates({ ...draftDates, end: e.target.value })
                    }
                    required
                  />
                </label>
              </div>
              <p className="date-available">
                <Info size={13} />
                可用范围：{dateLabel(available.start)} — {dateLabel(available.end)}（{frequency}）
              </p>
              {dateError && (
                <p className="form-error" role="alert">
                  {dateError}
                </p>
              )}
              <div className="dialog-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setModal(null)}
                >
                  取消
                </button>
                <button className="button primary-button" type="submit">
                  应用时间范围 <ArrowRight size={15} />
                </button>
              </div>
            </form>
          ) : modal === "source" ? (
            <div className="source-content">
              <span className="source-badge">
                <Info size={14} />
                日度估算 / 月度 CAPE · 非实时行情
              </span>
              <h3>数据来源与口径</h3>
              <p>日度估算 = 标普 500 当日收盘价 × 当月 CAPE ÷ Shiller 当月指数价格。收盘价来自公开回撤看板的 Yahoo Finance ^GSPC 日线。新月份尚未发布时沿用最近月的盈利基准。日度值可能随月报修订，不是官方日度数据。</p>
              <p>频率影响走势图与 CSV。顶部快照、估值对照、均值与低点参考线均按月计算。</p>
              <p>
                数据来自 datasets/s-and-p-500 整理的 Robert Shiller PE10（月度，倍）。月初日期仅标识月份，最新月可能为单日暂定值。
              </p>
              <p>均值分别取最近 120、240 个月和 1881 年起全部有效月份。区间仅影响图表及 CSV。
              </p>
              <p>最近成功更新（北京时间）{updated}。{statusText}。失败时保留已校验版本，详见 GitHub Actions。
              </p>
              <h3>如何理解「距当前」？</h3>
              <p>
                计算方式为（参考值 ÷ 当前值 − 1）×
                100%。负数表示该参考值低于当前估值；正数表示高于当前估值。百分比按显示数值计算。
              </p>
              <h3>关于 CAPE</h3>
              <p>
                CAPE
                由经济学家罗伯特·席勒推广，以指数价格除以过去十年经通胀调整的平均每股盈利。它更适合观察长期估值，不能单独用来预测短期涨跌。
              </p>
              <div className="source-footer">
                <ShieldCheck size={16} />
                此页面不连接实时行情或外部金融数据 API。
              </div>
            </div>
          ) : (
            <>
              <p className="dialog-description">
                {dateLabel(dates.start)} — {dateLabel(dates.end)} ·
                {daily ? "日度估算" : "月度 CAPE"}
              </p>
              <ValuationChart daily={daily} data={data} hidden={hidden} large />
              <ChartLegend hidden={hidden} toggle={toggleSeries} />
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
function Sparkline() {
  const values = chartData.slice(-24).map(p=>p.pe);
  const min = Math.min(...values);
  const line = "M"+values.map((v,i)=>[i*100/23,40-36*(v-min)/(Math.max(...values)-min || 1)].join(" ")).join(" L");
  return (
    <svg className="sparkline" viewBox="0 0 100 44" aria-hidden="true">
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a977b" stopOpacity=".2" />
          <stop offset="100%" stopColor="#0a977b" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={line+" V44H0Z"}
        fill="url(#spark-fill)"
      />
      <path
        d={line}
        fill="none"
        stroke="#0a977b"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function ChartLegend({
  hidden,
  toggle,
}: {
  hidden: Set<SeriesKey>;
  toggle: (key: SeriesKey) => void;
}) {
  return (
    <div className="chart-legend" aria-label="图表曲线">
      {series.map((item) => (
        <button
          key={item.key}
          aria-pressed={!hidden.has(item.key)}
          onClick={() => toggle(item.key)}
          className={hidden.has(item.key) ? "legend-hidden" : ""}
        >
          <span
            style={{
              borderColor: item.color,
              borderTopStyle: item.dashed ? "dashed" : "solid",
            }}
          />
          {item.name}
        </button>
      ))}
    </div>
  );
}
function ValuationChart({
  daily,
  data,
  hidden,
  large = false,
}: {
  daily: boolean;
  data: DataPoint[];
  hidden: Set<SeriesKey>;
  large?: boolean;
}) {
  const span = (data.at(-1)!.timestamp - data[0].timestamp) / 86400000;
  const all = span > 365 * 5;
  const ticks = all
    ? Array.from({length: Number(data.at(-1)!.date.slice(0,4))-1989}, (_,i)=>1990+i)
        .map((y) => Date.UTC(y, 0, 1))
        .filter(
          (t) => t >= data[0].timestamp && t <= data[data.length - 1].timestamp,
        )
    : undefined;
  const annotations = daily ? [] : chartData.filter(p => ["1999-12-01","2009-03-01","2016-02-01","2020-03-01","2021-11-01","2026-08-01"].includes(p.date)).map(({date,pe})=>({date,value:pe,label:pe.toFixed(2)}));
  return (
    <div
      className={`valuation-chart ${large ? "large-chart" : ""}`}
      role="img"
      aria-label={`席勒市盈率走势图，共 ${data.length} 个${daily ? "日度" : "月度"}数据点`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart
          data={data}
          margin={{ top: 24, right: 12, bottom: 4, left: -22 }}
          accessibilityLayer
        >
          <CartesianGrid
            stroke="#ebedf2"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="timestamp"
            type="number"
            domain={["dataMin", "dataMax"]}
            scale="time"
            ticks={ticks}
            tickCount={6}
            minTickGap={35}
            tickFormatter={(value: number) => {
              const date = new Date(value);
              if (daily && span < 95) return date.toISOString().slice(5,10).replace("-", "/");
              return all
                ? String(date.getUTCFullYear())
                : `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
            }}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#969ba9", fontSize: 11 }}
            dy={10}
          />
          <YAxis
            domain={[10, 50]}
            ticks={[10, 20, 30, 40, 50]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#969ba9", fontSize: 11 }}
          />
          <Tooltip
            content={<ChartTooltip daily={daily} />}
            cursor={{ stroke: "#a8adbd", strokeDasharray: "4 4" }}
          />
          {!hidden.has("tenLow") &&
            data[data.length - 1].timestamp >= Date.parse(chartData.at(-120)!.date) && (
              <ReferenceLine
                segment={[
                  {
                    x: Math.max(data[0].timestamp, Date.parse(chartData.at(-120)!.date)),
                    y: metrics[4].value,
                  },
                  { x: data[data.length - 1].timestamp, y: metrics[4].value },
                ]}
                stroke="#c58b50"
                strokeOpacity={0.6}
                strokeDasharray="5 5"
              />
            )}
          {!hidden.has("twentyLow") &&
            data[data.length - 1].timestamp >= Date.parse(chartData.at(-240)!.date) && (
              <ReferenceLine
                segment={[
                  {
                    x: Math.max(data[0].timestamp, Date.parse(chartData.at(-240)!.date)),
                    y: metrics[5].value,
                  },
                  { x: data[data.length - 1].timestamp, y: metrics[5].value },
                ]}
                stroke="#6c9d88"
                strokeOpacity={0.65}
                strokeDasharray="5 5"
              />
            )}
          {series
            .filter((item) => !item.dashed)
            .map((item) => (
              <Line
                key={item.key}
                dataKey={item.key}
                name={item.name}
                type="linear"
                stroke={item.color}
                strokeWidth={item.key === "pe" ? 2.6 : 2}
                dot={false}
                activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
                hide={hidden.has(item.key)}
                isAnimationActive={false}
              />
            ))}
          {all &&
            !hidden.has("pe") &&
            annotations
              .filter(
                (a) =>
                  Date.parse(a.date) >= data[0].timestamp &&
                  Date.parse(a.date) <= data[data.length - 1].timestamp,
              )
              .map((a) => (
                <ReferenceDot
                  key={a.date}
                  x={Date.parse(a.date)}
                  y={a.value}
                  r={3.5}
                  fill="#fff"
                  stroke="#393caf"
                  strokeWidth={2}
                  label={{
                    value: a.label,
                    position: a.value < 26 ? "bottom" : "top",
                    fill: "#80849d",
                    fontSize: 11,
                    dy: a.value < 26 ? 7 : -7,
                  }}
                />
              ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
function ChartTooltip({
  daily,
  active,
  payload,
}: {
  daily: boolean;
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: DataPoint;
    dataKey?: string | number;
    color?: string;
    name?: string;
    value?: number | string;
  }>;
}) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  return (
    <div className="chart-tooltip">
      <div>
        {(daily ? dateLabel : formatMonth)(payload[0].payload.date)}
        <span>{daily ? "日度估算" : "月度值"}</span>
      </div>
      {payload.map((p) => (
        <p key={p.dataKey}>
          <span>
            <i style={{ background: p.color }} />
            {p.name}
          </span>
          <strong>{Number(p.value).toFixed(2)}</strong>
        </p>
      ))}
    </div>
  );
}
function Dialog({
  title,
  onClose,
  wide,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const selector = 'button, input, [href], [tabindex="0"]';
    const focusable =
      ref.current?.querySelector<HTMLElement>("input") ??
      ref.current?.querySelector<HTMLElement>("button");
    focusable?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const elements = ref.current?.querySelectorAll<HTMLElement>(selector);
        if (!elements?.length) return;
        const first = elements[0],
          last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className={`dialog ${wide ? "wide-dialog" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button
            className="icon-button"
            aria-label="关闭弹窗"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
