# 发布与恢复

沿用 private 仓库 main 和 README 的项目网址。检查 Settings → Pages 是否已选 GitHub Actions、当前计划是否支持私有仓库 Pages，确认访问范围。不要为部署自行升级、转公开或扩大授权。检查 Actions 配额、分支保护是否允许默认令牌普通推送。私库运行分钟、存储和 Pages 取决于套餐。定时任务要求工作流在默认分支且 Actions 已启用。

工作流共用 github-pages 并发组，GitHub 可能用较新等待任务替换较旧等待任务。校验、构建、Playwright 通过后上传 dist，独立写入任务只提交 src/cape.json，默认令牌推送不会再次触发 push。非快进冲突退出，重新从最新 main 执行。部署前检查 main SHA，Pages 使用 OIDC。发布后针对返回网址复跑图表、CSV、筛选及移动端测试，失败等待 30 秒重试。访问受限、缓存未刷新或 Pages 未配置均可能失败。检查 Summary 和失败步骤。发布前失败不影响旧站，发布后测试失败需要人工回滚。

恢复前先 git pull --ff-only 并确认工作树干净。用 git log -- src/cape.json 找到通过验收的版本，执行 git restore --source=已核验提交号 -- src/cape.json，按 README 构建测试，再 git add src/cape.json、git commit、git push origin main。代码回退用 git revert 指定错误提交并测试推送，不强推。若源有误，先暂停定时更新并修正校验规则，避免再次引入。恢复后核对线上截止月、核心指标与 CSV。
