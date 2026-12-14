// 验证主线、重点视图、专题、真题和来源的引用关系。仅使用 Node.js 内置模块。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const raw = read('data/timeline.js');
const { chapters, topics, items, exams, refs, video } = JSON.parse(
  raw.split('window.politicsTimeline = ')[1].trim().replace(/;$/, ''),
);
const main = Object.values(items).filter((e) => e.main);
const focus = main.filter((e) => e.s);
const allQuestions = new Set();
const mainKeys = new Set(main.map((e) => e.id));
const counts = (entries) => entries.map((e) => e.id);
const focusIDs = counts(focus);

assert.equal(chapters.length, 10);
assert.equal(main.length, 84);
assert.equal(focus.length, 53);
assert.equal(topics.length, 10);
assert.equal(Object.keys(exams).length, 46);

for (const [index, chapter] of chapters.entries()) {
  assert.ok(chapter.summary && chapter.title, chapter.label);
  assert.ok(
    focus.some((e) => e.g === index),
    chapter.label + ' 缺少重点',
  );
}
function checkSource(source) {
  const timestamp = /^([km])(\d+)$/.exec(source);
  if (timestamp) {
    const [, key, seconds] = timestamp;
    assert.match(video[key], /^BV\w+$/);
    assert.ok(Number(seconds) < (key === 'k' ? 9282 : 10478), source);
  } else {
    assert.ok(refs[source], '缺少来源 ' + source);
    assert.equal(new URL(refs[source][1]).protocol, 'https:');
  }
}
for (const [id, row] of Object.entries(items)) {
  assert.equal(id, row.id);
  assert.ok(chapters[row.g] && row.title && row.b && row.h && row.m, id + ' 字段缺失');
  for (const other of row.t) assert.ok(items[other], '跳转目标失效 ' + other);
  for (const question of row.q) {
    assert.ok(exams[question]?.includes('→'), '缺少题目或答案 ' + question);
    allQuestions.add(question);
  }
  row.v.forEach(checkSource);
  for (const topic of row.chains) {
    assert.ok(
      topics[topic]?.entries.some((e) => e.id === id),
      id + ' 专题关联错误',
    );
  }
  assert.ok(mainKeys.has(id) || row.chains.length, '无法访问 ' + id);
}
assert.equal(allQuestions.size, Object.keys(exams).length);
for (const [index, topic] of topics.entries()) {
  assert.equal(new Set(counts(topic.entries)).size, topic.entries.length, topic.label);
  for (const row of topic.entries) {
    assert.ok(items[row.id]?.chains.includes(index), topic.label + ' ' + row.id);
    row.v?.forEach(checkSource);
  }
}
for (const group of [
  ['march', 'zun', 'wuqi', 'finish'],
  ['wa', 'xian', 'front'],
  ['goods', 'south', 'market', 'frame', 'deep', 'again'],
  ['first', 'res', 'cent'],
]) {
  const positions = group.map((key) => focusIDs.indexOf(key));
  assert.ok(
    positions.every((n, i) => n >= 0 && (!i || n > positions[i - 1])),
    group.join(' → '),
  );
}
const topicRows = (name) => topics.find((entry) => entry.label === name).entries;
assert.deepEqual(counts(topicRows('三次历史决议').filter((e) => e.s)), ['first', 'res', 'cent']);
assert.ok(!topicRows('土地政策').some((e) => ['yang', 'law', 'sep'].includes(e.id)));
assert.equal(items.start15.y, '2026');
assert.equal(items.zun.side, 1);
assert.equal(items.wa.side, 2);
assert.ok(!raw.includes('vd_source='));
console.log('通过。已检查 84 条主线、53 条重点、10 条专题、46 道真题和相关来源。');
