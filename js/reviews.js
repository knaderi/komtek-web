/* KomTek — live Google + Trustpilot reviews
 *
 * Top bar (every page): compact Google rating + Trustpilot stars.
 * Homepage (#reviews): rating summary, latest Google reviews, Trustpilot box.
 *
 * Google data comes from /reviews.php (Google Places API, cached 3h).
 * Trustpilot uses the free TrustBox widget, which updates itself.
 */
(function () {
  'use strict';

  /* ---- Trustpilot settings ----
   * Trustpilot Business → Integrations → TrustBox library. Pick a free
   * widget and copy data-businessunit-id and data-template-id from its code.
   * TrustBoxes only render on the website registered in Trustpilot.
   * useRatingWidgets: true swaps the hand-typed count for live Micro/Mini
   * widgets (needs komtek.co.uk on the account and those templates).  */
  var TRUSTPILOT = {
    businessUnitId: '6317cb524c2f139b92fbb98c',
    profileUrl: 'https://uk.trustpilot.com/review/komtekworld.com',
    reviewCount: 16,   // typed in by hand — update when it changes
    useRatingWidgets: false,
    topbarTemplate:    '5419b732fbfb950b10de65e5',   // Micro Star
    homeTemplate:      '53aa8807dec7e10d38f59f36',   // Mini
    collectorTemplate: '56278e9abfbbba0bdcd568bc'    // Review Collector (free)
  };

  var ENDPOINT = '/reviews.php';
  var G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  var TP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#00B67A" d="M12 1.5l2.8 8.6h9L16.5 15.4l2.8 8.6L12 18.7 4.7 24l2.8-8.6L.2 10.1h9z"/></svg>';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
  function link(href, cls) {
    var a = el('a', cls);
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function stars(rating, cls) {
    var wrap = el('span', 'rv-stars' + (cls ? ' ' + cls : ''));
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', rating + ' out of 5 stars');
    var pct = Math.max(0, Math.min(100, rating / 5 * 100));
    wrap.innerHTML = '<span class="rv-stars-bg">★★★★★</span><span class="rv-stars-fg" style="width:' + pct + '%">★★★★★</span>';
    return wrap;
  }

  /* ---- Trustpilot TrustBox ---- */
  var tpLoading = null;
  function loadTrustpilot() {
    if (tpLoading) return tpLoading;
    tpLoading = new Promise(function (resolve) {
      if (window.Trustpilot) return resolve();
      var s = document.createElement('script');
      s.src = 'https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js';
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { resolve(); };
      document.head.appendChild(s);
    });
    return tpLoading;
  }
  function trustBox(template, theme, height, width) {
    var box = el('div', 'trustpilot-widget');
    box.setAttribute('data-locale', 'en-GB');
    box.setAttribute('data-template-id', template);
    box.setAttribute('data-businessunit-id', TRUSTPILOT.businessUnitId);
    box.setAttribute('data-style-height', height);
    box.setAttribute('data-style-width', width);
    box.setAttribute('data-theme', theme);
    var fallback = link(TRUSTPILOT.profileUrl, '');
    fallback.textContent = 'Trustpilot';
    box.appendChild(fallback);
    loadTrustpilot().then(function () {
      if (window.Trustpilot) window.Trustpilot.loadFromElement(box, true);
    });
    return box;
  }
  function trustpilotTopbar() {
    if (TRUSTPILOT.useRatingWidgets && TRUSTPILOT.businessUnitId) {
      var w = el('span', 'rv-top-item rv-top-tp');
      w.appendChild(trustBox(TRUSTPILOT.topbarTemplate, 'dark', '20px', '100%'));
      return w;
    }
    if (!TRUSTPILOT.profileUrl) return null;
    var a = link(TRUSTPILOT.profileUrl, 'rv-top-item');
    a.innerHTML = TP_ICON;
    a.appendChild(el('span', 'rv-top-label', 'Trustpilot'));
    if (TRUSTPILOT.reviewCount) {
      a.appendChild(el('span', 'rv-top-label', '(' + TRUSTPILOT.reviewCount + ')'));
      a.setAttribute('aria-label', 'Read our ' + TRUSTPILOT.reviewCount + ' reviews on Trustpilot');
    } else {
      a.setAttribute('aria-label', 'Read our reviews on Trustpilot');
    }
    return a;
  }

  /* ---- Top bar ---- */
  function renderTopbar(g) {
    var bar = document.querySelector('.topbar-inner');
    if (!bar) return;
    var wrap = el('div', 'topbar-reviews');
    if (g && g.count) {
      var a = link(safeUrl(g.url) || 'https://www.google.com/search?q=KomTek+reviews', 'rv-top-item');
      a.setAttribute('aria-label', 'Rated ' + g.rating + ' out of 5 from ' + g.count + ' Google reviews');
      a.innerHTML = G_ICON;
      a.appendChild(el('strong', 'rv-top-score', g.rating.toFixed(1)));
      a.appendChild(stars(g.rating));
      a.appendChild(el('span', 'rv-top-label', '(' + g.count + ')'));
      wrap.appendChild(a);
    }
    var tp = trustpilotTopbar();
    if (tp) wrap.appendChild(tp);
    if (!wrap.children.length) return;
    bar.insertBefore(wrap, bar.firstChild);
    bar.classList.add('has-reviews');
  }

  /* ---- Homepage section ---- */
  function reviewCard(r) {
    var card = el('article', 'rv-card');
    var head = el('div', 'rv-card-head');
    var photo = safeUrl(r.photo);
    if (photo) {
      var img = el('img', 'rv-avatar');
      img.src = photo; img.alt = ''; img.width = 40; img.height = 40;
      img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      head.appendChild(img);
    } else {
      head.appendChild(el('span', 'rv-avatar rv-avatar-letter', (r.author || '?').charAt(0).toUpperCase()));
    }
    var who = el('div', 'rv-who');
    who.appendChild(el('strong', '', r.author));
    who.appendChild(el('span', 'rv-when', r.when));
    head.appendChild(who);
    var g = el('span', 'rv-src'); g.innerHTML = G_ICON; g.title = 'Posted on Google';
    head.appendChild(g);
    card.appendChild(head);
    card.appendChild(stars(r.rating));
    var p = el('p', 'rv-text', r.text);
    card.appendChild(p);
    var url = safeUrl(r.url);
    if (url && r.text.length > 260) {
      var more = link(url, 'rv-more'); more.textContent = 'Read more on Google';
      card.appendChild(more);
    }
    return card;
  }

  /* ---- Review carousel: one row, auto-advances one card at a time ----
   * Cards per view come from the CSS variable --per (3 / 2 / 1).          */
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="15,18 9,12 15,6"/></svg>';
  function carousel(track) {
    var cards = track.children;
    if (!cards.length) return;
    var wrap = el('div', 'rv-carousel');
    var view = el('div', 'rv-viewport');
    track.parentNode.insertBefore(wrap, track);
    view.appendChild(track);
    var prev = el('button', 'carousel-btn rv-prev'); prev.innerHTML = ARROW;
    var next = el('button', 'carousel-btn rv-next'); next.innerHTML = ARROW;
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous review');
    next.setAttribute('aria-label', 'Next review');
    wrap.appendChild(prev); wrap.appendChild(view); wrap.appendChild(next);
    wrap.setAttribute('aria-roledescription', 'carousel');

    var index = 0, timer = null;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function perView() { return parseInt(getComputedStyle(track).getPropertyValue('--per'), 10) || 1; }
    function maxIndex() { return Math.max(0, cards.length - perView()); }
    function go(i) {
      var max = maxIndex();
      index = i > max ? 0 : (i < 0 ? max : i);
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.style.transform = 'translateX(-' + index * (cards[0].offsetWidth + gap) + 'px)';
      prev.style.display = next.style.display = max === 0 ? 'none' : '';
    }
    function stop() { clearInterval(timer); timer = null; }
    function start() { if (!still && !timer && maxIndex() > 0) timer = setInterval(function () { go(index + 1); }, 5000); }

    prev.addEventListener('click', function () { stop(); go(index - 1); start(); });
    next.addEventListener('click', function () { stop(); go(index + 1); start(); });
    wrap.addEventListener('mouseenter', stop);
    wrap.addEventListener('mouseleave', start);
    wrap.addEventListener('focusin', stop);
    wrap.addEventListener('focusout', start);
    window.addEventListener('resize', function () {
      track.style.transition = 'none'; go(index);
      requestAnimationFrame(function () { track.style.transition = ''; });
    }, { passive: true });
    go(0);
    start();
  }

  function renderHome(g) {
    var section = document.getElementById('reviews');
    if (!section) return;
    var summary = section.querySelector('.rv-summary');
    var grid = section.querySelector('.rv-grid');
    var actions = section.querySelector('.rv-actions');
    var shown = false;

    if (g && g.count) {
      var card = el('div', 'rv-summary-card');
      var top = el('div', 'rv-summary-top'); top.innerHTML = G_ICON;
      top.appendChild(el('span', '', 'Google Reviews'));
      card.appendChild(top);
      var score = el('div', 'rv-summary-score');
      score.appendChild(el('strong', '', g.rating.toFixed(1)));
      score.appendChild(stars(g.rating, 'rv-stars-lg'));
      card.appendChild(score);
      card.appendChild(el('span', 'rv-summary-count', 'Based on ' + g.count + ' reviews'));
      summary.appendChild(card);

      (g.reviews || []).forEach(function (r) { grid.appendChild(reviewCard(r)); });

      carousel(grid);

      var read = link(safeUrl(g.url) || '#', 'btn btn-outline');
      read.textContent = 'Read all ' + g.count + ' reviews';
      var write = link(safeUrl(g.reviewUrl) || '#', 'btn btn-primary');
      write.textContent = 'Leave us a review';
      actions.appendChild(read); actions.appendChild(write);
      shown = true;
    }

    if (TRUSTPILOT.useRatingWidgets && TRUSTPILOT.businessUnitId) {
      var tpCard = el('div', 'rv-summary-card rv-summary-tp');
      tpCard.appendChild(trustBox(TRUSTPILOT.homeTemplate, 'light', '150px', '100%'));
      summary.appendChild(tpCard);
      shown = true;
    } else if (TRUSTPILOT.profileUrl && TRUSTPILOT.reviewCount) {
      var tpCardLink = link(TRUSTPILOT.profileUrl, 'rv-summary-card rv-summary-tp-card');
      var tpTop = el('div', 'rv-summary-top'); tpTop.innerHTML = TP_ICON;
      tpTop.appendChild(el('span', '', 'Trustpilot Reviews'));
      tpCardLink.appendChild(tpTop);
      var tpScore = el('div', 'rv-summary-score');
      tpScore.appendChild(el('strong', '', String(TRUSTPILOT.reviewCount)));
      tpScore.appendChild(el('span', 'rv-summary-unit', 'reviews'));
      tpCardLink.appendChild(tpScore);
      tpCardLink.appendChild(el('span', 'rv-summary-count rv-summary-go', 'Read them on Trustpilot →'));
      summary.appendChild(tpCardLink);
      shown = true;
    } else if (TRUSTPILOT.profileUrl) {
      var tpLink = link(TRUSTPILOT.profileUrl, 'rv-summary-card rv-summary-tp-link');
      tpLink.innerHTML = TP_ICON;
      tpLink.appendChild(el('span', '', 'Read our reviews on Trustpilot'));
      summary.appendChild(tpLink);
      shown = true;
    }

    // "Review us on Trustpilot" button (free Review Collector TrustBox)
    if (TRUSTPILOT.businessUnitId && TRUSTPILOT.collectorTemplate) {
      var collector = el('div', 'rv-tp-collector');
      collector.appendChild(trustBox(TRUSTPILOT.collectorTemplate, 'light', '52px', '100%'));
      section.querySelector('.container').appendChild(collector);
      shown = true;
    }

    if (shown) section.hidden = false;
  }

  function init(data) {
    var g = data && data.google;
    renderTopbar(g);
    renderHome(g);
  }

  fetch(ENDPOINT, { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; })
    .then(init);
})();
