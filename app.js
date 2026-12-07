/* Moazintel — shared behaviour. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var PRINCIPAL = 'yousuf@moazintel.com';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- toast + clipboard ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg || 'Copied'); };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? (okMsg || 'Copied') : 'Copy did not work here. Select the text and copy it manually.');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { copyText(b.getAttribute('data-copy'), 'Address copied'); });
  });

  /* ---------- mobile menu ---------- */
  var menuBtn = $('.menu-btn'), links = $('.nav-links');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      menuBtn.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      links.classList.toggle('open', !open);
      document.body.classList.toggle('menu-open', !open);
      var hd = $('.site-head'); if (hd) hd.classList.toggle('menu', !open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); }
    });
  }
  /* header turns solid once the hero scrolls away */
  var head = $('.site-head');
  if (head && document.body.classList.contains('has-hero')) {
    var onScroll = function () { head.classList.toggle('solid', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  var y = $('#year'); if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- validation helpers (blur-first, clear on input) ---------- */
  var rules = {
    required: function (v) { return v.trim() !== ''; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  };
  function fieldOf(el) { return el.closest('.field'); }
  function validate(el) {
    var f = fieldOf(el); if (!f) return true;
    var ok = true, msg = '';
    if (el.hasAttribute('required') && !rules.required(el.value)) { ok = false; msg = el.getAttribute('data-msg') || 'This is needed so we can reply.'; }
    else if (el.type === 'email' && el.value && !rules.email(el.value)) { ok = false; msg = 'Check the address, for example name@firm.com.'; }
    f.classList.toggle('bad', !ok);
    var e = $('.err', f); if (e) e.textContent = msg;
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  function wire(form) {
    $$('input,select,textarea', form).forEach(function (el) {
      if (el.type === 'checkbox' || el.type === 'radio') return;
      el.addEventListener('blur', function () { if (el.value) validate(el); });
      el.addEventListener('input', function () { if (fieldOf(el) && fieldOf(el).classList.contains('bad')) validate(el); });
    });
  }
  function validateAll(form) {
    var first = null;
    $$('[required]', form).forEach(function (el) { if (!validate(el) && !first) first = el; });
    if (first) first.focus();
    return !first;
  }
  function mailto(subject, body) {
    return 'mailto:' + PRINCIPAL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function refCode(prefix) {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return prefix + '-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  /* ---------- inquiry forms (home + contact) ---------- */
  $$('form[data-inquiry]').forEach(function (form) {
    wire(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateAll(form)) return;
      var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
      var ref = refCode('MZ-INQ');
      var lines = [
        'Reference: ' + ref,
        'Name: ' + v('name'),
        'Organisation: ' + (v('org') || 'Not given'),
        'Email: ' + v('email'),
        v('phone') ? 'Phone: ' + v('phone') : '',
        v('region') ? 'Region of interest: ' + v('region') : '',
        v('topic') ? 'Nature of inquiry: ' + v('topic') : '',
        v('contact') ? 'Preferred contact: ' + v('contact') : '',
        '',
        v('message')
      ].filter(function (l, i, a) { return l !== '' || (i > 0 && a[i - 1] !== ''); });
      var body = lines.join('\n');
      var subject = 'Briefing request ' + ref + ' from ' + v('name');
      var box = $('.notice', form);
      if (!box) { box = document.createElement('div'); box.className = 'notice'; box.setAttribute('role', 'status'); form.appendChild(box); }
      box.innerHTML = 'Your email app should open with this request addressed to <b>' + PRINCIPAL + '</b>. Nothing is sent until you press send there. ' +
        'If it did not open, <button type="button" class="link-accent" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">copy the request</button> and email it to ' + PRINCIPAL + '.';
      $('button', box).addEventListener('click', function () { copyText('To: ' + PRINCIPAL + '\nSubject: ' + subject + '\n\n' + body, 'Request copied'); });
      window.location.href = mailto(subject, body);
    });
  });

  /* ---------- report builder ---------- */
  var builder = $('#builder');
  if (builder) {
    var out = $('#req-text'), refEl = $('#req-ref'), typeEl = $('#req-type');
    var ref = refCode('MZ-REQ');
    wire(builder);
    var get = function (n) { var el = builder.elements[n]; return el ? el.value.trim() : ''; };
    var checked = function (n) { return $$('input[name="' + n + '"]:checked', builder).map(function (i) { return i.value; }); };
    function summary() {
      var disc = checked('disciplines');
      return [
        'COMMISSIONING REQUEST ' + ref,
        '',
        'Report type:   ' + (checked('type')[0] || 'Not selected'),
        'Region:        ' + (checked('region')[0] || 'Not selected'),
        'Disciplines:   ' + (disc.length ? disc.join(', ') : 'Analyst to advise'),
        'Timeline:      ' + (checked('timeline')[0] || 'Not selected'),
        'NDA first:     ' + ($('#nda', builder).checked ? 'Yes, before scoping' : 'Not requested'),
        '',
        'Mandate in brief:',
        get('brief') || '(to be described)',
        '',
        'Requested by:  ' + (get('name') || '(name)') + (get('org') ? ', ' + get('org') : ''),
        'Reply to:      ' + (get('email') || '(email)')
      ].join('\n');
    }
    function render() {
      out.textContent = summary();
      refEl.textContent = ref;
      typeEl.textContent = checked('type')[0] || 'Custom intelligence report';
    }
    builder.addEventListener('input', render);
    builder.addEventListener('change', render);
    render();
    // format cards preselect a report type
    $$('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var val = b.getAttribute('data-pick');
        var r = $$('input[name="type"]', builder).filter(function (i) { return i.value === val; })[0];
        if (r) { r.checked = true; render(); }
        $('#commission').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { if (r) r.focus({ preventScroll: true }); }, reduce ? 0 : 500);
      });
    });
    var q = /[?&]type=([^&]+)/.exec(location.search);
    if (q) { var pre = decodeURIComponent(q[1]); $$('input[name="type"]', builder).forEach(function (i) { if (i.value === pre) i.checked = true; }); render(); }
    $('#copy-summary').addEventListener('click', function () { copyText(summary(), 'Summary copied'); });
    builder.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!checked('type').length) { toast('Choose a report type first'); $('input[name="type"]', builder).focus(); return; }
      if (!validateAll(builder)) return;
      var subject = 'Report commission ' + ref + ': ' + checked('type')[0];
      var st = $('#send-status'); st.hidden = false;
      window.location.href = mailto(subject, summary());
    });
  }

  /* ---------- theatre map ---------- */
  function initMap(mapBox, interactive) {
    var NS = 'http://www.w3.org/2000/svg';
    var LON0 = -20, LON1 = 146, LAT0 = -36, LAT1 = 50, TOP = 60;
    var P = {
      africa: [[-17, 21], [-16, 28], [-10, 30], [-6, 36], [10, 37], [11, 33], [20, 31], [25, 32], [32, 31.5], [34, 28], [37, 22], [43, 12], [51, 12], [51, 10], [42, -1], [40, -10], [40.5, -15], [35, -24], [32.5, -29], [27, -34], [20, -35], [18, -32], [12, -18], [13, -6], [9, -1], [9, 4], [4, 6], [-8, 4.5], [-13, 8], [-17, 14]],
      madagascar: [[44, -25], [47, -25.5], [50, -15], [49, -12], [44, -17]],
      arabia: [[34.2, 31.5], [35, 33], [36, 36.5], [43, 37], [48, 30], [51, 25], [56, 26], [57, 24], [59.5, 22.5], [55, 17], [52, 16], [45, 13], [43, 13], [39, 21], [35, 28]],
      asia: [[26, 40], [30, 42], [41, 41.5], [50, 45], [60, 45], [80, 50], [100, 50], [120, 50], [132, 45], [130, 42], [125, 40], [122, 40], [122, 37], [119, 35], [122, 31], [120, 26], [110, 21], [108, 16], [109, 12], [105, 9], [103, 10], [100, 13], [100, 7], [103.5, 1.5], [101, 3], [98, 8], [98, 16], [94, 17], [92, 22], [88, 22], [80, 15], [77, 8], [73, 17], [72, 21], [67, 25], [62, 25], [57, 26], [56, 27], [50, 30], [48, 30], [43, 37], [36, 36.5], [27, 37], [26, 40]],
      europe: [[-9, 37], [-9, 43], [-2, 43.5], [-1.5, 46], [-4.5, 48], [2, 51], [10, 54], [20, 54], [28, 50], [30, 46], [28, 44], [26, 40], [23, 40], [22, 37], [20, 40], [16, 38], [18, 40], [12, 44], [13, 45.5], [8, 44], [3, 43], [-1, 37]],
      japan: [[130, 31], [132, 34], [136, 34], [140, 35], [141, 38], [142, 41], [140, 41], [139, 38], [136, 36], [133, 35.5], [130, 33]],
      sumatra: [[95, 5.5], [98, 4], [104, -2], [106, -6], [102, -4], [97, 1]],
      borneo: [[109, 1], [110, -3], [116, -4], [119, 1], [117, 7], [113, 3]],
      java: [[105, -6], [114, -7], [114.5, -8.5], [106, -7.5]],
      philippines: [[120, 18.5], [122.5, 18.5], [126, 7], [122, 7], [120, 14]],
      srilanka: [[79.7, 9.8], [81.9, 7.5], [80.6, 5.9], [79.8, 7]],
      taiwan: [[120.2, 23], [121.9, 25.2], [121.5, 22]]
    };
    var THEATRES = {
      me: { name: 'Middle East', note: 'Levant, Persian Gulf and the Arabian Peninsula, with Red Sea approaches.',
        items: ['Gulf and Red Sea port and route risk assessments', 'Sovereign policy and regulatory shift analysis', 'Arabic-language counterparty and reputation screening', 'Sanctions exposure and beneficial ownership checks', 'Market-entry risk briefings by country and sector'] },
      africa: { name: 'Africa', note: 'The Sahel, the Horn and East Africa, and North African markets.',
        items: ['Market-entry and regulatory risk briefings', 'Energy, mining and infrastructure counterparty checks', 'Horn of Africa and East African port and corridor reviews', 'Cross-border asset tracing and ownership mapping', 'Executive exposure assessments for travelling principals'] },
      asia: { name: 'Asia', note: 'South Asia, the Malacca corridor and East Asian supply chains.',
        items: ['Strait of Malacca transit and port risk', 'Urdu and Pashto primary-language screening across South Asia', 'Corporate structure mapping through regional offshore centres', 'Digital footprint and narrative monitoring', 'Country and sector briefings for investors'] }
    };
    var CORR = [
      { id: 'levant', name: 'Levant', t: 'me', lon: 35.5, lat: 33.6, dx: -10, dy: -10, a: 'end', d: 'Regulatory change, sovereign policy context and counterparty screening across Levantine markets.' },
      { id: 'redsea', name: 'Red Sea', t: 'me', lon: 39.5, lat: 18.5, dx: -12, dy: 4, a: 'end', d: 'Vessel transit risk, Suez and Bab el-Mandeb chokepoint briefs, and Red Sea port security reviews.' },
      { id: 'gulf', name: 'Persian Gulf', t: 'me', lon: 51.5, lat: 26.8, dx: 10, dy: 20, a: 'start', d: 'Strait of Hormuz transit risk, Gulf port reviews and energy-sector counterparty due diligence.' },
      { id: 'sahel', name: 'Sahel', t: 'africa', lon: 2, lat: 15, dx: 0, dy: -14, a: 'middle', d: 'Market-entry risk, mining and energy counterparty checks, and regional stability context for operators.' },
      { id: 'eastafrica', name: 'East Africa', t: 'africa', lon: 39, lat: -4, dx: 12, dy: 4, a: 'start', d: 'Port and corridor risk, infrastructure project due diligence and regulatory briefings.' },
      { id: 'southasia', name: 'South Asia', t: 'asia', lon: 72.5, lat: 28, dx: 0, dy: -14, a: 'middle', d: 'Primary-language screening in Urdu and Pashto, counterparty dossiers and policy analysis.' },
      { id: 'malacca', name: 'Malacca', t: 'asia', lon: 100.5, lat: 3.5, dx: -12, dy: 4, a: 'end', d: 'Strait of Malacca transit risk, regional port reviews and shipping counterparty checks.' },
      { id: 'eastasia', name: 'East Asia', t: 'asia', lon: 121, lat: 31, dx: 0, dy: -14, a: 'middle', d: 'Supply-chain counterparties, corporate structure mapping and digital risk assessments.' }
    ];
    var ROUTE = [[32.5, 31.4], [32.6, 29.5], [34.5, 27], [38, 21], [41.5, 15], [43.4, 12.6], [50, 12.2], [60, 11], [72, 8], [80, 5.4], [92, 5.6], [97, 5.5], [100.5, 3], [104, 1.3], [109, 6], [114, 13], [118, 20], [121.5, 25], [123, 30]];
    var GULF = [[50.2, 27.6], [54, 26.3], [56.4, 26.4], [58.5, 23.8], [61, 21], [63.5, 15], [65, 11]];

    var inside = function (pt, poly) {
      var x = pt[0], yv = pt[1], c = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if (((yi > yv) !== (yj > yv)) && (x < (xj - xi) * (yv - yi) / (yj - yi) + xi)) c = !c;
      }
      return c;
    };
    var theatreOf = function (lon, lat) {
      if (inside([lon, lat], P.africa) || inside([lon, lat], P.madagascar)) return 'africa';
      if (inside([lon, lat], P.arabia)) return 'me';
      if (inside([lon, lat], P.europe)) return 'x';
      if (inside([lon, lat], P.asia)) return (lon <= 63 && lat < 42.5) ? 'me' : (lon < 60 ? 'x' : 'asia');
      for (var k in P) if (k !== 'africa' && k !== 'arabia' && k !== 'asia' && k !== 'europe' && k !== 'madagascar' && inside([lon, lat], P[k])) return 'asia';
      return null;
    };
    // precompute land dots once
    var STEP = 1.45, DOTS = [];
    for (var lat = LAT1 - STEP / 2; lat > LAT0; lat -= STEP) {
      for (var lon = LON0 + STEP / 2; lon < LON1; lon += STEP) {
        var t = theatreOf(lon, lat); if (t) DOTS.push([lon, lat, t]);
      }
    }

    var state = { t: 'me', c: 'gulf' };
    var panel = interactive ? $('#theatre-panel') : null;
    var COL = { on: '#6D93FF', dim: '#34507A', x: '#183559', pinBg: '#0A2342', pinOff: '#6A80A3', lblOn: '#FFFFFF', lblT: '#D5DEEA', lblOff: '#8C9BB2' };
    function proj(W, H) {
      var A = interactive ? { x: 12, y: TOP, w: W - 24, h: H - TOP - 12 }
        : (W >= 960 ? { x: W * .34, y: 48, w: W * .64, h: H - 110 } : { x: 8, y: H - 330, w: W - 16, h: 290 });
      var s = Math.min(A.w / (LON1 - LON0), A.h / (LAT1 - LAT0));
      var ox = A.x + (A.w - s * (LON1 - LON0)) / 2, oy = A.y + (A.h - s * (LAT1 - LAT0)) / 2;
      return { s: s, f: function (lo, la) { return [ox + (lo - LON0) * s, oy + (LAT1 - la) * s]; } };
    }
    function draw() {
      var W = mapBox.clientWidth, H = mapBox.clientHeight; if (!W || !H) return;
      var pr = proj(W, H), f = pr.f, r = Math.max(1.1, pr.s * STEP * .3), narrow = interactive ? W < 560 : W < 700;
      var groups = { me: '', africa: '', asia: '', x: '' };
      DOTS.forEach(function (d) { var p = f(d[0], d[1]); groups[d[2]] += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r.toFixed(2) + '"/>'; });
      var path = function (pts) { return pts.map(function (q, i) { var p = f(q[0], q[1]); return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(''); };
      var pins = CORR.map(function (c) {
        var p = f(c.lon, c.lat), on = c.id === state.c, tOn = c.t === state.t;
        var label = (!narrow || on) ? '<text x="' + (p[0] + c.dx) + '" y="' + (p[1] + c.dy) + '" text-anchor="' + c.a + '" fill="' + (on ? COL.lblOn : tOn ? COL.lblT : COL.lblOff) + '" font-size="13" font-weight="' + (on ? 600 : 400) + '" style="paint-order:stroke;stroke:' + COL.pinBg + ';stroke-width:4px">' + esc(c.name) + '</text>' : '';
        var a11y = interactive ? ' tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + esc(c.name) + ' corridor"' : ' aria-hidden="true"';
        return '<g class="pin"' + a11y + ' data-id="' + c.id + '">' +
          '<circle class="hit" cx="' + p[0] + '" cy="' + p[1] + '" r="18"/>' +
          '<rect class="ring" x="' + (p[0] - 6.5) + '" y="' + (p[1] - 6.5) + '" width="13" height="13" transform="rotate(45 ' + p[0] + ' ' + p[1] + ')" fill="' + (on ? '#FFFFFF' : COL.pinBg) + '" stroke="' + (tOn ? COL.on : COL.pinOff) + '" stroke-width="1.5"/>' +
          (on && !reduce ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="10" fill="none" stroke="' + COL.on + '" stroke-width="1"><animate attributeName="r" from="9" to="26" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" from=".8" to="0" dur="2.4s" repeatCount="indefinite"/></circle>' : '') +
          label + '</g>';
      }).join('');
      var dim = COL.dim;
      mapBox.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Map of the Middle East, Africa and Asia showing Moazintel\'s three theatres and eight strategic corridors">' +
        '<g fill="' + COL.x + '">' + groups.x + '</g>' +
        ['me', 'africa', 'asia'].map(function (k) { return '<g fill="' + (k === state.t ? COL.on : dim) + '" opacity="' + (k === state.t ? .95 : .9) + '" style="transition:fill .4s">' + groups[k] + '</g>'; }).join('') +
        '<path d="' + path(ROUTE) + '" fill="none" stroke="#F1F5F2" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="2 6" class="route"/>' +
        '<path d="' + path(GULF) + '" fill="none" stroke="#F1F5F2" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="2 6" class="route"/>' +
        pins + '</svg>';
      if (interactive) $$('.pin', mapBox).forEach(function (g) {
        var go = function () { var c = CORR.filter(function (x) { return x.id === g.getAttribute('data-id'); })[0]; select(c.t, c.id, true); };
        g.addEventListener('click', go);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
      if (!reduce) {
        var off = 0;
        cancelAnimationFrame(draw.raf);
        var routes = $$('.route', mapBox);
        var tick = function () { off = (off - .25) % 80; routes.forEach(function (rt) { rt.setAttribute('stroke-dashoffset', off); }); draw.raf = requestAnimationFrame(tick); };
        draw.raf = requestAnimationFrame(tick);
      }
    }
    function renderPanel() {
      if (!panel) return;
      var th = THEATRES[state.t], c = CORR.filter(function (x) { return x.id === state.c; })[0];
      var corrs = CORR.filter(function (x) { return x.t === state.t; });
      panel.innerHTML = '<div class="swap"><p class="kick">Theatre</p><h3>' + esc(th.name) + '</h3><p class="muted" style="margin-top:8px">' + esc(th.note) + '</p></div>' +
        '<div class="corr" role="group" aria-label="Corridors in ' + esc(th.name) + '">' + corrs.map(function (x) { return '<button type="button" data-c="' + x.id + '" aria-pressed="' + (x.id === state.c) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' +
        (c ? '<p class="swap" style="font-size:15px">' + esc(c.d) + '</p>' : '') +
        '<div class="swap"><p class="kick" style="margin-bottom:8px">Coverage we offer here</p><ul>' + th.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>' +
        '<a class="link-accent" href="reports.html?type=' + encodeURIComponent('Geopolitical & Regulatory Market Brief') + '">Commission a brief for this theatre <svg class="arr" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8h11M9 4l4 4-4 4"/></svg></a>';
      $$('[data-c]', panel).forEach(function (b) { b.addEventListener('click', function () { select(state.t, b.getAttribute('data-c'), false); }); });
      $$('.map-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-t') === state.t)); });
    }
    function select(t, c, fromMap) {
      if (!c) c = CORR.filter(function (x) { return x.t === t; })[0].id;
      state.t = t; state.c = c; draw(); renderPanel();
      if (fromMap) { var g = $('.pin[data-id="' + c + '"]', mapBox); if (g) g.focus({ preventScroll: true }); }
    }
    if (interactive) $$('.map-tabs button').forEach(function (b) { b.addEventListener('click', function () { select(b.getAttribute('data-t'), null, false); }); });
    if (!interactive && !reduce) {
      var order = ['me', 'africa', 'asia'], idx = 0;
      setInterval(function () { if (document.hidden) return; idx = (idx + 1) % 3; state.t = order[idx]; state.c = CORR.filter(function (x) { return x.t === state.t; })[0].id; draw(); }, 4200);
    }
    if (interactive) { var img = new Image();
    img.onload = function () { mapBox.parentNode.classList.add('has-img'); mapBox.parentNode.style.setProperty('--map-img', 'url(assets/hero-map.jpg)'); };
    img.src = 'assets/hero-map.jpg'; }
    var roMap = new ResizeObserver(function () { draw(); }); roMap.observe(mapBox);
    renderPanel();
  }
  var theatreBox = $('#theatre-map'); if (theatreBox) initMap(theatreBox, true);
  var heroBox = $('#hero-map'); if (heroBox) initMap(heroBox, false);

  /* ---------- portrait fallback ---------- */
  $$('img[data-fallback]').forEach(function (im) {
    var fail = function () { im.hidden = true; var fb = im.parentNode.querySelector('.fallback'); if (fb) fb.hidden = false; };
    if (im.complete && im.naturalWidth === 0) fail(); else im.addEventListener('error', fail);
  });
})();

/* ================= premium layer ================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* headline: wrap each word so it can rise out of a mask */
  $$('[data-split]').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/[&<>]/g, '') + '</span></span>'; }).join(' ');
  });

  /* scroll reveal: content is visible without JS; only what has not been seen yet is hidden */
  if ('IntersectionObserver' in window && !reduce) {
    var targets = $$('.sec-head, .facts>div, .receive>div, .dx, .map-shell, .step, .matrix>div, .principles>div, .fmt, .cap, .svc, .lang, .faq, .closing, .masthead, .mast-intro, .two>div, .connect>div, .ledger .row');
    var fold = window.innerHeight;
    document.documentElement.classList.add('rv');
    targets.forEach(function (el) {
      var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.classList.add('r'); el.style.setProperty('--rd', String(Math.min(sib, 6)));
      if (el.getBoundingClientRect().top < fold * .92) el.classList.add('in');
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    targets.forEach(function (el) { if (!el.classList.contains('in')) io.observe(el); });
    window.addEventListener('beforeprint', function () { targets.forEach(function (el) { el.classList.add('in'); }); });
  }

  /* discipline explorer tabs */
  var tabs = $$('.dx-list [role=tab]');
  if (tabs.length) {
    var pick = function (t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
      });
      if (focus) t.focus();
      if (window.innerWidth < 900) t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0];
        if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); pick(n, true); }
      });
    });
  }

  /* cursor spotlight on cards */
  if (window.matchMedia && matchMedia('(hover: hover)').matches) {
    $$('.fmt, .cap, .dx-panels, .form').forEach(function (c) {
      c.classList.add('spot');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* hero: scroll cue and a gentle parallax on the map */
  var hero = $('.geo-hero'), hmap = $('#hero-map'), cue = null;
  if (hero) { cue = document.createElement('div'); cue.className = 'scroll-cue'; cue.setAttribute('aria-hidden', 'true'); hero.appendChild(cue); }
  if (hero && hmap && !reduce) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, h = hero.offsetHeight;
        if (y < h) { hmap.style.transform = 'translate3d(0,' + (y * .18).toFixed(1) + 'px,0)'; if (cue) cue.style.opacity = String(Math.max(0, 1 - y / 200)); }
        ticking = false;
      });
    }, { passive: true });
  }

  /* builder progress meter and preview pulse */
  var b = $('#builder');
  if (b) {
    var fill = $('#bprog-fill'), label = $('#bprog-label'), card = $('.preview .dossier'), last = -1;
    var count = function () {
      var c = 0;
      ['type', 'region', 'timeline'].forEach(function (n) { if (b.querySelector('input[name="' + n + '"]:checked')) c++; });
      ['brief', 'name', 'email'].forEach(function (n) { var el = b.elements[n]; if (el && el.value.trim()) c++; });
      fill.style.width = (c / 6 * 100) + '%';
      label.textContent = c === 6 ? 'Ready to send' : c + ' of 6 details added';
      if (c !== last && last !== -1 && card && !reduce) { card.classList.toggle('flash', false); void card.offsetWidth; card.classList.add('flash'); }
      last = c;
    };
    b.addEventListener('input', count); b.addEventListener('change', count); count();
    $$('[data-pick]').forEach(function (x) { x.addEventListener('click', function () { setTimeout(count, 0); }); });
  }

  /* phone sticky call to action: after the first screen, hidden near forms and the footer */
  var mcta = $('.mcta');
  if (mcta) {
    var blockers = $$('#connect, #commission, .site-foot, .geo-hero'), near = {};
    var update = function () {
      var blocked = Object.keys(near).some(function (k) { return near[k]; });
      mcta.classList.toggle('show', window.scrollY > window.innerHeight * .5 && !blocked);
    };
    if ('IntersectionObserver' in window) {
      var bo = new IntersectionObserver(function (es) { es.forEach(function (e) { near[blockers.indexOf(e.target)] = e.isIntersecting; }); update(); });
      blockers.forEach(function (el) { bo.observe(el); });
    }
    window.addEventListener('scroll', update, { passive: true }); update();
    mcta.setAttribute('aria-hidden', 'false'); mcta.tabIndex = 0;
  }
})();
