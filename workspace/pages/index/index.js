const store = require('../../utils/store.js');

Page({
  data: { todos: [], draft: '', isTablet: false, theme: 'light', loading: false },

  onLoad: function () {
    // 缺陷 1（断点失效）：阈值误写成 1024，且只在启动时判断一次。
    // 平板（768~1024px，如 iPad 竖屏 810px）永远拿不到平板双列布局，
    // 旋转 / 分屏 / 拖拽窗口后也不会重新计算。
    const info = wx.getSystemInfoSync();
    this.setData({ isTablet: info.windowWidth > 1024 });

    // 缺陷 2（主题不跟随系统）：这里读取了 theme，但 app.json 未声明
    // "darkmode": true，theme 恒为 undefined —— 页面永远停留在浅色。
    const theme = wx.getSystemInfoSync().theme || 'light';
    this.setData({ theme: theme });

    this.fetchTodos();
  },

  onUnload: function () {
    // 没有注册任何监听，也就谈不上清理（与缺陷 1/2 相关）
  },

  fetchTodos: function () {
    this.setData({ loading: true });
    store.listTodos().then(function (todos) {
      this.setData({ todos: todos, loading: false });
    }.bind(this));
  },

  onInput: function (e) { this.setData({ draft: e.detail.value }); },

  onAdd: function () {
    const title = (this.data.draft || '').trim();
    if (!title) { return; }
    store.addTodo(title).then(function (todos) {
      this.setData({ todos: todos, draft: '' });
    }.bind(this));
  },

  onToggle: function (e) {
    const id = Number(e.currentTarget.dataset.id);
    store.toggleTodo(id).then(function (todos) {
      this.setData({ todos: todos });
    }.bind(this));
  },
});
