// 模拟后端接口：Promise + 延迟，用于验证页面与接口联动
const seed = [
  { id: 1, title: '核对平板布局断点', done: false },
  { id: 2, title: '检查深色主题对比度', done: true },
  { id: 3, title: '回归：既有待办功能', done: false },
];
let nextId = 4;

const latency = () => new Promise((resolve) => setTimeout(resolve, 120));

function listTodos() {
  return latency().then(() => seed.slice());
}

function addTodo(title) {
  seed.push({ id: nextId++, title: title, done: false });
  return latency().then(() => seed.slice());
}

function toggleTodo(id) {
  const t = seed.find(function (x) { return x.id === id; });
  if (t) { t.done = !t.done; }
  return latency().then(() => seed.slice());
}

module.exports = { listTodos: listTodos, addTodo: addTodo, toggleTodo: toggleTodo };
