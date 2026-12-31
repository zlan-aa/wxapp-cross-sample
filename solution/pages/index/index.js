const store = require('../../utils/store.js');

Page({
  data: { todos: [], draft: '', isTablet: false, theme: 'light', loading: false },

  onLoad: function () {
    // 适配 1：断点阈值 768，并监听窗口尺寸变化（旋转 / 分屏 / 拖拽）实时重算
    this.readLayout = function () {
      const info = wx.getWindowInfo();
      this.setData({ isTablet: info.windowWidth >= 768 });
    }.bind(this);
    this.readLayout();
    wx.onWindowResize(this.readLayout);

    // 适配 2：app.json 已声明 darkmode，theme 字段生效；再监听系统主题切换实时跟随
    this.readTheme = function () {
      const base = wx.getAppBaseInfo();
      this.setData({ theme: base.theme || 'light' });
    }.bind(this);
    this.readTheme();
    wx.onThemeChange(this.readTheme);

    this.fetchTodos();
  },

  onUnload: function () {
    wx.offWindowResize(this.readLayout);
    wx.offThemeChange(this.readTheme);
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
