/* kevin's blog: click sounds, sound toggle, post window, listing filters. */
(function () {
  var doc = document, root = doc.documentElement;

  // ---------- click sound ----------
  var actx = null, noise = null;
  function soundOn() { try { return localStorage.getItem('kb-sound') !== 'off'; } catch (e) { return true; } }
  function click() {
    if (!soundOn()) return;
    try {
      var ctx = actx || (actx = new (window.AudioContext || window.webkitAudioContext)());
      if (ctx.state === 'suspended') ctx.resume();
      if (!noise) {
        var n = Math.floor(ctx.sampleRate * 0.05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        noise = b;
      }
      var t = ctx.currentTime + 0.002, j = 1 + (Math.random() - 0.5) * 0.12;
      var out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
      // one burst of noise shaped by a filter: (start, length, filter type, freq, Q, level)
      function hit(at, len, type, freq, q, level) {
        var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noise; f.type = type; f.frequency.value = freq * j; f.Q.value = q;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(level, at + 0.0015);
        g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        s.connect(f); f.connect(g); g.connect(out);
        s.start(at, Math.random() * 0.02); s.stop(at + len + 0.01);
      }
      hit(t, 0.012, 'bandpass', 3300, 2.2, 0.45);          // switch click
      hit(t + 0.006, 0.05, 'bandpass', 1450, 3.5, 0.5);     // keycap bottoming out
      hit(t + 0.006, 0.045, 'bandpass', 2200, 5, 0.28);
      hit(t + 0.006, 0.035, 'lowpass', 700, 0.7, 0.26);
      hit(t + 0.085, 0.03, 'bandpass', 1750, 3.5, 0.22);    // key returning
    } catch (e) {}
  }
  // only buttons, filters and post cards click, not the rest of the page
  doc.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest('button, .kb-btn, .navbar .nav-link, .kb-card');
    if (el && !el.hasAttribute('data-nosound')) click();
  });
  // post cards open a new page, which would cut the click off, so wait a beat before leaving.
  // new-tab clicks (ctrl/cmd/shift/middle) go straight through.
  doc.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('a.kb-card');
    if (!card || !soundOn() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (e.detail === 0) click();   // Enter key on a focused card: no pointerdown fired
    e.preventDefault();
    setTimeout(function () { location.href = card.href; }, 110);
  });

  // ---------- sound toggle (top right) ----------
  var ICON_ON = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6 H5 L9 2.5 V13.5 L5 10 H2 Z" fill="#14181F"/><path d="M11 5.5 Q12.6 8 11 10.5 M12.8 3.6 Q15.6 8 12.8 12.4" stroke="#14181F" stroke-width="1.5" fill="none" stroke-linecap="square"/></svg>';
  var ICON_OFF = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6 H5 L9 2.5 V13.5 L5 10 H2 Z" fill="#14181F"/><path d="M11 6 L15 10 M15 6 L11 10" stroke="#14181F" stroke-width="1.6" stroke-linecap="square"/></svg>';
  var toggle = doc.createElement('button');
  toggle.className = 'kb-btn kb-sq kb-sound';
  toggle.setAttribute('data-nosound', '');
  function paint() {
    var on = soundOn(), label = on ? 'Turn click sounds off' : 'Turn click sounds on';
    toggle.innerHTML = on ? ICON_ON : ICON_OFF;
    toggle.setAttribute('aria-label', label); toggle.title = label;
  }
  toggle.addEventListener('click', function () {
    var next = !soundOn();
    try { localStorage.setItem('kb-sound', next ? 'on' : 'off'); } catch (e) {}
    paint(); if (next) click();
  });
  paint();
  var navRow = doc.querySelector('.navbar .navbar-collapse') || doc.querySelector('.navbar .navbar-container');
  if (navRow) navRow.appendChild(toggle);

  // reading time on post pages: about 230 words a minute
  var rt = doc.querySelector('.kb-readtime'), main = doc.querySelector('main.content');
  if (rt && main) {
    var words = (main.innerText || '').split(/\s+/).length;
    rt.textContent = Math.max(1, Math.round(words / 230)) + ' min read';
  }

  // ---------- post page: wrap the article in a window with a chrome title bar ----------
  var content = doc.getElementById('quarto-content');
  if (root.classList.contains('kb-post') && content) {
    var win = doc.createElement('div'); win.className = 'kb-window';
    content.parentNode.insertBefore(win, content);
    var bar = doc.createElement('div'); bar.className = 'kb-bar';
    var parts = location.pathname.replace(/\/(index\.html)?$/, '').split('/').filter(Boolean);
    var topic = (content.querySelector('[data-kb-topic]') || {}).getAttribute
      ? content.querySelector('[data-kb-topic]').getAttribute('data-kb-topic') : '';
    var slug = (parts[parts.length - 1] || '').replace(/\.html$/, '').replace(/^\d{4}-\d{2}(-\d{2})?-/, '');
    var path = ['posts'].concat(topic ? [topic.toLowerCase()] : []).concat([slug]).join(' / ');
    bar.innerHTML =
      '<img src="/assets/chrome-bar.webp" alt="" aria-hidden="true">' +
      '<canvas aria-hidden="true"></canvas>' +
      '<span class="kb-path"></span>' +
      '<a class="kb-btn kb-close" href="/" aria-label="Close post and go back" title="Close (Esc)">' +
      '<svg width="12.5" height="12.5" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2 L12 12 M12 2 L2 12" stroke="#14181F" stroke-width="2.4" stroke-linecap="square" fill="none"/></svg></a>';
    bar.querySelector('.kb-path').textContent = path;
    win.appendChild(bar); win.appendChild(content);

    // X goes back to where the reader was (their scroll spot on the list), or home if they arrived directly
    function close(e) {
      var fromSite = doc.referrer && doc.referrer.indexOf(location.origin) === 0;
      if (fromSite && history.length > 1) { if (e) e.preventDefault(); history.back(); }
    }
    bar.querySelector('.kb-close').addEventListener('click', close);
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        var fromSite = doc.referrer && doc.referrer.indexOf(location.origin) === 0;
        if (fromSite && history.length > 1) history.back(); else location.href = '/';
      }
    });
    if (window.liquidChrome) liquidChrome(bar.querySelector('canvas'), { speed: 0.8 });
  }

  // ---------- posts listing: topic / type filters and timeline / grid view ----------
  var list = doc.querySelector('.kb-list');
  if (list) {
    var cards = [].slice.call(list.querySelectorAll('.kb-card'));
    var empty = doc.querySelector('.kb-empty'), count = doc.querySelector('.kb-count');
    var state = { topic: 'All', type: 'All' };
    function apply() {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (state.topic === 'All' || c.dataset.topic === state.topic) && (state.type === 'All' || c.dataset.type === state.type);
        c.hidden = !ok; if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      if (count) count.textContent = shown + (shown === 1 ? ' post' : ' posts');
    }
    // build pills from the topics and types the posts actually use
    function uniq(key) {
      var seen = {}; cards.forEach(function (c) { if (c.dataset[key]) seen[c.dataset[key]] = 1; });
      return Object.keys(seen).sort();
    }
    function pills(rowSel, key) {
      var row = doc.querySelector(rowSel); if (!row) return;
      ['All'].concat(uniq(key)).forEach(function (v) {
        var b = doc.createElement('button'), spacer = row.querySelector('.kb-spacer');
        b.className = 'kb-pill' + (v === 'All' ? ' on' : ''); b.textContent = v;
        if (key === 'topic' && v !== 'All') b.setAttribute('data-topic', v), b.style.setProperty('--pill', 'var(--accent)');
        b.addEventListener('click', function () {
          state[key] = v;
          [].forEach.call(row.querySelectorAll('.kb-pill'), function (p) { p.classList.toggle('on', p === b); });
          apply();
        });
        row.insertBefore(b, spacer);
      });
    }
    pills('.kb-topic', 'topic'); pills('.kb-type', 'type');
    // timeline / grid, remembered between visits
    var views = [].slice.call(doc.querySelectorAll('.kb-view .kb-pill'));
    function setView(v) {
      list.classList.toggle('grid', v === 'grid');
      views.forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); });
      try { localStorage.setItem('kb-view', v); } catch (e) {}
    }
    views.forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
    var saved = 'timeline'; try { saved = localStorage.getItem('kb-view') || 'timeline'; } catch (e) {}
    setView(saved); apply();
  }
})();
