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
  chartData,
  CURRENT_PE,
  distance,
  metrics,
  series,
  SNAPSHOT_DATE,
  START_DATE,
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

function App() {
  const [range, setRange] = useState<Range>("全部");
  const [dates, setDates] = useState({ start: START_DATE, end: SNAPSHOT_DATE });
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
  const data = chartData.filter(
    (point) => point.date >= dates.start && point.date <= dates.end,
  );
  useEffect(() => () => clearTimeout(exportTimer.current), []);

  function selectRange(next: (typeof ranges)[number]) {
    setRange(next);
    const start =
      next === "全部" ? START_DATE : `${2026 - parseInt(next)}-11-05`;
    setDates({ start, end: SNAPSHOT_DATE });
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
    if (draftDates.start < START_DATE || draftDates.end > SNAPSHOT_DATE) {
      setDateError("请选择 1990/01/01 至 2026/11/05 之间的日期。");
      return;
    }
    const matches = chartData.filter(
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
      "\uFEFF日期,席勒市盈率（示意）,十年均值（示意）,二十年均值（示意）,历史均值（示意）\r\n" +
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
    anchor.download = `Shiller-PE_示意数据_${dates.start}_${dates.end}.csv`;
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
                参考快照 · {dateLabel(SNAPSHOT_DATE)}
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
                当前席勒市盈率{" "}
                <span className="status-pill">
                  <span />
                  参考值
                </span>
              </div>
              <div className="kpi-value">
                38.76<span>倍</span>
                <Sparkline />
              </div>
              <div className="kpi-foot">
                <span className="high-tag">估值偏高</span>
                <span>
                  高于历史均值 <strong>124.57%</strong>
                </span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot purple" />
                历史最高值 <ArrowUpRight size={16} />
              </div>
              <div className="kpi-value">
                44.20<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">1999 年 12 月</span>
                <span className="distance-tag">
                  <ArrowDown size={12} />
                  距高点 14.04%
                </span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot pink" />
                十年均值 <span className="period-tag">10Y</span>
              </div>
              <div className="kpi-value">
                32.83<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">长期估值参考</span>
                <span className="negative">距当前 −15.30%</span>
              </div>
            </article>
            <article className="kpi-card">
              <div className="kpi-label">
                <span className="small-dot teal" />
                二十年均值 <span className="period-tag">20Y</span>
              </div>
              <div className="kpi-value">
                27.88<span>倍</span>
              </div>
              <div className="kpi-foot">
                <span className="muted">跨周期估值参考</span>
                <span className="negative">距当前 −28.07%</span>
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
                  <p>标普 500 指数 · 经周期调整的市盈率</p>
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
                <span>市盈率 / 倍</span>
                <span data-testid="date-range">
                  {dateLabel(dates.start)} <span className="date-dash">—</span>{" "}
                  {dateLabel(dates.end)}
                </span>
              </div>
              <ValuationChart data={data} hidden={hidden} />
              <ChartLegend hidden={hidden} toggle={toggleSeries} />
              <div className="chart-note">
                <Info size={13} />
                <span>
                  关键数值来自参考图，月度走势为重建示意。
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
                  当前席勒市盈率
                </span>
                <strong>
                  38.76<small>倍</small>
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
                          width: `${(metric.value / 50) * 100}%`,
                          background: metric.color,
                        }}
                      />
                      <i style={{ left: `${(CURRENT_PE / 50) * 100}%` }} />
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
                    min={START_DATE}
                    max={SNAPSHOT_DATE}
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
                    min={START_DATE}
                    max={SNAPSHOT_DATE}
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
                可用范围：1990/01/01 — 2026/11/05（月度）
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
                参考图快照 · 非实时行情
              </span>
              <h3>数据来源与口径</h3>
              <p>
                本看板依据用户提供的图片制作。当前值 38.76、历史最高值
                44.20、十年均值 32.83、二十年均值 27.88、历史均值
                17.26，以及低点 24.82 / 13.32，均引用参考图 2026/11/05 的快照。
              </p>
              <p>
                <strong>
                  图中的月度走势为确定性的插值重建示意，并非完整真实历史序列。
                </strong>{" "}
                均值线也依据参考图走势重建，没有使用真实盈利数据重新计算。切换时间范围只改变展示区间，不会重新计算快照指标。导出的
                CSV 同样为示意数据。
              </p>
              <h3>如何理解「距当前」？</h3>
              <p>
                计算方式为（参考值 ÷ 当前值 − 1）×
                100%。负数表示该参考值低于当前估值；正数表示高于当前估值。百分比按显示数值计算，可能与原图的四舍五入结果略有差异。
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
                参考图重建示意
              </p>
              <ValuationChart data={data} hidden={hidden} large />
              <ChartLegend hidden={hidden} toggle={toggleSeries} />
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}

function Sparkline() {
  return (
    <svg className="sparkline" viewBox="0 0 100 44" aria-hidden="true">
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a977b" stopOpacity=".2" />
          <stop offset="100%" stopColor="#0a977b" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M1 35 9 31 16 33 23 24 31 28 40 17 47 23 55 15 61 19 68 9 75 14 83 5 90 8 98 3V44H1Z"
        fill="url(#spark-fill)"
      />
      <path
        d="M1 35 9 31 16 33 23 24 31 28 40 17 47 23 55 15 61 19 68 9 75 14 83 5 90 8 98 3"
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
  data,
  hidden,
  large = false,
}: {
  data: DataPoint[];
  hidden: Set<SeriesKey>;
  large?: boolean;
}) {
  const all = data.length > 250;
  const ticks = all
    ? [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2026]
        .map((y) => Date.UTC(y, 0, 1))
        .filter(
          (t) => t >= data[0].timestamp && t <= data[data.length - 1].timestamp,
        )
    : undefined;
  const annotations = [
    { date: "1999-12-01", value: 44.2, label: "44.20" },
    { date: "2009-03-01", value: 13.32, label: "13.32" },
    { date: "2016-02-01", value: 24, label: "24.00" },
    { date: "2020-03-01", value: 24.82, label: "24.82" },
    { date: "2021-11-01", value: 38.58, label: "38.58" },
    { date: "2026-08-01", value: 40.99, label: "40.99" },
  ];
  return (
    <div
      className={`valuation-chart ${large ? "large-chart" : ""}`}
      role="img"
      aria-label={`席勒市盈率示意走势图，共 ${data.length} 个月度数据点`}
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
            content={<ChartTooltip />}
            cursor={{ stroke: "#a8adbd", strokeDasharray: "4 4" }}
          />
          {!hidden.has("tenLow") &&
            data[data.length - 1].timestamp >= Date.parse("2020-03-01") && (
              <ReferenceLine
                segment={[
                  {
                    x: Math.max(data[0].timestamp, Date.parse("2020-03-01")),
                    y: 24.82,
                  },
                  { x: data[data.length - 1].timestamp, y: 24.82 },
                ]}
                stroke="#c58b50"
                strokeOpacity={0.6}
                strokeDasharray="5 5"
              />
            )}
          {!hidden.has("twentyLow") &&
            data[data.length - 1].timestamp >= Date.parse("2009-03-01") && (
              <ReferenceLine
                segment={[
                  {
                    x: Math.max(data[0].timestamp, Date.parse("2009-03-01")),
                    y: 13.32,
                  },
                  { x: data[data.length - 1].timestamp, y: 13.32 },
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
  active,
  payload,
}: {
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
        {formatMonth(payload[0].payload.date)}
        <span>示意值</span>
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
