# wxapp-cross-sample

**评测题交付格式样例**（微信小程序 · 跨端适配类）：演示我们在 ClawHunt B5「出题」类任务中的标准交付结构——任务说明 + 初始 workspace（内置真实缺陷）+ 参考解 + verifier + 真实执行证据。

## 目录结构

```
task.md                     任务说明 + 验收标准表（AC-01~AC-05）+ 两轮用户反馈素材
workspace/                  初始工程：待办清单小程序，内置 2 处真实跨端缺陷
  ├─ app.json               缺陷 2 相关：未声明 darkmode → 主题永不跟随系统
  └─ pages/index/index.js   缺陷 1 相关：断点阈值 1024 且只判断一次 → 平板布局失效
solution/                   参考解：完整正确的适配实现（可对照 diff 查看）
verifier/
  ├─ static_check.py        行为级静态判分：python static_check.py --root workspace|solution
  └─ automator.test.js      真机模拟器端到端断言：node automator.test.js <projectDir> [shot.png]
logs/                       真实执行证据（本仓库样例制作过程中产生，非摆拍）
  ├─ staticcheck_workspace.txt   对缺陷工程运行 → 预期 FAIL
  ├─ staticcheck_solution.txt    对参考解运行   → 预期 PASS
  ├─ automator_solution.log      模拟器端到端运行日志（接口联动/添加/勾选断言）
  └─ automator_solution.png      模拟器截图
```

## 如何验证

```bash
# 静态判分：缺陷工程应 FAIL，参考解应 PASS
python verifier/static_check.py --root workspace
python verifier/static_check.py --root solution

# 模拟器端到端（需微信开发者工具 + npm i miniprogram-automator）
node verifier/automator.test.js ./solution logs/automator_solution.png
```

## 设计说明

- verifier 只断言行为与配置，不绑定实现细节：不同正确实现均应 PASS，规避测试（删断言/硬编码）FAIL。
- 两处缺陷均为真实场景缺陷（断点阈值错误 + 缺少 darkmode 声明），非人工构造的语法错误。
- 全部代码原创，MIT 许可（见 LICENSE）；不含任何真实生产数据、凭证或隐私。
