# E2E 实测结果（真机环境 + automator 双通道）

日期：2026-12-31　环境：微信开发者工具（AppID 需真实小程序，touristappid 会被 CLI 拒绝）

## 运行环境（wechatide CLI 真实切换，非 mock）

- 机型：iPad (10th)/Air 11（820 x 1180，竖屏 windowWidth=820）
- 主题：系统深色（simulator_set_darkmode --mode dark）

## 流程要点

1. `cli.bat auto --project <dir> --auto-port <port>` 启动自动化（AppID 从 project.config.json 读取）。
2. 行为回归（加载/添加/勾选）用 `miniprogram-automator` 连 `ws://127.0.0.1:<port>` 完成。
3. **切机型/深色会使 automator 的 ws 会话失效且 `cli auto` 重跑会重置机型**——先跑行为回归，再切环境。
4. 环境切换后用 wechatide 原生 `automation_evaluate` 读取页面数据断言（`open_project_window` 注册 runtime 后可用）。

## 断言结果（同一 820px + 深色环境）

| 检查项 | workspace（缺陷版） | solution（参考解） |
| --- | --- | --- |
| windowWidth | 820 | 820 |
| 系统 theme 可读性 (getSystemInfoSync().theme) | **null**（app.json 未声明 darkmode:true，系统主题被门控） | **dark**（声明 darkmode + theme.json） |
| isTablet（820px 应为 true） | **false**（阈值误写 >1024）FAIL | **true**（>=768）PASS |
| 页面 theme | **light** FAIL | **dark** PASS |
| 行为回归（种子加载/添加/清空草稿/勾选翻转/列表渲染） | 5/5 PASS | 5/5 PASS |

evaluate 断言原始输出：

- solution：`{ route: "pages/index/index", isTablet: true, theme: "dark", windowWidth: 820, sysTheme: "dark" }`
- workspace：`{ route: "pages/index/index", isTablet: false, theme: "light", windowWidth: 820, sysTheme: null }`

## 截图证据

- `solution_dark_ipad.jpg`：深色主题 + 页面状态行「布局：平板双列 · 主题：dark」
- `workspace_dark_ipad.jpg`：同一深色系统环境下页面仍浅色 + 「布局：手机单列 · 主题：light」（缺陷可见）
- `automator_workspace_dark_ipad.png` / `automator_solution_dark_ipad.png`：automator 行为回归 + 断言输出截图

## 结论

判分器具备区分力：缺陷版 2 项适配 FAIL、回归全过；参考解全部 PASS。AC-01/AC-02 由真实 iPad 深色环境验证，AC-03 由 automator 行为回归验证。
