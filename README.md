# 估值观察 · 美股席勒市盈率看板

基于参考图片制作的中文响应式看板，使用 React、TypeScript、Vite 和 Recharts。

## 功能

- 席勒市盈率、历史最高值、十年及二十年均值等快照指标。
- 历史走势与六条可切换的曲线 / 参考线，悬停查看月度数值。
- 最近 1 / 5 / 10 / 20 年、全部历史，以及自定义日期范围。
- 自定义日期校验、图表放大、按所选区间导出 UTF-8 CSV。
- 手机端布局、折叠导航、键盘操作及弹窗焦点管理。

## 本地开发

需要 Node.js 22.12+（当前云环境验证版本为 24.22.1）及 npm。

```bash
cd /workspace/codex-projects-investmet-ShillerPE_db
npm ci --cache /tmp/shiller-npm-cache --no-audit --no-fund
npm run dev -- --port 5173 --strictPort
```

在其他机器上使用实际仓库路径即可。字体随项目本地打包，应用运行时不需要外部请求、API 密钥或数据库。

## 构建与验证

```bash
npm run build
npm test
```

浏览器测试默认使用云环境 `/usr/bin/chromium`。其他机器可通过 `CHROMIUM_PATH` 指定 Chromium 可执行文件。测试覆盖区间筛选、自定义日期校验、图例切换、图表放大、CSV 内容与手机端导航；未启动开发服务时，测试会自动启动服务。

生产构建输出至 `dist/`。可通过 `npm run preview -- --port 4173` 本地验证。

## 在 Chrome 中直接使用

看板是网页应用，可以在浏览器里使用时间筛选、图表及数据对照；只有主动点击「导出数据」才会下载 CSV。

在已安装依赖的本机运行 `npm run dev -- --open`，会启动服务并打开默认浏览器。默认浏览器设置为 Chrome 时，即可直接在 Chrome 中显示。

### GitHub Pages 在线访问

本项目与 `drawdown_db` 一样，使用 GitHub Pages 提供固定网页入口。发布成功后，在 Chrome 打开以下地址即可使用，无需下载文件或安装依赖：

https://imdengwei-art.github.io/codex-projects-investmet-ShillerPE_db/

首次发布时，在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。然后在 **Actions → Deploy dashboard to GitHub Pages** 中手动执行 **Run workflow**，或向 `main` 分支推送更新。

`.github/workflows/deploy-pages.yml` 会安装锁定依赖、构建网站、执行浏览器测试并发布 `dist/`。每次更新 `main` 后自动重新发布。GitHub Pages 需要仓库具备 Pages 使用权限；私有仓库还需 GitHub 计划支持。

构建资源采用相对路径，也可部署到其他静态托管服务的域名根目录或子目录。网页地址仅在 GitHub Pages 成功部署后可用；本地构建通过不代表线上已发布。

## 数据与运维

`src/cape.json` 保存 1881 年起 Shiller PE10 月度倍数，`src/data.ts` 计算指标，`src/main.tsx` 和 `styles.css` 展示 1990 年起的图表。上游最新月可能为暂定值。日期中的 01 代表所属月份。原始图片指标和示意插值程序完整保留在 `archive/reference.ts`，不进入生产计算。

每天北京时间 09:00 检查前一自然日是否为纽约证券交易所交易日。交易日更新一次，休市跳过。手动更新、数据口径与检测规则见 [AUTOMATION.md](AUTOMATION.md)，Pages 前提、验收及回滚见 [DEPLOYMENT.md](DEPLOYMENT.md)。实际启用状态以 GitHub Actions 和 Settings → Pages 为准。

## 日度和月度

历史估值走势默认显示日度估算。标题右侧可切换到月度原值，时间范围、悬停、放大和 CSV 随之切换。顶部估值快照与参考指标保留月度口径。日度指交易日粒度，按上述交易日规则更新。
