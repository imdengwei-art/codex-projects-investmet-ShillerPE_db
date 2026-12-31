# 发布与恢复

发布源为公开仓库 imdengwei-art/codex-projects-investmet-ShillerPE_db 的 main，使用 README 中的原定网址。Settings → Pages → Build and deployment → Source 选择 GitHub Actions。确认默认分支的工作流已启用，分支规则允许默认令牌普通推送。公开仓库连续 60 天没有活动时 GitHub 可能暂停定时任务，可在 Actions 中选择工作流并点击 Enable workflow。定时触发可能因排队而延迟。

历史备份保留在私有仓库，其工作流已停用。不要公开备份、合并旧历史或推送旧引用。开发时从公开仓库重新克隆，使用 GitHub Settings → Emails 提供的 noreply 地址设置仓库级 user.email。发布前检查作者和提交者邮箱，避免泄露个人地址。

工作流共用 github-pages 并发组，GitHub 可能用较新等待任务替换较旧等待任务。校验、构建、Playwright 通过后上传 dist，独立写入任务只提交 src/cape.json，默认令牌推送不会再次触发 push。非快进冲突退出，重新从最新 main 执行。部署前检查 main SHA，Pages 使用 OIDC。发布后针对返回网址复跑图表、CSV、筛选及移动端测试，失败等待 30 秒重试。访问受限、缓存未刷新或 Pages 未配置均可能失败。检查 Summary 和失败步骤。发布前失败不影响旧站，发布后测试失败需要人工回滚。

恢复前先 git pull --ff-only 并确认工作树干净。用 git log -- src/cape.json src/daily.json 找到通过验收的版本，执行 git restore --source=已核验提交号 -- src/cape.json src/daily.json，按 README 构建测试，再 git add src/cape.json src/daily.json、git commit、git push origin main。代码回退用 git revert 指定错误提交并测试推送，不强推。若源有误，先暂停定时更新并修正校验规则，避免再次引入。恢复后核对线上截止月、核心指标与 CSV。
