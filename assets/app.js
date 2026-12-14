// 站点以普通脚本加载知识点，保证本地双击也可用。
(() => {
  'use strict';
  const data = window.politicsTimeline;
  if (!data) {
    document.getElementById('timelineApp').textContent =
      '未找到时间线数据，请解压整个仓库后再打开 index.html。';
    return;
  }
  const marksKey = 'politics-review:marks:v1';
  const { chapters, items, topics, exams, refs, video } = data;
  const $ = (s, p = document) => p.querySelector(s),
    all = (s, p = document) => [...p.querySelectorAll(s)];
  const icons = {
    search: '<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m11 5-7 7 7 7M4 12h16"/>',
    book: '<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z"/>',
    tick: '<path d="m5 12 4 4L19 6"/>',
    flag: '<path d="M5 21V4c5-4 8 4 15 0v10c-6 4-10-4-15 0"/>',
    join: '<circle cx="6" cy="5" r="2.25"/><circle cx="6" cy="19" r="2.25"/><path d="M6 7.5v9M6 14c0-6 10 0 12-7m-4 0 4-2 2 4"/>',
    clip: '<path d="M8 4h9m-13 6h16m-16 5h10M4 20h6M5 4h.1"/><path d="M18 14v7l5-3.5z"/>',
    loop: '<path d="M8 7h9a4 4 0 1 1 0 8h-1M5 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM3 15h10m-4-4 4 4-4 4"/>',
    play: '<path d="M6 4v16l13-8Z"/>',
    up: '<path d="M12 20V4m-7 7 7-7 7 7"/>',
  };
  const svg = (type, w = 18, fill = false) =>
    `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="${fill ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round">${icons[type]}</svg>`;
  const logo =
    '<svg aria-hidden="true" width="39" height="40" viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="10" fill="#215bbe"/><path d="M12 11v18m7-18h10m-10 9h7m-7 9h9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="11" r="2.4" fill="#fff"/><circle cx="12" cy="20" r="3.2" fill="#ffe17a"/><circle cx="12" cy="29" r="2.4" fill="#fff"/></svg>';
  const esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const fmt = (s) =>
    esc(s)
      .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
      .replace(/~([^~]+)~/g, '<span class="warn">$1</span>')
      .replace(/→/g, '<span class="arrow">→</span>');
  const ext = (u, label) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const stamp = (t) => new Date(t * 1000).toISOString().slice(11, 19).replace(/^00:/, '');
  function source(v) {
    if (/^[km]/.test(v)) {
      const t = Number(v.slice(1)),
        k = v[0];
      return ext(
        'https://www.bilibili.com/video/' + video[k] + '/?p=1&t=' + t,
        svg('play', 13) + (k === 'k' ? '知识点 ' : '解题方法 ') + stamp(t),
      );
    }
    return ext(refs[v][1], esc(refs[v][0].split(' · ')[0]) + ' ↗');
  }
  function loadMarks() {
    try {
      let v = JSON.parse(localStorage.getItem(marksKey));
      if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    } catch {}
    return {};
  }
  let marks = loadMarks(),
    view = 'main',
    focus = false,
    range = -1,
    query = '',
    active = 0,
    menu = false,
    serial = 0;
  const saved = (id) => !!marks[id];
  function detail(e, entry) {
    const x = entry.explain || e.b,
      y = entry.tip || e.h;
    const themes = e.chains.filter((i) => i !== view);
    const backToTime = e.main && (view !== 'main' || !!query || range !== -1);
    const trails =
      (backToTime ? '<button data-jump="' + e.id + '">' + svg('left', 15) + '回到主线</button>' : '') +
      themes.map((i) => '<button data-chain="' + i + '">' + topics[i].label + ' ↗</button>').join('');
    const more = trails ? '<div class="trails">' + trails + '</div>' : '';
    const qs = entry.q || e.q || [],
      v = entry.v || e.v || [],
      links = entry.t || e.t || [];
    return `${x ? '<p class="reason"><em>帮助理解</em>' + fmt(x) + '</p>' : ''}${y ? '<p><em>辨析</em>' + fmt(y) + '</p>' : ''}${qs.map((n) => '<p><em>' + n.replace('-', ' 年第 ') + ' 题</em>' + fmt(exams[n]) + '</p>').join('')}${links.length ? '<div class="rel">串记 ' + links.map((n) => '<button data-jump="' + n + '">' + items[n].y + ' ' + items[n].title + '</button>').join('') + '</div>' : ''}${more}${v.length ? '<div class="refs">' + v.map(source).join('') + '</div>' : ''}`;
  }
  function line(entry) {
    const e = items[entry.id],
      key = ++serial;
    const txt = entry.m || e.m;
    const priority = entry.s ?? e.s;
    const open = !!entry.open;
    return `<div class="item${priority ? ' must' : ''}" data-id="${e.id}"><div class="line"><button class="words" aria-expanded="${open}" aria-controls="note${key}">${fmt(txt)}&#8288;<span class="last">${svg('down', 16)}</span></button><button aria-label="${saved(e.id) ? '取消标记' : '我没记住'} · ${esc(e.title)}" title="${saved(e.id) ? '取消标记' : '我没记住'}" class="bookmark" aria-pressed="${saved(e.id)}">${svg('book', 17, saved(e.id))}</button></div><div id="note${key}" class="note" ${open ? '' : 'hidden'}>${detail(e, entry)}</div></div>`;
  }
  function graph(list, double = false) {
    let rs = [];
    for (let u of list) {
      let e = items[u.id],
        stamp = u.y || e.y,
        r = rs.at(-1);
      if (!r || r.y !== stamp) {
        r = { y: stamp, left: [], right: [] };
        rs.push(r);
      }
      r[double && e.side === 2 ? 'right' : 'left'].push(u);
    }
    return (
      (double
        ? '<div class="hdrow"><span></span><h3>' +
          svg('flag') +
          '革命道路与长征</h3><h3 class="alt">' +
          svg('join') +
          '抗战与抗日民族统一战线</h3></div>'
        : '') +
      '<div class="rows">' +
      rs
        .map(
          (r) =>
            `<div class="yrrow${double ? ' double' : ''}"><div class="stamp">${r.y}</div><div class="path${r.left.length > 1 ? ' multi' : ''}">${r.left.map(line).join('')}</div>${double ? '<div class="path alt' + (r.right.length > 1 ? ' multi' : '') + '">' + r.right.map(line).join('') + '</div>' : ''}</div>`,
        )
        .join('') +
      '</div>'
    );
  }
  function section(meta, entries, num, dual = false) {
    if (!entries.length) return '';
    return `<article id="chapter${num}" class="chapter" data-num="${num}"><div class="mast"><span class="period">${meta.y}</span>${meta.flag ? '<span class="flag">' + meta.flag + '</span>' : ''}</div><h2>${meta.title}</h2>${meta.why ? '<p class="bridge">' + meta.why + '</p>' : ''}${graph(entries, dual)}${meta.summary ? '<div class="recite"><div class="label">' + svg('loop', 20) + '连起来背</div><div class="verse">' + meta.summary.split('/').map(fmt).join('<br>') + '</div></div>' : ''}</article>`;
  }
  function nav() {
    $('#byTime').setAttribute('aria-pressed', !menu);
    $('#byTopic').setAttribute('aria-pressed', menu);
    $('#nav').className = menu ? 'topicnav' : '';
    $('#nav').innerHTML = menu
      ? topics
          .map(
            (t, i) =>
              `<button class="navlink" data-topic="${i}" aria-current="${view === i}"><span class="index">${String(i + 1).padStart(2, '0')}</span>${t.label}</button>`,
          )
          .join('')
      : chapters
          .map(
            (t, i) =>
              `<button class="navlink" data-chap="${i}" aria-current="${active === i && view === 'main' && !query}"><span class="span">${t.y}</span>${t.label}</button>`,
          )
          .join('');
    $('#collection').setAttribute('aria-current', view === 'marked');
    $('#howmany').textContent = Object.keys(items).filter(saved).length;
  }
  function base() {
    return `<div id="rail"><button class="logotype" title="回到时间线开头" data-home>${logo}<span><strong>历史时间线</strong><small>2027 考研政治</small></span></button><div class="tabs"><button id="byTime">历史时期</button><button id="byTopic">专题串记</button></div><nav id="nav" aria-label="章节导航"></nav><div class="bottom"><div class="legend"><span></span>黄色划线为重点</div><button id="collection">${svg('book')}我没记住<span id="howmany"></span></button></div></div>
 <div id="desk"><div class="sheet"><div id="tools"><label id="searchbox">${svg('search', 19)}<input id="query" autocomplete="off" type="search" aria-label="搜索时间线" placeholder="搜索年份、人物、会议、著作…"><kbd>/</kbd></label><select id="range" aria-label="按时期筛选"><option value="-1">全部时期</option>${chapters.map((g, i) => '<option value="' + i + '">' + g.y + ' ' + g.label + '</option>').join('')}</select><div class="toggle"><button id="full" aria-pressed="${!focus}">完整时间线</button><button id="only" aria-pressed="${focus}">只看重点</button></div></div><div id="info" hidden></div><main id="study"></main>
 <footer><div>${ext('https://www.bilibili.com/video/' + video.k, '一页纸 · 知识点 ↗')}${ext('https://www.bilibili.com/video/' + video.m, '一页纸 · 解题方法 ↗')}<button data-top>${svg('up', 16)}回到顶部</button></div>视频与原文需联网。题目按历年真题归纳，点击正文查看考法与答案。<br>黄色划线提示优先记忆的词。周年按 2026 年计算，仅作复习提示。</footer></div></div><div role="status" id="hint" hidden></div>`;
  }
  function start(host) {
    const study = $('#study', host),
      info = $('#info', host),
      input = $('#query', host),
      select = $('#range', host),
      hint = $('#hint', host);
    const values = Object.values(items),
      main = values.filter((e) => e.main);
    const idEl = (id) => $('.item[data-id="' + id + '"]', study);
    const y0 = (y) => (y === '抗战时期' ? 1937 : parseInt(y));
    const norm = (s) =>
      s
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[\s·“”《》〈〉？！。？，,、.·?！!:*~—\-（）「」()]/g, '')
        .replace(/中共中央|中国共产党|党的/g, '中共');
    const yrMatch = (y, n) => {
      if (y === '抗战时期') return false;
      const [a, b] = y.split('—');
      let start = parseInt(a),
        end = b ? parseInt(b.length === 2 ? a.slice(0, 2) + b : b) : start;
      return n >= start && n <= end;
    };
    const perGroup = chapters.map((c, i) => main.filter((e) => e.g === i));
    // 交错年份按事件补齐，完整主线不重复。时期筛选也保留同年的另一条线。
    const overlap = {
      2: ['parallel', 'march', 'zun', 'wuqi', 'wa', 'finish', 'two'],
      4: ['july', 'luo', 'front'],
      6: ['prc', 'ten', 'eight', 'done'],
      7: ['truth'],
      8: ['era'],
    };
    const inPeriod = (e) => range < 0 || e.g === range || !!overlap[range]?.includes(e.id);
    const nicks = {
      孙中山先生: 0,
      中山先生: 0,
      长征: 1,
      红军长征: 1,
      土地改革线: 2,
      土地: 2,
      会议: 3,
      毛泽东著作: 4,
      著作: 4,
      思想路线: 4,
      改革: 5,
      政权: 7,
      历史决议: 8,
      主要矛盾: 9,
    };
    topics.forEach((t, i) => (nicks[t.label] = i));
    const topicOf = () => (Object.hasOwn(nicks, query) ? nicks[query] : -1);
    function search(t) {
      let year = t.match(/^(\d{4})年?$/);
      if (year) {
        const n = Number(year[1]);
        let match = values.filter((e) => yrMatch(e.y, n));
        if (!match.length)
          match = values.filter(
            (e) => e.alias.split(' ').includes(year[1]) || e.b.includes(year[1] + '年'),
          );
        return match;
      }
      let key = norm(t),
        keys = t.split(/\s+/).map(norm);
      if (!key) return [];
      const locate = (e) => norm(e.title + ' ' + e.alias + ' ' + e.m);
      const stem = values.filter((e) => keys.every((p) => locate(e).includes(p)));
      if (stem.length) return stem;
      return values.filter((e) =>
        keys.every((p) => norm(e.b + ' ' + e.h + ' ' + e.q.map((n) => exams[n]).join(' ')).includes(p)),
      );
    }
    let restore = [],
      timer,
      frame = 0,
      volatile = false;
    const bar = () =>
      $('#tools').offsetHeight +
      (info.classList.contains('tracking') && !info.hidden ? info.offsetHeight : 0);
    const opened = () =>
      all('.words[aria-expanded=true]', study).map((n) => n.closest('.item').dataset.id);
    function notify(text) {
      clearTimeout(timer);
      hint.textContent = text;
      hint.hidden = false;
      timer = setTimeout(() => (hint.hidden = true), 1600);
    }
    function keep() {
      restore.push({ view, query, range, focus, menu, active, open: opened(), pos: scrollY });
      if (restore.length > 16) restore.shift();
    }
    function back() {
      const last = restore.pop();
      if (!last) return;
      ({ view, query, range, focus, menu, active } = last);
      draw(last.open);
      scrollTo(0, last.pos);
    }
    function toggle(node, open) {
      const b = $('.words', node);
      b.setAttribute('aria-expanded', open);
      $('.note', node).hidden = !open;
    }
    function draw(open = []) {
      serial = 0;
      nav();
      if (input.value.trim() !== query) input.value = query;
      select.value = String(range);
      $('#full').setAttribute('aria-pressed', !focus);
      $('#only').setAttribute('aria-pressed', focus);
      let text = '',
        desc = '',
        number = 0,
        hidden = 0;
      const subset = (list, theme = false) =>
        list
          .filter((row) => {
            let e = items[row.id];
            if (!inPeriod(e)) return false;
            if (focus && !(row.s ?? e.s)) {
              hidden++;
              return false;
            }
            return true;
          })
          .map((r) => {
            const e = items[r.id];
            number++;
            if (!theme && focus && e.short) return { id: e.id, m: e.short };
            return r;
          });
      let ti = query ? topicOf() : typeof view === 'number' ? view : -1;
      if (ti >= 0) {
        const t = topics[ti],
          rows = subset(t.entries, true);
        text = section(range < 0 ? t : { ...t, summary: '', why: '' }, rows, 'T' + ti, ti === 1);
        if (query) desc = '专题 · ' + t.label;
        if (range >= 0) desc = t.label + ' · ' + chapters[range].label;
      } else if (view === 'marked' || query) {
        const collection = !query && view === 'marked';
        const rows = subset(
          (collection ? values.filter((e) => saved(e.id)) : search(query)).sort(
            (a, b) => y0(a.y) - y0(b.y),
          ),
        );
        const title = collection ? '我没记住' : '“' + esc(query) + '”';
        if (rows.length)
          text = section(
            { y: (collection ? '已标记' : '搜索结果') + ' · ' + rows.length + ' 条', title },
            rows,
            'Q',
          );
        desc = collection ? '标记保存在当前浏览器' : '在全部时间线中查找';
      } else {
        if (range >= 0) {
          const rows = main.filter(inPeriod).sort((a, b) => a.g - b.g);
          text = section(chapters[range], subset(rows), range, range === 3);
        } else text = chapters.map((c, i) => section(c, subset(perGroup[i]), i, i === 3)).join('');
      }
      let empty = !number;
      if (empty) {
        const noMarks = view === 'marked' && !values.some((e) => saved(e.id));
        text =
          '<div class="empty">' +
          (noMarks ? '还没有标记。' : hidden ? '符合条件的内容在完整时间线里。' : '没有匹配的内容。') +
          '<p class="sub">' +
          (noMarks
            ? '点年份右侧的书签，把想再背的那一条留在这里。'
            : hidden
              ? '切换到完整时间线，可保留这次查找。'
              : '可试试“遵义会议”“本本主义”或“1992”。') +
          '</p><button ' +
          (hidden && !noMarks
            ? 'data-all>查看完整内容'
            : range >= 0
              ? 'data-widen>查看全部时期'
              : 'data-home>回到时间线') +
          '</button></div>';
      }
      if (hidden && query && number) desc += '，另有 ' + hidden + ' 条在完整时间线中';
      info.hidden = !restore.length && !desc;
      info.classList.toggle('tracking', restore.length > 0);
      info.innerHTML =
        (restore.length
          ? '<button class="back" data-back>' + svg('left', 16) + '返回刚才的位置</button>'
          : '') +
        '<span>' +
        esc(desc) +
        '</span>' +
        (desc ? '<button data-home>回到时间线</button>' : '');
      study.innerHTML = text;
      for (const id of open) {
        const el = idEl(id);
        if (el) toggle(el, true);
      }
      sync();
    }
    function sync() {
      if (view !== 'main' || query) return;
      let current = range >= 0 ? range : 0;
      const cut = bar() + Math.min(136, innerHeight * 0.27);
      for (const c of all('article', study)) {
        if (c.getBoundingClientRect().top > cut) break;
        current = Number(c.dataset.num);
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3 && range < 0)
        current = chapters.length - 1;
      active = current;
      for (const n of all('[data-chap]', host))
        n.setAttribute('aria-current', Number(n.dataset.chap) === active);
    }
    function topAt(el, gap = 15) {
      if (el) scrollTo(0, Math.max(0, scrollY + el.getBoundingClientRect().top - bar() - gap));
      sync();
    }
    function reset(target = 'main', which = -1) {
      view = target;
      menu = typeof target === 'number';
      query = '';
      range = which;
      restore = [];
      active = which >= 0 ? which : 0;
    }
    function go(v = 'main') {
      reset(v);
      draw();
      scrollTo(0, 0);
      sync();
    }
    function visit(id, ti = -1, initial = false) {
      const e = items[id];
      if (!e) return;
      if (!initial) keep();
      view = ti >= 0 ? ti : e.main ? 'main' : e.chains[0];
      menu = typeof view === 'number';
      range = -1;
      query = '';
      focus = false;
      draw([id]);
      const el = idEl(id);
      if (!el) return;
      el.classList.add('arrived');
      if (ti >= 0 && el.getBoundingClientRect().top + scrollY < innerHeight * 0.55) scrollTo(0, 0);
      else topAt(el, Math.min(115, innerHeight * 0.13));
    }
    function setFocus(f) {
      if (focus === f) return;
      const before = bar(),
        seen = all('.item', study).filter((n) => !f || n.classList.contains('must'));
      const node = seen.find((n) => n.getBoundingClientRect().bottom > before + 10) || seen.at(-1);
      const first = all('article', study).find(
        (el) => Math.abs(el.getBoundingClientRect().top - before) < 5,
      );
      const y = node?.getBoundingClientRect().top,
        atStart = scrollY < 5;
      focus = f;
      draw(opened());
      const found = node && idEl(node.dataset.id);
      if (first && $('#' + first.id, study)) topAt($('#' + first.id, study), 0);
      else if (found && !atStart) topAt(found, Math.max(8, Math.min(y - before, 160)));
      else scrollTo(0, 0);
      sync();
    }
    function searchInput() {
      query = input.value.trim();
      view = 'main';
      menu = false;
      range = -1;
      restore = [];
      focus = false;
      draw();
      scrollTo(0, 0);
      sync();
    }
    function flag(el) {
      const id = el.closest('.item').dataset.id;
      if (!volatile) marks = loadMarks();
      marks[id] = !saved(id);
      try {
        localStorage.setItem(marksKey, JSON.stringify(marks));
        volatile = false;
      } catch {
        volatile = true;
      }
      if (view === 'marked') {
        draw(opened());
        sync();
      } else {
        el.setAttribute('aria-pressed', saved(id));
        el.title = saved(id) ? '取消标记' : '我没记住';
        el.setAttribute('aria-label', el.title + ' · ' + items[id].title);
        el.innerHTML = svg('book', 17, saved(id));
        nav();
      }
      notify(
        volatile ? '浏览器未允许保存，标记仅本次有效' : saved(id) ? '已加入「我没记住」' : '已取消标记',
      );
    }
    host.addEventListener('click', (event) => {
      const b = event.target.closest('button');
      if (!b) return;
      const attr = b.dataset;
      if (b.classList.contains('words')) {
        toggle(b.closest('.item'), b.getAttribute('aria-expanded') !== 'true');
        return;
      }
      if (b.classList.contains('bookmark')) {
        flag(b);
        return;
      }
      if ('home' in attr) {
        reset();
        focus = false;
        draw();
        scrollTo(0, 0);
        sync();
        return;
      }
      if ('top' in attr) {
        scrollTo(0, 0);
        return;
      }
      if ('back' in attr) {
        back();
        return;
      }
      if ('widen' in attr) {
        range = -1;
        draw();
        scrollTo(0, 0);
        return;
      }
      if (attr.jump) {
        visit(attr.jump);
        return;
      }
      if ('chain' in attr) {
        visit(b.closest('.item').dataset.id, +attr.chain);
        return;
      }
      if ('chap' in attr) {
        const n = +attr.chap;
        if (query || view !== 'main' || range !== -1 || restore.length) {
          reset();
          draw();
        }
        topAt($('#chapter' + n, study), 0);
        return;
      }
      if ('topic' in attr) {
        go(+attr.topic);
        return;
      }
      if (b.id === 'only' || b.id === 'full' || 'all' in attr) {
        setFocus(b.id === 'only');
        return;
      }
      if (b.id === 'collection') {
        if (view === 'marked') {
          go();
          return;
        }
        focus = false;
        go('marked');
        return;
      }
      if (b.id === 'byTopic') {
        if (!menu || view === 'marked') go(0);
        return;
      }
      if (b.id === 'byTime') {
        go();
        return;
      }
    });
    input.addEventListener('input', (ev) => {
      if (!ev.isComposing) searchInput();
    });
    input.addEventListener('compositionend', searchInput);
    select.addEventListener('change', () => {
      range = Number(select.value);
      restore = [];
      draw();
      scrollTo(0, 0);
      sync();
    });
    window.addEventListener(
      'scroll',
      () => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          sync();
        });
      },
      { passive: true },
    );
    window.addEventListener('keydown', (ev) => {
      if (ev.key === '/' && !ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.target !== input) {
        ev.preventDefault();
        input.focus();
        input.select();
      }
      if (ev.key === 'Escape') {
        if (ev.target === input && query) {
          ev.preventDefault();
          input.value = '';
          searchInput();
        } else if (restore.length) back();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e.key === marksKey) {
        marks = loadMarks();
        draw(opened());
      }
    });
    function anchor() {
      const address = location.hash.slice(1);
      if (address === 'focus') {
        reset();
        focus = true;
        draw();
        scrollTo(0, 0);
        return;
      }
      if (address === 'timeline' || !address) {
        reset();
        focus = false;
        draw();
        scrollTo(0, 0);
        return;
      }
      const route = /^topic-(\d+)$/.exec(address);
      if (route && topics[Number(route[1]) - 1]) {
        focus = false;
        go(Number(route[1]) - 1);
        return;
      }
      const chapter = /^period-(\d+)$/.exec(address);
      if (chapter && chapters[Number(chapter[1]) - 1]) {
        reset();
        focus = false;
        draw();
        topAt($('#chapter' + (Number(chapter[1]) - 1), study), 0);
        return;
      }
      if (Object.hasOwn(items, address)) visit(address, -1, true);
      else if (/^g[0-8]$/.test(address)) {
        reset();
        draw();
        topAt($('#chapter' + (+address.slice(1) + Number(+address.slice(1) > 6)), study), 0);
      }
    }
    draw();
    if (location.hash) anchor();
    window.addEventListener('hashchange', anchor);
  }

  const host = document.getElementById('timelineApp');

  host.innerHTML = base();
  start(host);
})();
