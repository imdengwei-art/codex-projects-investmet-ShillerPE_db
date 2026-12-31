# 交易日运维

在 Actions → Deploy dashboard to GitHub Pages → Run workflow 选择 main。每天 UTC 01:00（北京时间 09:00，可能排队）由 scripts/market_day.py 按北京时间前一自然日检查 XNYS 交易日历。周六检查周五，周日和周一通常跳过。提前收市算交易日，整日休市只生成摘要和链接，不抓数据、不构建、不写入、不部署。日历检查失败按失败处理。手动默认同样检查，补跑时可取消勾选。通过后执行 python3 scripts/update.py。

日历使用 scripts/requirements-calendar.txt 固定的 exchange-calendars 版本。临时休市以该版本收录为准，交易所公布新假期或临时停市时应复核并及时升级。用 Python 3.12 安装该依赖后运行 python scripts/check_calendar.py 进行日期测试。

main 推送只校验构建部署，便于恢复指定快照。GitHub 托管 Linux 和默认令牌即可，无个人电脑、MCP、Cookie 或自建密钥依赖。

[上游说明](https://github.com/datasets/s-and-p-500)描述其按月整理 Robert Shiller 数据。主通道为 raw.githubusercontent.com，传输失败重试两次再用 GitHub Contents API 取同一仓库 main 的 data/data.csv。无日期查询接口，为捕获历史修订每次下载单个 CSV，按上次成功快照末月和全部重叠记录比较。只在新增或修订时原子写入、提交。相同数据保留原更新时间，仍构建部署以便重试之前失败的发布。月频不检查交易日，周末休市无需补点。暂无新月正常结束，网络失败、缺月或落后超过两个月报错。

PE10 为实际价格相对过去十年平均实际盈利的倍数，直接使用源列。前十年无 PE10，从 1881-01 连续验证。检查列名、月份顺序、数值 1–100 倍、月变动不超过 50%（核实的 1932-07 至 08 从 5.84 到 8.83 除外）、1999-12 基准 44.20。拒绝截短、未来月、单点修订超过 10% 或超过 60 个月修订。检查失败先核对上游原表和修订原因，不补值。若两通道内容不同，以通过校验的主通道为准，不自动换标的。

每次加载从全量重算含当月的 120、240 月算术均值和最低值，历史均值、最高值从 1881 年起。均值保留两位，距当前 = (参考值 / 当前值 − 1) × 100%。区间只影响图和 CSV。首次迁移将原示意 38.76、32.83、27.88、17.26 与 2026-12 暂定 38.33、32.92、27.93、17.83 分开，不能作为月涨跌比较。

本地运行 python3 -m unittest discover -s scripts 和 python3 scripts/update.py --check，联网更新省略 --check。Summary 记录变更，失败查看红色步骤和 GitHub Actions 通知（个人通知设置中开启 Actions 失败提醒）。静态页面只反映最后成功快照和月份滞后，无法实时展示未发布的失败日志。

## 日度估算

scripts/daily.py 读取[公开标普 500 日线](https://github.com/imdengwei-art/codex-projects-investment-drawdown_db/blob/gh-pages/data/history/sp500.json)（Yahoo Finance ^GSPC，日收盘点数）。用 Shiller 月度 SP500 除以当月 PE10 得出隐含盈利基准。每日收盘价除以该基准，保留两位小数。若交易日已进入尚未发布月报的新月份，暂用最近月的基准。历史估算随月报修订，不能视为当时已知的官方日度值。均值与低点参考线始终取自月度序列。

每次更新时同步核对日线标的、价格单位、日期及涨跌，不为休市日生成数据。收盘行情超过 14 天未更新、相邻日期超过 7 天、单日估值变动超过 25%、历史日期丢失、历史单点修订超过 10% 或超过 1500 项修订都会阻止发布。两份 JSON 一起校验、提交及恢复。公开日线归档若未覆盖最近交易日，按纽约当地日期向同一 Yahoo Finance ^GSPC 日线接口补取归档末日至目标交易日的收盘价。两条 Yahoo 下载通道均失败时尝试 FRED 的 SP500 日收盘指数（点），不替换为其他标的。核对重叠点位（容差 0.01 点）、交易日序列和时区。归档末日超过近 30 天范围、增量接口失败或日期不全均停止发布。

## 任务链接

每次 main 工作流结束时，“看板链接与更新结果”在 Actions Summary 中给出运行结果、[看板](https://imdengwei-art.github.io/codex-projects-investmet-ShillerPE_db/)和本次运行链接。暂无新增也会报告。此步骤无写权限，不对外发送通知。若整个任务在排队时被取消，摘要可能不会执行。
