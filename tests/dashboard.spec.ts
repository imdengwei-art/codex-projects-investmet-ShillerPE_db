import {chartData, dailyData, SNAPSHOT_DATE} from "../src/data";
const start = (n:number)=>chartData.at(-n)!.date;
const label = (n:number)=>start(n).replaceAll("-", "/");
const last = chartData.at(-1)!;
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("renders the monthly snapshot and a real chart without browser errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "席勒市盈率", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: new RegExp(`共 ${chartData.length} 个月度数据点`) }),
  ).toBeVisible();
  await expect(page.locator(".recharts-line-curve")).toHaveCount(4);
  await page
    .locator(".valuation-chart")
    .hover({ position: { x: 300, y: 160 } });
  await expect(page.locator(".chart-tooltip")).toBeVisible();
  await expect(page.locator(".chart-tooltip")).toContainText("月度值");
  expect(errors).toEqual([]);
});

test("all preset ranges filter the actual chart data", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  const expectations = [
    ["1年", label(12), 12],
    ["5年", label(60), 60],
    ["10年", label(120), 120],
    ["20年", label(240), 240],
    ["全部", "1990/01/01", chartData.length],
  ] as const;
  for (const [range, date, count] of expectations) {
    const button = page.getByRole("button", { name: range, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("date-range")).toContainText(date);
    await expect(
      page.getByRole("img", { name: new RegExp(`共 ${count} 个月度数据点`) }),
    ).toBeVisible();
  }
});

test("custom date range validates order, minimum data, and applies a valid interval", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  await page.getByRole("button", { name: "自定义", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await page.getByLabel("开始日期").fill("2020-01-01");
  await page.getByLabel("结束日期").fill("2019-01-01");
  await page.getByRole("button", { name: "应用时间范围" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "开始日期不能晚于结束日期",
  );
  await page.getByLabel("结束日期").fill("2020-01-05");
  await page.getByRole("button", { name: "应用时间范围" }).click();
  await expect(page.getByRole("alert")).toContainText("不足两个数据点");
  await page.getByLabel("结束日期").fill("2022-12-01");
  await page.getByRole("button", { name: "应用时间范围" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByTestId("date-range")).toHaveText(
    "2020/01/01 — 2022/12/01",
  );
  await expect(
    page.getByRole("img", { name: /共 36 个月度数据点/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "自定义范围" }).click();
  await page.getByLabel("开始日期").fill("2021-01-01");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByTestId("date-range")).toContainText("2020/01/01");
});

test("legend toggles lines and fullscreen preserves selected range", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  const toggle = page.getByRole("button", { name: "十年均值", exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".recharts-line-curve")).toHaveCount(3);
  await page.getByRole("button", { name: "5年", exact: true }).click();
  await page.getByRole("button", { name: "放大图表" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    `${label(60)} — ${label(1)}`,
  );
  await expect(
    page.getByRole("dialog").locator(".recharts-line-curve"),
  ).toHaveCount(3);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "十年均值", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").locator(".recharts-line-curve"),
  ).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("CSV exports only the selected interval and labels units", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  await page.getByRole("button", { name: "1年", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出数据" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain(`${start(12)}_${SNAPSHOT_DATE}`);
  const content = await readFile((await download.path())!, "utf8");
  const rows = content.trim().split("\r\n");
  expect(rows[0]).toContain("倍");
  expect(rows).toHaveLength(13);
  expect(rows[1]).toContain(start(12)+",");
  expect(rows.at(-1)).toBe([last.date,last.pe,last.tenYear,last.twentyYear,last.historical].join(","));
});

test("mobile layout fits viewport and navigation and data disclosure work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.getByRole("button", { name: "月度", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "席勒市盈率", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "打开导航" }).click();
  await page.getByRole("button", { name: "估值对照", exact: true }).click();
  await expect(page.locator("#comparison")).toBeInViewport();
  await expect(page.locator(".sidebar")).not.toHaveClass(/is-open/);
  await page.getByRole("button", { name: "了解指标与数据" }).click();
  await expect(page.getByRole("dialog")).toContainText("Robert Shiller");
  await page.getByRole("button", { name: "关闭弹窗" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("daily estimates are default and follow range, export and frequency changes", async ({page}) => {
  await page.goto("./");
  const daily = page.getByRole("button", {name:"日度", exact:true});
  await page.locator(".valuation-chart").hover({position:{x:300,y:160}});
  await expect(page.locator(".chart-tooltip")).toContainText("日度估算");
  await expect(daily).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("img",{name:new RegExp(`共 ${dailyData.length} 个日度数据点`)})).toBeVisible();
  await page.getByRole("button",{name:"1年",exact:true}).click();
  const end = dailyData.at(-1)!;
  const file = page.waitForEvent("download");
  await page.getByRole("button",{name:"导出数据"}).click();
  const csv = await readFile((await (await file).path())!, "utf8");
  expect(csv).toContain("日度估算");
  expect(csv.trim().split("\r\n").at(-1)).toBe([end.date,end.pe,end.tenYear,end.twentyYear,end.historical].join(","));
  expect(csv.split("\r\n").length).toBeGreaterThan(230);
  await page.getByRole("button",{name:"月度",exact:true}).click();
  await expect(page.getByRole("img",{name:/共 12 个月度数据点/})).toBeVisible();
  await daily.click();
  await page.getByRole("button",{name:"自定义",exact:true}).click();
  await page.getByLabel("开始日期").fill("2020-01-01");
  await page.getByLabel("结束日期").fill("2020-01-05");
  await page.getByRole("button",{name:"应用时间范围"}).click();
  await expect(page.getByRole("img",{name:/共 2 个日度数据点/})).toBeVisible();
});
