/**
 * Pure-Node logic verifier (no WeChat DevTools required).
 * Loads pages/index/index.js of a project with a wx/Page harness that
 * simulates the WeChat runtime, then asserts cross-adaptation behaviours.
 *
 * Platform rule simulated here (verified WeChat behaviour):
 *   getSystemInfoSync()/getAppBaseInfo() only expose `theme`
 *   when app.json declares "darkmode": true. Otherwise theme === undefined.
 *
 * Usage: node logic_test.js <projectDir>
 * Exit code 0 = all behavioural checks pass.
 */
const fs = require('fs');
const path = require('path');

const projectDir = path.resolve(process.argv[2] || '');
if (!projectDir || !fs.existsSync(path.join(projectDir, 'app.json'))) {
  console.error('usage: node logic_test.js <projectDir>');
  process.exit(2);
}

const appJson = JSON.parse(fs.readFileSync(path.join(projectDir, 'app.json'), 'utf-8'));
const darkmode = appJson.darkmode === true;
console.log('== logic test ==');
console.log('project:', projectDir);
console.log('app.json darkmode:', darkmode);

// ---- wx runtime stub ----
let windowWidth = 810;          // iPad portrait
let sysTheme = 'dark';
const resizeHandlers = [];
const themeHandlers = [];

global.wx = {
  getWindowInfo: () => ({ windowWidth: windowWidth }),
  getAppBaseInfo: () => ({ theme: darkmode ? sysTheme : undefined }),
  getSystemInfoSync: () => ({ windowWidth: windowWidth, theme: darkmode ? sysTheme : undefined }),
  onWindowResize: (f) => resizeHandlers.push(f),
  onThemeChange: (f) => themeHandlers.push(f),
  offWindowResize: (f) => { const i = resizeHandlers.indexOf(f); if (i >= 0) resizeHandlers.splice(i, 1); },
  offThemeChange: (f) => { const i = themeHandlers.indexOf(f); if (i >= 0) themeHandlers.splice(i, 1); },
};

let page = null;
global.Page = (cfg) => { page = cfg; };
require(path.join(projectDir, 'pages/index/index.js'));
global.Page = undefined;
if (!page) { console.error('[FAIL] page not registered'); process.exit(1); }
page.setData = (patch) => Object.assign(page.data, patch);

let failed = 0;
function ok(name, cond, detail) {
  const mark = cond ? 'PASS' : 'FAIL';
  console.log('[' + mark + '] ' + name + (detail !== undefined ? '  (' + detail + ')' : ''));
  if (!cond) failed++;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // A1 接口联动：种子数据加载
  page.onLoad();
  await wait(250);
  ok('A1 seed todos loaded via store API', page.data.todos.length === 3,
     'todos.length=' + page.data.todos.length);

  // A4 平板断点：810px（iPad 竖屏）应为平板布局
  ok('A4 tablet layout at 810px', page.data.isTablet === true,
     'isTablet=' + page.data.isTablet);

  // A5 布局随窗口尺寸实时重算（旋转/分屏）
  windowWidth = 400;
  resizeHandlers.forEach((f) => f());
  ok('A5a mobile layout at 400px after resize', page.data.isTablet === false,
     'isTablet=' + page.data.isTablet);
  windowWidth = 810;
  resizeHandlers.forEach((f) => f());
  ok('A5b tablet layout restored after resize back', page.data.isTablet === true,
     'isTablet=' + page.data.isTablet);

  // A6 深色主题跟随系统（依赖 app.json darkmode 声明）
  ok('A6a theme follows system dark', page.data.theme === 'dark',
     'theme=' + page.data.theme + (darkmode ? '' : '  <- darkmode not declared, theme never exposed'));
  sysTheme = 'light';
  themeHandlers.forEach((f) => f());
  ok('A6b theme follows system switch to light', page.data.theme === 'light',
     'theme=' + page.data.theme);

  // A2 既有功能：添加待办
  page.setData({ draft: '自动化验证待办' });
  page.onAdd();
  await wait(250);
  ok('A2 add todo works', page.data.todos.length === 4,
     'todos.length=' + page.data.todos.length);
  ok('A2b draft cleared after add', page.data.draft === '', 'draft="' + page.data.draft + '"');

  // A3 既有功能：勾选完成
  const before = page.data.todos[0].done;
  page.onToggle({ currentTarget: { dataset: { id: page.data.todos[0].id } } });
  await wait(250);
  ok('A3 toggle done flips state', page.data.todos[0].done === !before,
     'done ' + before + ' -> ' + page.data.todos[0].done);

  // A7 监听器清理
  page.onUnload();
  ok('A7 listeners cleaned on unload', resizeHandlers.length === 0 && themeHandlers.length === 0,
     'resize=' + resizeHandlers.length + ' theme=' + themeHandlers.length);

  console.log('== summary: ' + (8 - failed) + '/8 passed ==');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('[ERROR]', e && e.message ? e.message : e);
  process.exit(1);
});
