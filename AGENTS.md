# 看板维护

- 先核实 origin/main、工作树和 Pages 运行记录。保留人工改动、原网址、样式与交互。
- archive/reference.ts 只作原始档案。不得用插值、模拟行情或其他标的补缺。核实修订并保留 Git 历史。
- 修改时检查 AUTOMATION.md、DEPLOYMENT.md，执行 Python 校验与单测、npm run build 和 npm test。核对全量历史、滚动指标、移动端和线上 CSV。
- 只允许公开市场序列进入 dist。不得提交凭据、账户或持仓信息，不绕过认证或分支保护。权限、费用和可见性变化须经用户确认。
- 分开报告本地、远端运行与线上验收，附运行链接和未完成事项。
