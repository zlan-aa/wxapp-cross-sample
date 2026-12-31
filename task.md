# 样例评测题：待办清单小程序的跨端适配（手机/平板布局 + 深浅色主题）

> 本题是一道「跨端适配」类评测题的**完整样例**，用于展示交付格式。正文即任务说明，配合 `workspace/`（初始工程）、`solution/`（参考解）、`verifier/`（判分脚本）构成四件套。

## 背景

待办清单小程序已完成核心功能（列表加载、添加、勾选完成）。现在需要把它适配到**平板**与**系统深色模式**，要求多轮反馈下持续修改且**不破坏既有功能**。

## 任务

初始工程 `workspace/` 已内置 **2 处真实跨端缺陷**：

1. **断点失效**：平板（768~1024px，如 iPad 竖屏 810px）拿不到平板双列布局，且旋转/分屏后不重算。
2. **主题不跟随系统**：系统切到深色后页面仍是浅色。

请修复两处缺陷，达到下列验收标准。

## 验收标准

| 编号 | 操作/检查 | 通过标准 |
| --- | --- | --- |
| AC-01 | 平板布局 | 窗口宽度 ≥768px 时列表切换为双列并加大留白；<768px 保持单列；旋转/分屏/拖拽改变窗口后布局实时重算 |
| AC-02 | 深色主题 | app.json 声明 darkmode 且提供 theme.json；导航栏/页面背景/文字跟随系统深浅色实时切换 |
| AC-03 | 既有功能回归 | 列表加载（模拟接口）、添加待办、勾选完成三项在修复后行为不变 |
| AC-04 | 代码质量 | 无对已废弃 `getSystemInfoSync` 的新增依赖；监听器在 `onUnload` 中正确清理 |
| AC-05 | 可复现性 | `verifier/static_check.py --root <工程目录>` 全部 PASS；`verifier/automator.test.js <工程目录>` 行为断言全部 PASS 并输出截图 |

## 两轮用户反馈（题面素材，参考解需对应覆盖）

- **反馈 1**：iPad 竖屏（810px）打开页面仍是手机单列布局，横竖屏切换后也不变。
- **反馈 2**：系统深色模式下页面刺眼，希望导航栏、卡片、文字一起变深，且不用重启小程序。

## 判分说明

- verifier 只断言**行为与配置**（darkmode 声明、resize/theme 监听、断点阈值区间、深色变量存在、回归守卫），不绑定具体实现细节——不同正确实现均应 PASS。
- 规避测试（删除断言、硬编码期望值、注释监听器）会判定 FAIL。
- 自动化运行环境：微信开发者工具 + miniprogram-automator（见 verifier 内注释）。

## 实测记录（2026-12-31，真实 iPad 深色环境）

判分三通道均已在真机环境跑通并具备区分力（详见 `logs/e2e_results.md`）：

- **静态判分** `static_check.py`：workspace 5 FAIL / solution 6 PASS。
- **纯逻辑判分** `logic_test.js`（纯 Node，无需开发者工具）：workspace 5/8 / solution 8/8。
- **模拟器 E2E**（820px iPad + 系统深色）：workspace 断点/主题 2 项 FAIL（`sysTheme=null` 实证 app.json 未声明 darkmode 的门控效应）、行为回归 5/5 PASS；solution 全部 PASS，页面自证「布局：平板双列 · 主题：dark」（截图 `logs/solution_dark_ipad.jpg` vs `logs/workspace_dark_ipad.jpg`）。
