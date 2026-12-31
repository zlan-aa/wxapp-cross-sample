/**
 * Automator end-to-end test for the todo cross-adaptation sample.
 * Requires: npm i miniprogram-automator, WeChat DevTools installed.
 *
 * Usage: node automator.test.js <projectDir> <screenshotPath>
 * Exit code 0 = all behavioural checks pass.
 */
const automator = require('miniprogram-automator');
const fs = require('fs');
const path = require('path');

const projectDir = process.argv[2];
const shotPath = process.argv[3] || 'screenshot.png';
if (!projectDir) {
  console.error('usage: node automator.test.js <projectDir> [screenshotPath]');
  process.exit(2);
}

const CLI = 'D:/微信web开发者工具/cli.bat';

function ok(name, cond, detail) {
  const mark = cond ? 'PASS' : 'FAIL';
  console.log('[' + mark + '] ' + name + (detail ? '  (' + detail + ')' : ''));
  if (!cond) process.exitCode = 1;
}

(async () => {
  console.log('== automator run ==');
  console.log('project:', projectDir);
  const mp = await automator.launch({ cliPath: CLI, projectPath: projectDir });
  try {
    const page = await mp.reLaunch('/pages/index/index');
    await page.waitFor(600);

    // 1) 接口联动：种子数据经模拟接口加载
    let data = await page.data();
    ok('seed todos loaded via store API', Array.isArray(data.todos) && data.todos.length === 3,
       'todos.length=' + (data.todos ? data.todos.length : 'undefined'));

    // 2) 既有功能：添加待办
    const input = await page.$('.composer-input');
    await input.input('自动化验证新增待办');
    const addBtn = await page.$('.composer-add');
    await addBtn.tap();
    await page.waitFor(400);
    data = await page.data();
    ok('add todo works', data.todos.length === 4, 'todos.length=' + data.todos.length);
    ok('draft cleared after add', data.draft === '', 'draft="' + data.draft + '"');

    // 3) 既有功能：切换完成状态
    const before = data.todos[0].done;
    const firstCheck = await page.$('.item-check');
    await firstCheck.tap();
    await page.waitFor(400);
    data = await page.data();
    ok('toggle done flips state', data.todos[0].done === !before,
       'done ' + before + ' -> ' + data.todos[0].done);

    // 4) 主题 / 断点状态记录（行为观察项）
    data = await page.data();
    console.log('[INFO] isTablet=' + data.isTablet + ' theme=' + data.theme);

    // 5) 页面结构渲染断言
    const items = await page.$$('.item');
    ok('list rendered with 4 items', items.length === 4, 'nodes=' + items.length);

    await mp.screenshot({ path: path.resolve(shotPath) });
    console.log('screenshot saved:', path.resolve(shotPath));
  } finally {
    await mp.close();
  }
  console.log('== done, exitcode=' + (process.exitCode || 0) + ' ==');
})().catch((e) => {
  console.error('[ERROR]', e && e.message ? e.message : e);
  process.exit(1);
});
