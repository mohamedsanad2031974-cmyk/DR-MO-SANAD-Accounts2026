/* سند v213 — إضافات
   1) شاشة «تسجيل حركة جديدة»: إخفاء «تكرار» + جعل «الوصف» قائمة اختيار مثل الفئة
   2) تقارير وتحليلات لكل نشاط (مشروع): مؤشرات، قائمة دخل، اتجاه شهري، فئات، بنود، أيام الأسبوع، مقارنة بالفترة السابقة
   كل شيء يعمل محليًا بدون إنترنت. */
(function () {
'use strict';
if (window.__sanadExtras) return;
window.__sanadExtras = 1;

var MON = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var DAY = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var ALL = '__all__';

/* ───────── أدوات ───────── */
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function st() { return window.S || { txs: [], projects: [], categories: [] }; }
function r2(n) { return Math.round((+n || 0) * 100) / 100; }
function fmt(n) { var v = +n; if (!isFinite(v)) return '0'; return Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
function sg(n) { n = r2(n); return (n < 0 ? '-' : '') + fmt(n); }
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function todayStr() { return ymd(new Date()); }
function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function monthStart(s) { return s.substring(0, 7) + '-01'; }
function monthEnd(s) { var p = s.split('-'); return ymd(new Date(+p[0], +p[1], 0)); }
function addMonths(s, n) {
  var p = s.split('-'), dt = new Date(+p[0], +p[1] - 1 + n, 1);
  var last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  return ymd(new Date(dt.getFullYear(), dt.getMonth(), Math.min(+p[2], last)));
}
function mLabel(k) { var p = k.split('-'); return (MON[+p[1] - 1] || p[1]) + ' ' + p[0]; }
function toast(m, t, ms) { try { if (typeof window.showToast === 'function') window.showToast(m, t || 'info', ms); } catch (e) { } }
function pctChg(cur, prev) { return prev ? (cur - prev) / Math.abs(prev) * 100 : null; }
function pctTxt(v) { return v === null ? '—' : (v >= 0 ? '+' : '') + (Math.round(v * 10) / 10) + '%'; }

/* ═════════════════════════════════════════════════════════════
   1) شاشة تسجيل الحركة
   ═════════════════════════════════════════════════════════════ */
var NEW = '__new__';

function descOptions() {
  var proj = ($('txProject') || {}).value, cat = ($('txCategory') || {}).value, map = {};
  (st().txs || []).forEach(function (t) {
    var d = ((t && t.desc) || '').trim(); if (!d) return;
    var o = map[d] || (map[d] = { d: d, n: 0, last: '', pj: 0, ct: 0 });
    o.n++; if ((t.date || '') > o.last) o.last = t.date || '';
    if (proj && t.project === proj) o.pj++;
    if (cat && t.category === cat) o.ct++;
  });
  return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
    return (b.ct - a.ct) || (b.pj - a.pj) || (b.n - a.n) || (a.last < b.last ? 1 : -1);
  }).slice(0, 200).map(function (o) { return o.d; });
}

function fillDesc(current) {
  var sel = $('txDescSel'), inp = $('txDesc'); if (!sel || !inp) return;
  var keepNew = sel.value === NEW && current === inp.value && current !== '';
  var list = descOptions();
  if (current && list.indexOf(current) < 0) list.unshift(current);
  sel.innerHTML = '<option value="">بدون وصف</option><option value="' + NEW + '">✍️ وصف جديد…</option>'
    + list.map(function (d) { return '<option value="' + esc(d) + '">' + esc(d) + '</option>'; }).join('');
  if (keepNew) { sel.value = NEW; inp.style.display = ''; }
  else { sel.value = current || ''; inp.style.display = 'none'; }
}

function onOpen() {
  var inp = $('txDesc'); if (!inp) return;
  var id = ($('editId') || {}).value, isNew = !id || id === '-1';
  var row = $('txRecurringRow'); if (row) row.style.display = isNew ? 'none' : '';
  if (isNew) { var r = $('txRecurring'); if (r) r.value = ''; }
  var sel = $('txDescSel'); if (sel) sel.value = '';
  fillDesc(inp.value || '');
}

function initTx() {
  var modal = $('txModal'), inp = $('txDesc');
  if (!modal || !inp || modal._sx) return; modal._sx = 1;
  var sel = document.createElement('select');
  sel.id = 'txDescSel'; sel.className = 'inp'; sel.setAttribute('aria-label', 'الوصف');
  inp.parentNode.insertBefore(sel, inp);
  inp.style.display = 'none'; inp.style.marginTop = '8px';
  sel.addEventListener('change', function () {
    if (sel.value === NEW) { inp.style.display = ''; inp.value = ''; setTimeout(function () { try { inp.focus(); } catch (e) { } }, 30); }
    else { inp.style.display = 'none'; inp.value = sel.value; }
  });
  var refresh = function () { setTimeout(function () { fillDesc(inp.value || ''); }, 0); };
  ['txProject', 'txCategory'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('change', refresh); });
  var was = modal.classList.contains('on');
  new MutationObserver(function () {
    var on = modal.classList.contains('on');
    if (on && !was) onOpen();
    was = on;
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  if (was) onOpen();
}

/* ═════════════════════════════════════════════════════════════
   2) تقارير الأنشطة
   ═════════════════════════════════════════════════════════════ */
var PERIODS = [['m', 'هذا الشهر'], ['pm', 'الشهر الماضي'], ['3m', '3 شهور'], ['y', 'هذه السنة'], ['all', 'الكل']];
var ST = { proj: ALL, per: 'm' };

function range(key, now) {
  var t = now || todayStr(), from, to, pf = null, pt = null, label;
  if (key === 'm') { from = monthStart(t); to = t; pf = addMonths(from, -1); pt = addMonths(t, -1); label = mLabel(t); }
  else if (key === 'pm') { from = addMonths(monthStart(t), -1); to = monthEnd(from); pf = addMonths(from, -1); pt = monthEnd(pf); label = mLabel(from); }
  else if (key === '3m') { from = addMonths(monthStart(t), -2); to = t; pf = addMonths(from, -3); pt = addMonths(t, -3); label = 'آخر 3 شهور'; }
  else if (key === 'y') { from = t.substring(0, 4) + '-01-01'; to = t; pf = addMonths(from, -12); pt = addMonths(t, -12); label = 'سنة ' + t.substring(0, 4); }
  else { from = '0000-01-01'; to = '9999-12-31'; label = 'كل الفترات'; }
  return { key: key, from: from, to: to, pf: pf, pt: pt, label: label };
}

function actList(name) {
  return (st().txs || []).filter(function (t) {
    return t && t.date && isFinite(+t.amount) && !t.isOpening && (name === ALL || t.project === name);
  });
}
function between(list, f, t) { return list.filter(function (x) { return x.date >= f && x.date <= t; }); }

/* قائمة الدخل: نفس محرك التقارير المحاسبية (Acct) إن وُجد */
function stmt(list) {
  var A = window._acct;
  if (A && typeof A.statement === 'function') {
    try { var s = A.statement(list); if (s && isFinite(s.net)) return s; } catch (e) { }
  }
  var rev = 0, cost = 0;
  list.forEach(function (t) { var a = +t.amount; if (a > 0) rev += a; else cost -= a; });
  rev = r2(rev); cost = r2(cost);
  var net = r2(rev - cost);
  return { rev: rev, cogs: 0, sal: 0, opex: 0, oth: cost, cost: cost, gross: rev, net: net,
    grossM: rev > 0 ? 100 : null, netM: rev > 0 ? Math.round(net / rev * 1000) / 10 : null, cnt: list.length };
}

function analyze(list, from, to) {
  var L = between(list, from, to), a = {
    L: L, cnt: L.length, s: stmt(L), inn: 0, out: 0, flow: {}, desc: {},
    dowIn: [0, 0, 0, 0, 0, 0, 0], dowOut: [0, 0, 0, 0, 0, 0, 0], dowN: [0, 0, 0, 0, 0, 0, 0],
    big: null, uncat: 0, first: null
  }, days = {};
  L.forEach(function (t) {
    var x = +t.amount, c = t.category || 'بدون فئة', d = (t.desc || '').trim(), wd = parse(t.date).getDay();
    if (x > 0) { a.inn += x; a.dowIn[wd] += x; } else { a.out -= x; a.dowOut[wd] -= x; }
    a.dowN[wd]++;
    a.flow[c] = (a.flow[c] || 0) + x;
    if (d) { var o = a.desc[d] || (a.desc[d] = { d: d, out: 0, inn: 0, n: 0 }); if (x < 0) o.out -= x; else o.inn += x; o.n++; }
    if (!t.category) a.uncat++;
    if (!a.big || Math.abs(x) > Math.abs(+a.big.amount)) a.big = t;
    if (!a.first || t.date < a.first) a.first = t.date;
    days[t.date] = 1;
  });
  a.activeDays = Object.keys(days).length;
  a.inn = r2(a.inn); a.out = r2(a.out);
  return a;
}

function spanDays(a, from, to) {
  var end = to > todayStr() ? todayStr() : to, start = from;
  if (from < '1900') start = a.first || end;
  var d = Math.round((parse(end) - parse(start)) / 86400000) + 1;
  return Math.max(1, d);
}

function trend(list, endStr, n) {
  var out = [], base = monthStart(endStr > todayStr() ? todayStr() : endStr);
  for (var i = n - 1; i >= 0; i--) {
    var ms = addMonths(base, -i), seg = between(list, ms, monthEnd(ms)), s = stmt(seg);
    out.push({ k: ms.substring(0, 7), rev: s.rev, cost: s.cost, net: s.net, n: seg.length });
  }
  return out;
}

/* ───────── مكوّنات العرض (تستخدم نفس أنماط التطبيق) ───────── */
function blk(title, inner) { return '<div class="ax-blk">' + (title ? '<div class="ax-bt">' + esc(title) + '</div>' : '') + inner + '</div>'; }
function kpis(items) {
  return '<div class="ax-kpi">' + items.map(function (i) {
    return '<div class="ax-kc"><span class="ax-kv"' + (i.c ? ' style="color:' + i.c + '"' : '') + '>' + esc(i.v) + '</span><span class="ax-kl">' + esc(i.l) + '</span></div>';
  }).join('') + '</div>';
}
function tbl(head, rows) {
  return '<div class="ax-tw"><table class="ax-tbl"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>'
    + rows.map(function (r) {
      return '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>' + r.c.map(function (c, i) {
        var o = (c && typeof c === 'object') ? c : { t: c };
        return '<td' + (i ? ' class="n"' : '') + '>' + (o.k ? '<span class="ax-' + o.k + '">' + esc(o.t) + '</span>' : esc(o.t)) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
}
function bars(rows, color) {
  var mx = rows.reduce(function (m, r) { return Math.max(m, r.v); }, 0) || 1;
  return rows.map(function (r) {
    return '<div class="ax-bar"><div class="ax-bar-top"><span>' + esc(r.l) + '</span><b>' + esc(r.t) + '</b></div><div class="ax-bar-tr"><div class="ax-bar-fl" style="width:'
      + Math.max(2, Math.round(r.v / mx * 100)) + '%;background:' + color + '"></div></div></div>';
  }).join('');
}
function kk(n) { return n >= 0 ? 'pos' : 'neg'; }
function pc(v, t) { if (!(t > 0) || !(v > 0)) return '0%'; var r = Math.round(v / t * 100); return r < 1 ? '<1%' : r + '%'; }
var GREEN = 'var(--grad-green,var(--green))', RED = 'var(--red)', BLUE = 'var(--grad-blue,var(--blue))';

function trendSvg(tr) {
  var W = 340, H = 150, pl = 6, pr = 6, pt = 8, pb = 22, iw = W - pl - pr, ih = H - pt - pb, mx = 0;
  tr.forEach(function (t) { mx = Math.max(mx, t.rev, t.cost); });
  if (!mx) return '';
  var gw = iw / tr.length, bw = Math.min(15, gw / 2.5);
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block;direction:ltr" role="img" aria-label="الاتجاه الشهري: الوارد والمنصرف">';
  s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (pt + ih) + '" y2="' + (pt + ih) + '" style="stroke:var(--border-1)"/>';
  tr.forEach(function (t, i) {
    var cx = pl + gw * i + gw / 2, hr = t.rev / mx * ih, hc = t.cost / mx * ih;
    s += '<rect x="' + r2(cx - bw - 1) + '" y="' + r2(pt + ih - hr) + '" width="' + r2(bw) + '" height="' + r2(Math.max(0, hr)) + '" rx="2" style="fill:var(--green)"/>';
    s += '<rect x="' + r2(cx + 1) + '" y="' + r2(pt + ih - hc) + '" width="' + r2(bw) + '" height="' + r2(Math.max(0, hc)) + '" rx="2" style="fill:var(--red)"/>';
    s += '<text x="' + r2(cx) + '" y="' + (H - 7) + '" text-anchor="middle" style="fill:var(--text-3);font-size:9px;font-family:var(--mono)">' + t.k.substring(5) + '/' + t.k.substring(2, 4) + '</text>';
  });
  return s + '</svg><div class="ax-note" style="margin:2px 0 6px"><span style="color:var(--green)">■</span> وارد &nbsp; <span style="color:var(--red)">■</span> منصرف</div>';
}

/* ───────── الرؤى التلقائية ───────── */
function insights(name, a, p, tr, rg) {
  var out = [], s = a.s, days = spanDays(a, rg.from, rg.to);
  if (!a.cnt) return out;
  if (p && p.cnt) {
    var cn = pctChg(s.net, p.s.net), cr = pctChg(s.rev, p.s.rev), cc = pctChg(s.cost, p.s.cost);
    if (cn !== null && Math.abs(cn) >= 1) out.push('📊 الصافي ' + (cn > 0 ? 'ارتفع ' : 'انخفض ') + Math.abs(Math.round(cn)) + '% عن الفترة المماثلة السابقة (' + sg(p.s.net) + ' ← ' + sg(s.net) + ').');
    if (cr !== null && Math.abs(cr) >= 5) out.push((cr > 0 ? '📈' : '📉') + ' الإيرادات ' + (cr > 0 ? 'زادت ' : 'قلّت ') + Math.abs(Math.round(cr)) + '% عن السابقة.');
    if (cc !== null && cc >= 15) out.push('⚠️ التكاليف زادت ' + Math.round(cc) + '% عن الفترة السابقة — راجع البنود الأكبر.');
  }
  if (s.rev > 0 && s.net < 0) out.push('🔴 الفترة خاسرة: التكاليف تتجاوز الإيرادات بمقدار ' + fmt(-s.net) + ' ج.م.');
  else if (s.netM !== null && s.rev > 0) out.push('💚 هامش الصافي ' + s.netM + '% من الإيرادات.');
  var cats = Object.keys(a.flow).filter(function (c) { return a.flow[c] < 0; }).sort(function (x, y) { return a.flow[x] - a.flow[y]; });
  var totOut = cats.reduce(function (m, c) { return m - a.flow[c]; }, 0);
  if (cats.length && totOut > 0) out.push('🏷️ أكبر بند صرف: «' + cats[0] + '» ' + pc(-a.flow[cats[0]], totOut) + ' من المنصرف (' + fmt(-a.flow[cats[0]]) + ' ج.م).');
  if (a.out > 0) out.push('🧮 متوسط الصرف اليومي ' + fmt(a.out / days) + ' ج.م خلال ' + days + ' يوم.');
  if (a.inn > 0) {
    var bi = 0; a.dowIn.forEach(function (v, i) { if (v > a.dowIn[bi]) bi = i; });
    out.push('📅 أعلى يوم في الوارد: ' + DAY[bi] + ' (' + fmt(a.dowIn[bi]) + ' ج.م).');
  }
  var act = tr.filter(function (t) { return t.n > 0; });
  if (act.length >= 2) {
    var best = act.reduce(function (m, t) { return t.net > m.net ? t : m; }), worst = act.reduce(function (m, t) { return t.net < m.net ? t : m; });
    if (best.k !== worst.k) out.push('🏆 أفضل شهر: ' + mLabel(best.k) + ' (' + sg(best.net) + ') — أضعف شهر: ' + mLabel(worst.k) + ' (' + sg(worst.net) + ').');
  }
  if (rg.key === 'm') {
    var t0 = todayStr(), el = +t0.substring(8), dim = +monthEnd(t0).substring(8);
    if (el >= 3 && el < dim) {
      var f = dim / el;
      out.push('🔮 لو استمر المعدل الحالي: صافي نهاية الشهر ≈ ' + sg(s.net * f) + ' ج.م (إيراد ' + fmt(s.rev * f) + ' / تكلفة ' + fmt(s.cost * f) + ').');
    }
  }
  if (a.uncat > 0) out.push('🗂️ ' + a.uncat + ' حركة بلا فئة — تصنيفها يجعل التحليل أدق.');
  if (a.big) out.push('💎 أكبر حركة: ' + fmt(Math.abs(+a.big.amount)) + ' ج.م ' + (+a.big.amount < 0 ? 'منصرف' : 'وارد') + ' بتاريخ ' + a.big.date + (a.big.desc ? ' («' + a.big.desc + '»)' : '') + '.');
  return out;
}

/* ───────── تقرير نشاط واحد ───────── */
function detailHtml(name, rg) {
  var proj = (st().projects || []).filter(function (p) { return p.name === name; })[0] || {};
  var list = actList(name), a = analyze(list, rg.from, rg.to);
  var p = rg.pf ? analyze(list, rg.pf, rg.pt) : null, s = a.s, h = '';
  var tr = trend(list, rg.to < todayStr() ? rg.to : todayStr(), (rg.key === 'y' || rg.key === 'all') ? 12 : 6);

  h += '<div class="qr-head"><div class="qr-title">' + esc((proj.emoji || '📁') + ' ' + (name === ALL ? 'كل الأنشطة' : name)) + '</div><div class="qr-sub">' + esc(rg.label) + ' · ' + a.cnt + ' حركة</div></div>';
  if (!a.cnt) h += '<div class="ax-note">لا توجد حركات لهذا النشاط في الفترة المختارة. جرّب «الكل» أو فترة أخرى.</div>';
  else {
    h += kpis([
      { v: fmt(s.rev), l: 'الإيرادات', c: 'var(--green)' },
      { v: fmt(s.cost), l: 'التكاليف والمصروفات', c: 'var(--red)' },
      { v: sg(s.net), l: 'صافي الربح', c: s.net >= 0 ? 'var(--green)' : 'var(--red)' },
      { v: s.netM === null ? '—' : s.netM + '%', l: 'هامش الصافي' },
      { v: fmt(a.cnt ? (a.inn + a.out) / a.cnt : 0), l: 'متوسط الحركة' },
      { v: fmt(a.out / spanDays(a, rg.from, rg.to)), l: 'صرف يومي (متوسط)' }
    ]);
    var ins = insights(name, a, p, tr, rg);
    if (ins.length) h += blk('💡 رؤى تلقائية', '<ul class="qr-ul">' + ins.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>');

    var rows = [{ c: ['الإيرادات', { t: fmt(s.rev), k: 'pos' }], cls: 'sub' }];
    if (s.cogs) rows.push({ c: ['(−) تكلفة المشتريات', { t: sg(-s.cogs), k: 'neg' }] });
    if (s.cogs) rows.push({ c: ['مجمل الربح' + (s.grossM !== null ? ' (' + s.grossM + '%)' : ''), { t: sg(s.gross), k: kk(s.gross) }], cls: 'sub' });
    if (s.sal) rows.push({ c: ['(−) المرتبات', { t: sg(-s.sal), k: 'neg' }] });
    if (s.opex) rows.push({ c: ['(−) المصاريف التشغيلية', { t: sg(-s.opex), k: 'neg' }] });
    if (s.oth) rows.push({ c: ['(−) مصروفات أخرى', { t: sg(-s.oth), k: 'neg' }] });
    rows.push({ c: ['صافي الربح', { t: sg(s.net), k: kk(s.net) }], cls: 'tot' });
    h += blk('🧾 قائمة الدخل', tbl(['البند', 'ج.م'], rows));

    if (p && p.cnt) {
      var cmp = function (l, c, o, good) { var d = pctChg(c, o); return { c: [l, fmt(c), fmt(o), { t: pctTxt(d), k: d === null ? 'n' : ((d >= 0) === good ? 'pos' : 'neg') }] }; };
      h += blk('↔️ مقارنة بالفترة المماثلة السابقة', tbl(['', 'الآن', 'السابقة', 'التغيّر'], [
        cmp('الإيرادات', s.rev, p.s.rev, true), cmp('التكاليف', s.cost, p.s.cost, false),
        { c: ['الصافي', sg(s.net), sg(p.s.net), { t: pctTxt(pctChg(s.net, p.s.net)), k: pctChg(s.net, p.s.net) === null ? 'n' : (s.net >= p.s.net ? 'pos' : 'neg') }], cls: 'tot' }
      ]));
    }

    var exp = Object.keys(a.flow).filter(function (c) { return a.flow[c] < 0; }).sort(function (x, y) { return a.flow[x] - a.flow[y]; });
    if (exp.length) {
      var tot = exp.reduce(function (m, c) { return m - a.flow[c]; }, 0);
      h += blk('🏷️ المصروفات حسب الفئة', bars(exp.slice(0, 8).map(function (c) { return { l: c + ' — ' + pc(-a.flow[c], tot), t: fmt(-a.flow[c]), v: -a.flow[c] }; }), RED)
        + (exp.length > 8 ? '<div class="ax-note">+ ' + (exp.length - 8) + ' فئات أخرى</div>' : ''));
    }
    var inc = Object.keys(a.flow).filter(function (c) { return a.flow[c] > 0; }).sort(function (x, y) { return a.flow[y] - a.flow[x]; });
    if (inc.length) {
      var ti = inc.reduce(function (m, c) { return m + a.flow[c]; }, 0);
      h += blk('💰 الإيرادات حسب الفئة', bars(inc.slice(0, 6).map(function (c) { return { l: c + ' — ' + pc(a.flow[c], ti), t: fmt(a.flow[c]), v: a.flow[c] }; }), GREEN));
    }

    var top = Object.keys(a.desc).map(function (k) { return a.desc[k]; }).filter(function (o) { return o.out > 0; }).sort(function (x, y) { return y.out - x.out; }).slice(0, 8);
    if (top.length) h += blk('🏪 أكثر البنود صرفًا (حسب الوصف)', tbl(['الوصف', 'مرات', 'المبلغ'], top.map(function (o) { return { c: [o.d, String(o.n), { t: fmt(o.out), k: 'neg' }] }; })));

    var dom = a.inn >= a.out, arr = dom ? a.dowIn : a.dowOut;
    if (arr.some(function (v) { return v > 0; })) {
      h += blk('📅 أيام الأسبوع — ' + (dom ? 'الوارد' : 'المنصرف'), bars(arr.map(function (v, i) { return { l: DAY[i], t: fmt(v), v: v }; }).filter(function (r) { return r.v > 0; }), dom ? GREEN : RED));
    }
  }

  if (tr.some(function (t) { return t.n > 0; })) {
    h += blk('📈 الاتجاه الشهري', trendSvg(tr) + tbl(['الشهر', 'وارد', 'منصرف', 'الصافي'],
      tr.slice().reverse().filter(function (t) { return t.n > 0; }).map(function (t) { return { c: [mLabel(t.k), { t: fmt(t.rev), k: 'pos' }, { t: fmt(t.cost), k: 'neg' }, { t: sg(t.net), k: kk(t.net) }] }; })));
  }

  var last = a.L.slice().sort(function (x, y) { return (y.date + (y.time || '')) < (x.date + (x.time || '')) ? -1 : 1; }).slice(0, 8);
  if (last.length) h += blk('🕒 آخر الحركات', tbl(['التاريخ', 'البيان', 'المبلغ'], last.map(function (t) {
    return { c: [t.date, (t.category ? t.category + (t.desc ? ' — ' : '') : '') + (t.desc || (t.category ? '' : '—')), { t: sg(+t.amount), k: kk(+t.amount) }] };
  })));
  h += '<div class="ax-note">الأرقام بدون أرصدة أول المدة، وبنفس منطق «التقارير المحاسبية».</div>';
  h += '<div class="qr-acts"><button type="button" class="btn btn-soft-blue" onclick="__arSet(\'csv\')">⬇️ تصدير CSV</button><button type="button" class="btn btn-soft-purple" onclick="__arSet(\'share\')">📤 مشاركة الملخص</button></div>';
  return h;
}

/* ───────── مقارنة كل الأنشطة ───────── */
function overviewHtml(rg) {
  var rows = [], T = { rev: 0, cost: 0, net: 0, n: 0 };
  (st().projects || []).forEach(function (p) {
    var a = analyze(actList(p.name), rg.from, rg.to);
    if (!a.cnt) return;
    rows.push({ p: p, a: a }); T.rev += a.s.rev; T.cost += a.s.cost; T.net += a.s.net; T.n += a.cnt;
  });
  rows.sort(function (x, y) { return y.a.s.net - x.a.s.net; });
  var h = '<div class="qr-head"><div class="qr-title">📊 مقارنة كل الأنشطة</div><div class="qr-sub">' + esc(rg.label) + ' · ' + T.n + ' حركة</div></div>';
  if (!rows.length) return h + '<div class="ax-note">لا توجد حركات في هذه الفترة.</div>';
  h += kpis([{ v: fmt(T.rev), l: 'إجمالي الإيرادات', c: 'var(--green)' }, { v: fmt(T.cost), l: 'إجمالي التكاليف', c: 'var(--red)' }, { v: sg(T.net), l: 'الصافي', c: T.net >= 0 ? 'var(--green)' : 'var(--red)' }]);
  h += blk('🏁 ترتيب الأنشطة بالصافي', tbl(['النشاط', 'وارد', 'منصرف', 'الصافي', 'الهامش'],
    rows.map(function (r) { var s = r.a.s; return { c: [(r.p.emoji || '📁') + ' ' + r.p.name, { t: fmt(s.rev), k: 'pos' }, { t: fmt(s.cost), k: 'neg' }, { t: sg(s.net), k: kk(s.net) }, s.netM === null ? '—' : s.netM + '%'] }; })
      .concat([{ c: ['الإجمالي', fmt(T.rev), fmt(T.cost), { t: sg(T.net), k: kk(T.net) }, T.rev > 0 ? Math.round(T.net / T.rev * 1000) / 10 + '%' : '—'], cls: 'tot' }])));
  var rv = rows.filter(function (r) { return r.a.s.rev > 0; });
  if (rv.length) h += blk('💰 حصة كل نشاط من الإيرادات', bars(rv.sort(function (x, y) { return y.a.s.rev - x.a.s.rev; }).map(function (r) { return { l: (r.p.emoji || '📁') + ' ' + r.p.name + ' — ' + pc(r.a.s.rev, T.rev), t: fmt(r.a.s.rev), v: r.a.s.rev }; }), BLUE));
  var tr = trend(actList(ALL), todayStr(), (rg.key === 'y' || rg.key === 'all') ? 12 : 6);
  if (tr.some(function (t) { return t.n > 0; })) h += blk('📈 الاتجاه الشهري (كل الأنشطة)', trendSvg(tr));
  h += '<div class="ax-note">اختر نشاطًا من القائمة بالأعلى لعرض تقريره التفصيلي وتحليلاته.</div>';
  return h;
}

/* ───────── الواجهة ───────── */
function ensure() {
  var m = $('actRptModal'); if (m) return m;
  m = document.createElement('div'); m.className = 'modal'; m.id = 'actRptModal';
  m.addEventListener('click', function (e) { if (e.target === m) window.closeModal('actRptModal'); });
  m.innerHTML = '<div class="modal-body"><div class="modal-handle"></div><div class="modal-title"><span>📈</span> تقارير وتحليلات الأنشطة</div><div id="actRptBody"></div><button type="button" class="modal-close-txt" onclick="closeModal(\'actRptModal\')">✕ إغلاق</button></div>';
  var cf = $('confirmModal');
  if (cf && cf.parentNode) cf.parentNode.insertBefore(m, cf); else document.body.appendChild(m);
  return m;
}

function render() {
  var m = $('actRptModal'), box = $('actRptBody'); if (!box) return;
  var sc = m && m.querySelector('.modal-body'), top = sc ? sc.scrollTop : 0, rg = range(ST.per), h = '';
  h += '<select id="arProj" class="inp" onchange="__arSet(\'proj\',this.value)"><option value="' + ALL + '">📊 كل الأنشطة (مقارنة)</option>'
    + (st().projects || []).map(function (p) { return '<option value="' + esc(p.name) + '"' + (p.name === ST.proj ? ' selected' : '') + '>' + esc((p.emoji || '📁') + ' ' + p.name) + '</option>'; }).join('') + '</select>';
  h += '<div class="ax-chips" style="margin-top:8px">' + PERIODS.map(function (q) {
    return '<button type="button" class="ax-chip' + (q[0] === ST.per ? ' on' : '') + '" onclick="__arSet(\'per\',\'' + q[0] + '\')">' + q[1] + '</button>';
  }).join('') + '</div>';
  try { h += ST.proj === ALL ? overviewHtml(rg) : detailHtml(ST.proj, rg); }
  catch (e) { h += '<div class="ax-note">تعذّر إنشاء التقرير: ' + esc(e && e.message) + '</div>'; }
  box.innerHTML = h;
  var sel = $('arProj'); if (sel) sel.value = ST.proj;
  if (sc) sc.scrollTop = top;
}

function csvCell(v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function exportCsv() {
  var rg = range(ST.per), L = between(actList(ST.proj), rg.from, rg.to).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  if (!L.length) { toast('لا توجد حركات للتصدير'); return; }
  var rows = [['التاريخ', 'الوقت', 'النشاط', 'الفئة', 'الوصف', 'وارد', 'منصرف']].concat(L.map(function (t) {
    var x = +t.amount; return [t.date, t.time || '', t.project || '', t.category || '', t.desc || '', x > 0 ? x : '', x < 0 ? -x : ''];
  }));
  var blob = new Blob(['\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sanad-' + (ST.proj === ALL ? 'all' : ST.proj).replace(/[\\/:*?"<>|\s]+/g, '_') + '-' + ST.per + '.csv';
  document.body.appendChild(a); a.click();
  setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) { } }, 6000);
}
function summaryText() {
  var rg = range(ST.per), a = analyze(actList(ST.proj), rg.from, rg.to), s = a.s;
  var exp = Object.keys(a.flow).filter(function (c) { return a.flow[c] < 0; }).sort(function (x, y) { return a.flow[x] - a.flow[y]; }).slice(0, 3);
  return ['📈 سند — ' + (ST.proj === ALL ? 'كل الأنشطة' : ST.proj), '🗓️ ' + rg.label,
    'الإيرادات: ' + fmt(s.rev) + ' ج.م', 'التكاليف: ' + fmt(s.cost) + ' ج.م', 'الصافي: ' + sg(s.net) + ' ج.م' + (s.netM !== null ? ' (' + s.netM + '%)' : ''), 'عدد الحركات: ' + a.cnt]
    .concat(exp.length ? ['أكبر المصروفات: ' + exp.map(function (c) { return c + ' ' + fmt(-a.flow[c]); }).join('، ')] : []).join('\n');
}
function shareSummary() {
  var t = summaryText();
  if (navigator.share) { navigator.share({ text: t }).catch(function () { }); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { toast('تم نسخ الملخص ✓', 'success'); }, function () { toast('تعذّر النسخ', 'error'); }); return; }
  toast('المشاركة غير مدعومة على هذا الجهاز', 'error');
}

window.__arSet = function (k, v) {
  if (k === 'proj') ST.proj = v; else if (k === 'per') ST.per = v;
  else if (k === 'csv') return exportCsv(); else if (k === 'share') return shareSummary();
  render();
};
window.openActivityReports = function (name) {
  var s = st(); if (!s.projects || !s.projects.length) { toast('أضف نشاطًا (مشروعًا) أولًا'); return; }
  ensure();
  if (typeof name === 'string' && name) ST.proj = name;
  else if (ST.proj !== ALL && !s.projects.some(function (p) { return p.name === ST.proj; })) ST.proj = ALL;
  render(); window.openModal('actRptModal');
};
window.openActivityReportsByIndex = function (i) { var p = (st().projects || [])[i]; window.openActivityReports(p && p.name); };

/* ═════════════════════════════════════════════════════════════
   3) النقل التلقائي من أي نسخة قديمة
      • يفحص كل قواعد IndexedDB على هذا النطاق + نسخ localStorage الاحتياطية القديمة
      • يضيف الناقص فقط (لا استبدال ولا حذف) ويتجنب التكرار، ولا يعيد حركة حذفتها بعد نقلها
   ═════════════════════════════════════════════════════════════ */
var SEEN_KEY = 'auto_mig_seen', LAST_KEY = 'sma3_auto_mig';
var DEBT_KEY = 'debts_v101', SAV_KEY = 'savings_goals_v101';

function core() { return window.__SanadCore || {}; }
function newId() { var c = core(); return c.genId ? c.genId() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function pick(o, keys) { for (var i = 0; i < keys.length; i++) { var v = o[keys[i]]; if (v !== undefined && v !== null && v !== '') return v; } return undefined; }
function toNum(v) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  var s = v.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[,٬\s]/g, '').replace('٫', '.');
  return /^-?\d*\.?\d+$/.test(s) ? parseFloat(s) : NaN;
}
function toDate(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'number') { var ms = v > 1e11 ? v : v > 1e9 ? v * 1000 : NaN; return isFinite(ms) ? ymd(new Date(ms)) : ''; }
  var s = String(v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
  if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
  var d = new Date(s); return isNaN(d) ? '' : ymd(d);
}
function toTime(v) { var m = String(v == null ? '' : v).match(/^(\d{1,2}):(\d{2})/); return m ? pad(+m[1]) + ':' + m[2] : ''; }
var OUT_RE = /^(out|expense|exp|debit|withdraw|spend|minus|-|منصرف|مصروف|مصاريف|صرف|خارج|سحب)/i;
var IN_RE = /^(in|income|inc|credit|deposit|plus|\+|وارد|إيراد|ايراد|دخل|إيداع)/i;

/* يحوّل حركة بأي صيغة قديمة إلى صيغة التطبيق (أو null إن لم تكن حركة) */
function normForeign(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  var amt = toNum(pick(t, ['amount', 'amt', 'value', 'total', 'sum', 'المبلغ', 'مبلغ']));
  if (!isFinite(amt)) {
    var i = toNum(pick(t, ['in', 'income', 'credit', 'وارد'])), o = toNum(pick(t, ['out', 'expense', 'debit', 'منصرف']));
    if (!isFinite(i) && !isFinite(o)) return null;
    amt = (isFinite(i) ? i : 0) - (isFinite(o) ? o : 0);
  }
  var date = toDate(pick(t, ['date', 'day', 'التاريخ', 'createdAt', 'created', 'timestamp', 'ts']));
  if (!date) return null;
  var ty = pick(t, ['type', 'kind', 'dir', 'direction', 'النوع']);
  if (typeof ty === 'string') { var q = ty.trim(); if (OUT_RE.test(q)) amt = -Math.abs(amt); else if (IN_RE.test(q)) amt = Math.abs(amt); }
  var n = Object.assign({}, t);
  n.id = (t.id !== undefined && t.id !== null && t.id !== '') ? String(t.id) : newId();
  n.project = String(pick(t, ['project', 'proj', 'activity', 'account', 'branch', 'المشروع', 'مشروع', 'النشاط', 'نشاط']) || 'عام');
  n.category = String(pick(t, ['category', 'cat', 'categoryName', 'الفئة', 'فئة']) || '');
  n.amount = amt; n.date = date;
  n.time = toTime(pick(t, ['time', 'الوقت'])) || '12:00';
  n.desc = String(pick(t, ['desc', 'description', 'note', 'notes', 'memo', 'details', 'البيان', 'الوصف', 'بيان', 'وصف']) || '');
  n.recurring = t.recurring || ''; n.pinned = !!t.pinned; n.isOpening = !!t.isOpening;
  n.createdAt = typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString();
  return n;
}
function sig(t) { return [t.project, t.category, r2(t.amount), t.date, t.time || '12:00', t.desc || ''].join('\u0001'); }
function arr(v) { return Array.isArray(v) ? v : []; }
function named(a) { return arr(a).filter(function (x) { return x && typeof x === 'object' && x.name; }); }

/* يستخرج حركات/مشاريع/فئات/أهداف من أي كائن JSON (نسخة احتياطية أو مصفوفة حركات) */
function extractFromObject(v, label, depth) {
  depth = depth || 0;
  var txs = [], pr = [], ct = [], gl = [];
  if (Array.isArray(v)) txs = v;
  else if (v && typeof v === 'object') {
    var tk = ['transactions', 'txs', 'entries', 'records', 'items', 'حركات'];
    for (var i = 0; i < tk.length; i++) if (Array.isArray(v[tk[i]])) { txs = v[tk[i]]; break; }
    pr = named(v.projects); ct = named(v.categories); gl = named(v.goals);
    if (!txs.length && !pr.length && depth < 2 && v.data && typeof v.data === 'object') return extractFromObject(v.data, label, depth + 1);
  }
  var norm = txs.map(normForeign).filter(Boolean);
  if (txs.length && norm.length / txs.length < 0.5) norm = [];
  if (!norm.length && !pr.length) return null;
  return { name: label, txs: norm, projects: pr, categories: ct, goals: gl, kv: {} };
}

/* ─ قراءة قاعدة IndexedDB بأي بنية (بدون إنشاء قاعدة فارغة أبدًا) ─ */
function isKv(recs) { return recs.length > 0 && recs.every(function (r) { return r && typeof r === 'object' && 'key' in r && 'value' in r; }); }
function classify(sn, recs, out) {
  if (isKv(recs)) { recs.forEach(function (r) { out.kv[r.key] = r.value; }); return; }
  var sample = recs.slice(0, 50), ok = sample.filter(function (r) { return normForeign(r); }).length;
  if (sample.length && ok / sample.length >= 0.8) { out.txs = out.txs.concat(recs); return; }
  var named_ = recs.filter(function (r) { return r && r.name; });
  if (/proj|نشاط|مشروع|activ/i.test(sn)) out.projects = out.projects.concat(named_);
  else if (/cat|فئ/i.test(sn)) out.categories = out.categories.concat(named_);
  else if (/goal|هدف/i.test(sn)) out.goals = out.goals.concat(named_);
}
function readDb(name) {
  return new Promise(function (resolve) {
    var created = false, timer = setTimeout(function () { resolve(null); }, 8000);
    function fin(v) { clearTimeout(timer); resolve(v); }
    try {
      var req = indexedDB.open(name);
      req.onupgradeneeded = function (e) { created = true; try { e.target.transaction.abort(); } catch (x) { } };
      req.onerror = function () { fin(null); }; req.onblocked = function () { fin(null); };
      req.onsuccess = function (e) {
        var db = e.target.result;
        if (created) { try { db.close(); } catch (x) { } return fin(null); }
        var names = [].slice.call(db.objectStoreNames), out = { name: 'قاعدة: ' + name, txs: [], projects: [], categories: [], goals: [], kv: {} }, pend = names.length;
        if (!pend) { db.close(); return fin(null); }
        var step = function () { if (!--pend) { try { db.close(); } catch (x) { } fin(finish(out)); } };
        names.forEach(function (sn) {
          try {
            var r = db.transaction(sn, 'readonly').objectStore(sn).getAll();
            r.onsuccess = function () { try { classify(sn, r.result || [], out); } catch (x) { } step(); };
            r.onerror = step;
          } catch (err) { step(); }
        });
      };
    } catch (e) { fin(null); }
  });
}
function finish(o) {
  var kv = o.kv;
  if (!o.projects.length) o.projects = named(kv.projects);
  if (!o.categories.length) o.categories = named(kv.categories);
  if (!o.goals.length) o.goals = named(kv.goals);
  if (!o.txs.length) {   /* نسخة احتياطية مخزنة داخل kv */
    var best = null;
    Object.keys(kv).forEach(function (k) { var x = extractFromObject(kv[k], o.name); if (x && x.txs.length && (!best || x.txs.length > best.txs.length)) best = x; });
    if (Array.isArray(kv.transactions)) { var y = extractFromObject(kv.transactions, o.name); if (y && (!best || y.txs.length > best.txs.length)) best = y; }
    if (best) { o.txs = best.txs; if (!o.projects.length) o.projects = best.projects; if (!o.categories.length) o.categories = best.categories; if (!o.goals.length) o.goals = best.goals; }
  } else o.txs = o.txs.map(normForeign).filter(Boolean);
  return (o.txs.length || o.projects.length) ? o : null;
}
var KNOWN_DBS = ['SMA_DB_v22', 'SMA_DB_v21', 'SMA_DB_v20', 'SMA_DB_v158', 'SMA_DB_v153', 'SMA_DB', 'SMA_DB_v2', 'SMA_V1_DB', 'sanad_db', 'sanad', 'SanadDB'];
function listDbNames() {
  var cur = core().DB_NAME || 'SMA_V2_DB';
  return new Promise(function (res) {
    var done = function (a) { var seen = {}; res(a.filter(function (n) { if (!n || n === cur || seen[n]) return false; seen[n] = 1; return true; })); };
    if (window.indexedDB && indexedDB.databases) indexedDB.databases().then(function (l) { done(l.map(function (d) { return d.name; })); }, function () { done(KNOWN_DBS); });
    else done(KNOWN_DBS);
  });
}
function scanLocalStorage() {
  var found = [], skip = /^(sma2_|sma3_|sanad_|__)/;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (!k || skip.test(k)) continue;
      var raw = localStorage.getItem(k); if (!raw || raw.length < 20 || (raw.charAt(0) !== '[' && raw.charAt(0) !== '{')) continue;
      var v; try { v = JSON.parse(raw); } catch (e) { continue; }
      var x = extractFromObject(v, 'نسخة محفوظة: ' + k); if (x && x.txs.length) found.push(x);
    }
  } catch (e) { }
  return found;
}
async function collectSources() {
  var out = [], names = await listDbNames();
  for (var i = 0; i < names.length; i++) { var r = await readDb(names[i]); if (r) out.push(r); }
  return out.concat(scanLocalStorage());
}

/* ─ الدمج (غير مدمّر). dry=true يعطي المعاينة فقط ─ */
async function mergeSources(sources, opt) {
  opt = opt || {};
  var S_ = window.S, DB = core().DB, res = { txs: 0, dup: 0, seen: 0, projects: 0, categories: 0, goals: 0, debts: 0, extras: [], names: [], from: '', to: '' };
  if (!S_ || !DB) return res;
  var seen = {}; try { arr(await DB.kvGet(SEEN_KEY)).forEach(function (i) { seen[i] = 1; }); } catch (e) { }
  var have = {}, sigs = {};
  (S_.txs || []).forEach(function (t) { have[String(t.id)] = 1; var g = sig(t); sigs[g] = (sigs[g] || 0) + 1; });
  var add = [];
  sources.forEach(function (src) {
    var c = 0;
    src.txs.forEach(function (t) {
      var id = String(t.id);
      if (have[id]) { seen[id] = 1; res.dup++; return; }
      if (seen[id]) { res.seen++; return; }
      seen[id] = 1;
      var g = sig(t); if (sigs[g] > 0) { sigs[g]--; res.dup++; return; }
      have[id] = 1; add.push(t); c++;
    });
    if (c) res.names.push(src.name + ' (' + c + ')');
  });
  res.txs = add.length;
  add.forEach(function (t) { if (!res.from || t.date < res.from) res.from = t.date; if (!res.to || t.date > res.to) res.to = t.date; });

  var fresh = !(S_.txs || []).length;
  var prj = [], cts = [], gls = [];
  sources.forEach(function (s) { prj = prj.concat(s.projects); cts = cts.concat(s.categories); gls = gls.concat(s.goals); });
  var mkP = function (p) { return Object.assign({ emoji: '📁', color: '#5B8CFF', budget: 0, defaultCat: '', budgetPeriod: 'monthly', discountRate: 0 }, p); };
  var mkC = function (c) { return Object.assign({ emoji: '📦', color: '#5B8CFF', budget: 0, isPurchase: false, parentId: null, budgetPeriod: 'monthly' }, c, { isPurchase: !!c.isPurchase }); };
  var pNames = {}, cNames = {};
  var newProjects = fresh && prj.length ? [] : (S_.projects || []).slice(), newCats = fresh && cts.length ? [] : (S_.categories || []).slice();
  newProjects.forEach(function (p) { pNames[p.name] = 1; }); newCats.forEach(function (c) { cNames[c.name] = 1; });
  var addP = function (p) { if (p && p.name && !pNames[p.name]) { pNames[p.name] = 1; newProjects.push(mkP(typeof p === 'string' ? { name: p } : p)); res.projects++; } };
  var addC = function (c) { if (c && c.name && !cNames[c.name]) { cNames[c.name] = 1; newCats.push(mkC(c)); res.categories++; } };
  prj.forEach(addP); cts.forEach(addC);
  add.forEach(function (t) { addP({ name: t.project }); if (t.category) addC({ name: t.category }); });
  var gIds = {}, gNames = {}; arr(S_.goals).forEach(function (g) { if (g.id) gIds[g.id] = 1; gNames[g.name] = 1; });
  var newGoals = arr(S_.goals).slice();
  gls.forEach(function (g) {
    var id = g.id || null; if ((id && gIds[id]) || gNames[g.name]) return;
    if (id) gIds[id] = 1; gNames[g.name] = 1;
    newGoals.push(Object.assign({}, g, { id: id || newId(), target: +g.target || 0, saved: +g.saved || 0, due: g.due || '', emoji: g.emoji || '🎯', createdAt: g.createdAt || new Date().toISOString() })); res.goals++;
  });

  if (opt.dry) return res;

  if (add.length && !fresh && window.Backup && Backup.save) { try { await Backup.save(); } catch (e) { } }
  for (var i = 0; i < add.length; i += 200) await DB.putBatch(add.slice(i, i + 200));
  S_.txs = (S_.txs || []).concat(add);
  if (res.projects || (fresh && prj.length)) { S_.projects = newProjects; await DB.kvPut('projects', S_.projects); }
  if (res.categories || (fresh && cts.length)) { S_.categories = newCats; await DB.kvPut('categories', S_.categories); }
  if (res.goals) { S_.goals = newGoals; await DB.kvPut('goals', S_.goals); }
  /* الديون وأهداف الادخار وإعدادات الزكاة/الميزانية (مفاتيح V158) */
  for (var si = 0; si < sources.length; si++) {
    var kv = sources[si].kv || {};
    [DEBT_KEY, SAV_KEY].forEach(function (k) { if (Array.isArray(kv[k]) && kv[k].length) res['_' + k] = (res['_' + k] || []).concat(kv[k]); });
    ['zakatNisab', 'zeroBudget'].forEach(function (k) { if (kv[k] && !res['_' + k]) res['_' + k] = kv[k]; });
  }
  if (res['_' + DEBT_KEY]) {
    var cur = arr(await DB.kvGet(DEBT_KEY)), ids = {}; cur.forEach(function (d) { ids[d.id] = 1; });
    res['_' + DEBT_KEY].forEach(function (d) { if (d && d.name && isFinite(+d.amount) && !ids[d.id]) { ids[d.id] = 1; cur.push(Object.assign({}, d, { id: d.id || newId(), amount: +d.amount })); res.debts++; } });
    if (res.debts) await DB.kvPut(DEBT_KEY, cur);
  }
  if (res['_' + SAV_KEY] && !res.goals) {
    var g2 = arr(S_.goals).slice(), gi = {}; g2.forEach(function (g) { gi[g.id] = 1; gi[g.name] = 1; });
    res['_' + SAV_KEY].forEach(function (g) { if (g && g.name && !gi[g.id] && !gi[g.name]) { g2.push(Object.assign({}, g, { id: g.id || newId(), target: +g.target || 0, saved: +g.saved || 0, emoji: g.emoji || '🎯' })); res.goals++; } });
    if (res.goals) { S_.goals = g2; await DB.kvPut('goals', g2); }
  }
  for (var ki = 0; ki < ['zakatNisab', 'zeroBudget'].length; ki++) {
    var kn = ['zakatNisab', 'zeroBudget'][ki];
    if (res['_' + kn] && !(await DB.kvGet(kn))) { await DB.kvPut(kn, res['_' + kn]); res.extras.push(kn === 'zakatNisab' ? 'نصاب الزكاة' : 'الميزانية الصفرية'); }
  }
  await DB.kvPut(SEEN_KEY, Object.keys(seen));
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ ts: Date.now(), txs: res.txs, sources: res.names })); } catch (e) { }
  if (res.txs || res.projects || res.categories || res.goals || res.debts) {
    try { window.updateSelectors && window.updateSelectors(); window.renderAll && window.renderAll(); } catch (e) { console.warn(e); }
  }
  return res;
}

var _amBusy = false;
async function autoMigrate() {
  if (_amBusy) return null; _amBusy = true;
  try {
    var src = await collectSources(); if (!src.length) return null;
    var r = await mergeSources(src, { auto: true });
    if (r.txs || r.projects || r.categories || r.goals || r.debts) {
      toast('✅ تم نقل ' + r.txs + ' حركة من نسخة قديمة تلقائيًا' + (r.projects ? ' + ' + r.projects + ' نشاط' : ''), 'success', 5000);
    }
    return r;
  } catch (e) { console.warn('[auto-migrate]', e); return null; }
  finally { _amBusy = false; }
}
function whenReady(fn) {
  var n = 0, iv = setInterval(function () {
    if (window.__initDone && window.S && window.S.dbReady) { clearInterval(iv); setTimeout(fn, 500); }
    else if (++n > 240) clearInterval(iv);
  }, 250);
}

/* ─ شاشة «نقل من نسخة قديمة» (فحص يدوي + استيراد ملف) ─ */
var LG = { sources: [] };
function ensureModal(id, icon, title) {
  var m = $(id); if (m) return m;
  m = document.createElement('div'); m.className = 'modal'; m.id = id;
  m.addEventListener('click', function (e) { if (e.target === m) window.closeModal(id); });
  m.innerHTML = '<div class="modal-body"><div class="modal-handle"></div><div class="modal-title"><span>' + icon + '</span> ' + esc(title) + '</div><div id="' + id + 'Body"></div><button type="button" class="modal-close-txt" onclick="closeModal(\'' + id + '\')">✕ إغلاق</button></div>';
  var cf = $('confirmModal'); if (cf && cf.parentNode) cf.parentNode.insertBefore(m, cf); else document.body.appendChild(m);
  return m;
}
function legacyShell(inner) {
  return '<div class="ax-note">يفحص سند هذا الجهاز <b>تلقائيًا عند كل تشغيل</b> ويضيف أي حركات ناقصة من النسخ القديمة بدون حذف شيء أو تكرار. من هنا يمكنك الفحص يدويًا أو استيراد ملف نسخة احتياطية.</div>'
    + '<button type="button" class="btn btn-ai btn-full" style="margin-bottom:8px" onclick="__legacy(\'scan\')"><span>🔍</span> افحص هذا الجهاز الآن</button>'
    + '<label class="btn btn-soft-blue btn-full" style="margin-bottom:8px;cursor:pointer"><span>📂</span> استيراد من ملف نسخة احتياطية (JSON)<input id="legacyFile" type="file" accept=".json,application/json,text/plain" style="display:none"></label>'
    + '<div id="legacyOut">' + (inner || '') + '</div>';
}
function bindFile() {
  var f = $('legacyFile'); if (!f || f._b) return; f._b = 1;
  f.addEventListener('change', async function () {
    var file = f.files && f.files[0]; if (!file) return;
    try {
      var x = extractFromObject(JSON.parse(await file.text()), 'ملف: ' + file.name);
      if (!x) { $('legacyOut').innerHTML = '<div class="ax-note">⚠️ لم أجد حركات داخل هذا الملف. تأكد أنه نسخة احتياطية JSON من سند.</div>'; return; }
      LG.sources = [x]; await preview();
    } catch (e) { $('legacyOut').innerHTML = '<div class="ax-note">⚠️ الملف ليس JSON صالحًا.</div>'; }
    finally { f.value = ''; }
  });
}
async function preview() {
  var out = $('legacyOut'); if (!out) return;
  var r = await mergeSources(LG.sources, { dry: true });
  var h = '';
  if (!LG.sources.length) h = '<div class="ax-note">لم أجد نسخًا قديمة على هذا الجهاز. إن كانت بياناتك في نسخة على رابط آخر، صدّر منها نسخة احتياطية (JSON) ثم استوردها هنا من الزر بالأعلى.</div>';
  else {
    h += tbl(['المصدر', 'حركات', 'مشاريع'], LG.sources.map(function (s) { return { c: [s.name, String(s.txs.length), String(s.projects.length)] }; }));
    if (r.txs || r.projects || r.categories || r.goals) {
      h += kpis([{ v: String(r.txs), l: 'حركات جديدة للنقل', c: 'var(--green)' }, { v: String(r.dup + r.seen), l: 'موجودة مسبقًا (لن تتكرر)' }, { v: String(r.projects), l: 'أنشطة جديدة' }]);
      if (r.txs) h += '<div class="ax-note">الفترة: ' + esc(r.from) + ' → ' + esc(r.to) + '. تؤخذ نسخة احتياطية تلقائية قبل النقل.</div>';
      h += '<button type="button" class="btn btn-primary btn-full" onclick="__legacy(\'merge\')"><span>✅</span> انقل الآن</button>';
    } else h += '<div class="ax-note">✓ كل بيانات هذه المصادر موجودة هنا بالفعل — لا يوجد شيء جديد للنقل.</div>';
  }
  out.innerHTML = h;
}
window.__legacy = async function (k) {
  var out = $('legacyOut'); if (!out) return;
  if (k === 'scan') { out.innerHTML = '<div class="ax-note">🔍 جاري الفحص…</div>'; LG.sources = await collectSources(); await preview(); }
  else if (k === 'merge') {
    out.innerHTML = '<div class="ax-note">⏳ جاري النقل…</div>';
    var r = await mergeSources(LG.sources, {}); LG.sources = [];
    out.innerHTML = kpis([{ v: String(r.txs), l: 'حركة نُقلت', c: 'var(--green)' }, { v: String(r.projects), l: 'نشاط' }, { v: String(r.categories), l: 'فئة' }])
      + (r.names.length ? '<div class="ax-note">المصادر: ' + esc(r.names.join('، ')) + '</div>' : '') + '<div class="ax-note">✅ اكتمل النقل. لم يُحذف أو يُعدَّل شيء في النسخ القديمة.</div>';
    toast('تم نقل ' + r.txs + ' حركة ✓', 'success');
  }
};
window.openLegacyImport = function () {
  ensureModal('legacyModal', '📥', 'نقل بيانات من نسخة قديمة');
  $('legacyModalBody').innerHTML = legacyShell(''); bindFile(); LG.sources = [];
  window.openModal('legacyModal');
};

whenReady(autoMigrate);

/* للاختبار */
window.__SanadExtras = { normForeign: normForeign, extractFromObject: extractFromObject, mergeSources: mergeSources, toDate: toDate, toNum: toNum, range: range, analyze: analyze, stmt: stmt, trend: trend, detailHtml: detailHtml, overviewHtml: overviewHtml, descOptions: descOptions, state: ST };

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTx); else initTx();
}
})();
