// Trade the Structure, landing page: the 3D book, the live chart behind the hero, the counters, the
// chapter explorer, the position-size calculator, the before/after chart and the figure viewer.
// Every part is an enhancement: the page reads and works without this file.
(function () {
  "use strict";
  var doc = document.documentElement;
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = mqReduce.matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; } }
  function onView(el, cb, opts) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting, io); }); }, opts || { threshold: 0.2 });
    io.observe(el);
  }

  /* ------------------------------------------------------------ reading progress */
  var bar = document.querySelector(".progress");
  if (bar) {
    var ticking = false;
    var setP = function () {
      ticking = false;
      var max = doc.scrollHeight - window.innerHeight;
      bar.style.setProperty("--p", max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(setP); } }, { passive: true });
    setP();
  }

  /* ------------------------------------------------------------ the candles behind the hero (synthetic data) */
  var cv = document.querySelector(".hero__chart");
  if (cv && cv.getContext) {
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, step = 14, candles = [], price = 100, swing = 1, legLeft = 8, chartOn = false, lastAdd = 0;
    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var next = function () {
      // a rising market in legs: impulses up, shorter pullbacks down (illustration only)
      if (--legLeft <= 0) { swing = -swing; legLeft = swing > 0 ? 6 + Math.floor(rnd() * 6) : 3 + Math.floor(rnd() * 4); }
      var o = price, drift = swing > 0 ? 0.9 : -0.75;
      var c = o + drift + (rnd() - 0.5) * 1.6;
      var h = Math.max(o, c) + rnd() * 0.9, l = Math.min(o, c) - rnd() * 0.9;
      price = c;
      return { o: o, h: h, l: l, c: c };
    };
    var size = function () {
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      step = W < 640 ? 10 : 14;
      var need = Math.ceil(W / step) + 2;
      if (candles.length < need) { while (candles.length < (reduce ? need : Math.floor(need * 0.55))) candles.push(next()); }
      draw();
    };
    var draw = function () {
      ctx.clearRect(0, 0, W, H);
      if (!candles.length) return;
      var n = Math.min(candles.length, Math.ceil(W / step) + 1), list = candles.slice(-n);
      var hi = -Infinity, lo = Infinity;
      list.forEach(function (k) { hi = Math.max(hi, k.h); lo = Math.min(lo, k.l); });
      var top = H * 0.30, bot = H * 0.94, span = Math.max(hi - lo, 1);
      var y = function (v) { return bot - (v - lo) / span * (bot - top); };
      var x0 = W - list.length * step;
      ctx.lineWidth = 1;
      list.forEach(function (k, i) {
        var x = Math.round(x0 + i * step + step / 2) + 0.5, up = k.c >= k.o;
        ctx.strokeStyle = up ? "rgba(15,26,43,.16)" : "rgba(15,26,43,.13)";
        ctx.fillStyle = up ? "rgba(246,243,236,.6)" : "rgba(15,26,43,.10)";
        ctx.beginPath(); ctx.moveTo(x, y(k.h)); ctx.lineTo(x, y(k.l)); ctx.stroke();
        var yt = y(Math.max(k.o, k.c)), yb = y(Math.min(k.o, k.c)), bw = step * 0.56;
        ctx.fillRect(x - bw / 2, yt, bw, Math.max(1, yb - yt));
        ctx.strokeRect(x - bw / 2, yt, bw, Math.max(1, yb - yt));
      });
      var last = list[list.length - 1], ly = Math.round(y(last.c)) + 0.5;
      ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(217,154,30,.55)";
      ctx.beginPath(); ctx.moveTo(Math.max(x0, W * 0.6), ly); ctx.lineTo(W, ly); ctx.stroke(); ctx.setLineDash([]);
    };
    var loop = function (t) {
      if (!chartOn) return;
      if (t - lastAdd > 420) { lastAdd = t; candles.push(next()); if (candles.length > 400) candles.splice(0, 200); draw(); }
      requestAnimationFrame(loop);
    };
    size();
    window.addEventListener("resize", function () { clearTimeout(size.t); size.t = setTimeout(size, 150); });
    if (!reduce) {
      onView(cv, function (vis) { if (vis && !chartOn && !document.hidden) { chartOn = true; requestAnimationFrame(loop); } else if (!vis) chartOn = false; }, { threshold: 0 });
      document.addEventListener("visibilitychange", function () { if (document.hidden) chartOn = false; else if (!chartOn) { chartOn = true; requestAnimationFrame(loop); } });
    }
  }

  /* ------------------------------------------------------------ the hero's numbers count up once */
  var counts = document.querySelectorAll("[data-count]");
  if (counts.length && !reduce) {
    onView(counts[0], function (vis, io) {
      if (!vis) return;
      if (io) io.disconnect();
      counts.forEach(function (el) {
        var end = +el.getAttribute("data-count"), t0 = performance.now(), dur = 1500;
        el.textContent = "0";
        var tick = function (t) {
          var k = clamp((t - t0) / dur, 0, 1), e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
          el.textContent = String(Math.round(end * e));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
  }

  /* ------------------------------------------------------------ buttons lean a little toward the pointer */
  if (fine && !reduce) {
    document.querySelectorAll("[data-magnetic]").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty("--mx", clamp((e.clientX - r.left - r.width / 2) * 0.16, -6, 6).toFixed(1) + "px");
        b.style.setProperty("--my", clamp((e.clientY - r.top - r.height / 2) * 0.22, -4, 4).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", function () { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
    });
  }

  /* ------------------------------------------------------------ the 3D paperback */
  var stage = document.querySelector("[data-book]");
  if (stage) {
    doc.classList.add("js-book");
    var book = stage.querySelector(".book"), body = stage.querySelector(".book__body"), flt = stage.querySelector(".book__float");
    var cover = stage.querySelector(".book__cover"), shadow = stage.querySelector(".book__shadow");
    var btnTurn = stage.querySelector("[data-book-turn]"), btnOpen = stage.querySelector("[data-book-open]");
    var hero = stage.closest(".hero") || stage;
    var REST_Y = 28, REST_X = 5;
    var S = { ry: { x: REST_Y, v: 0, t: REST_Y }, rx: { x: REST_X, v: 0, t: REST_X }, op: { x: 0, v: 0, t: 0 } };
    var pose = "front", open = false, drag = null, tilt = { x: 0, y: 0 }, running = false, visible = true, t0 = performance.now();
    if (store("tts-book-used") === "1") stage.classList.add("is-used");
    var used = function () { if (!stage.classList.contains("is-used")) { stage.classList.add("is-used"); store("tts-book-used", "1"); } };
    var restY = function () { return open ? 10 : pose === "back" ? 180 - REST_Y : REST_Y; };
    var setTargets = function () {
      if (drag && drag.moved) return;
      var base = restY();
      // the nearest turn of the resting angle, so a release after a long drag never spins the long way round
      var k = Math.round((S.ry.x - base) / 360);
      S.ry.t = base + k * 360 + (open || reduce ? 0 : tilt.x * 12);
      S.rx.t = REST_X - (reduce ? 0 : tilt.y * 7);
      S.op.t = open ? -158 : 0;
    };
    var render = function (time) {
      var fy = 0;
      if (!reduce && !drag) fy = Math.sin((time - t0) / 1000 * 1.25) * 7;
      body.style.setProperty("--ry", S.ry.x.toFixed(2) + "deg");
      body.style.setProperty("--rx", S.rx.x.toFixed(2) + "deg");
      cover.style.setProperty("--open", S.op.x.toFixed(2) + "deg");
      cover.style.setProperty("--glare", (0.05 + 0.07 * Math.max(0, Math.sin(S.ry.x * Math.PI / 180))).toFixed(3));
      flt.style.setProperty("--fy", fy.toFixed(2) + "px");
      shadow.style.setProperty("--sx", (1 - fy / 70).toFixed(3));
    };
    var settled = function () {
      return ["ry", "rx", "op"].every(function (k) { return Math.abs(S[k].x - S[k].t) < 0.05 && Math.abs(S[k].v) < 0.05; });
    };
    var last = 0;
    var frame = function (time) {
      if (!running) return;
      var dt = clamp((time - (last || time)) / 1000, 0, 1 / 30); last = time;
      setTargets();
      ["ry", "rx", "op"].forEach(function (k) {
        var s = S[k];
        if (drag && drag.moved && k !== "op") return;
        if (reduce) { s.x = s.t; s.v = 0; return; }
        var stiff = k === "op" ? 120 : 140, damp = k === "op" ? 20 : 17;
        s.v += (stiff * (s.t - s.x) - damp * s.v) * dt;
        s.x += s.v * dt;
      });
      render(time);
      if (reduce && settled() && !drag) { running = false; return; }
      if (!visible) { running = false; return; }
      requestAnimationFrame(frame);
    };
    var wake = function () { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } };
    onView(hero, function (vis) { visible = vis; if (vis) wake(); }, { threshold: 0 });
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; if (visible) wake(); });

    if (fine) {
      hero.addEventListener("pointermove", function (e) {
        if (drag) return;
        var r = book.getBoundingClientRect();
        tilt.x = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
        tilt.y = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1);
        wake();
      });
      hero.addEventListener("pointerleave", function () { tilt.x = 0; tilt.y = 0; wake(); });
    }

    book.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ry: S.ry.x, rx: S.rx.x, moved: false, lx: e.clientX, lt: performance.now(), vx: 0 };
      wake();
    });
    book.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.moved = true; book.classList.add("is-dragging");
        try { book.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
        used();
      }
      var now = performance.now();
      drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
      S.ry.x = drag.ry + dx * 0.5; S.ry.v = 0;
      S.rx.x = clamp(drag.rx - dy * 0.22, -28, 28); S.rx.v = 0;
      if (reduce) render(now);
      e.preventDefault();
    });
    var release = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var moved = drag.moved, vx = drag.vx;
      drag = null; book.classList.remove("is-dragging");
      if (moved) { S.ry.v = clamp(vx * 500, -900, 900); setTargets(); wake(); }
      else if (e && e.type === "pointerup") toggleOpen();
    };
    book.addEventListener("pointerup", release);
    book.addEventListener("pointercancel", function (e) { if (drag && e.pointerId === drag.id) { drag = null; book.classList.remove("is-dragging"); wake(); } });
    book.addEventListener("dragstart", function (e) { e.preventDefault(); });

    var syncButtons = function () {
      stage.classList.toggle("is-open", open);
      btnOpen.setAttribute("aria-pressed", open ? "true" : "false");
      btnOpen.querySelector("span").textContent = open ? "Close the cover" : "Open the cover";
      btnTurn.querySelector("span").textContent = pose === "back" ? "Show the front" : "Show the back";
    };
    var toggleOpen = function () { open = !open; if (open) pose = "front"; used(); syncButtons(); wake(); };
    btnOpen.addEventListener("click", toggleOpen);
    btnTurn.addEventListener("click", function () { open = false; pose = pose === "back" ? "front" : "back"; used(); syncButtons(); wake(); });
    render(performance.now());
    wake();
  }

  /* ------------------------------------------------------------ the cluttered and the clean chart */
  document.querySelectorAll("[data-compare]").forEach(function (box) {
    var r = box.parentNode.querySelector(".compare__range");
    if (!r) return;
    var set = function () { box.style.setProperty("--pos", r.value + "%"); };
    r.addEventListener("input", set); set();
    var dragging = false;
    var fromX = function (e) { var b = box.getBoundingClientRect(); r.value = Math.round(clamp((e.clientX - b.left) / b.width, 0, 1) * 100); set(); };
    box.addEventListener("pointerdown", function (e) { dragging = true; fromX(e); });
    box.addEventListener("pointermove", function (e) { if (dragging) fromX(e); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { box.addEventListener(ev, function () { dragging = false; }); });
  });

  /* ------------------------------------------------------------ the chapter explorer */
  var ex = document.getElementById("chapters");
  if (ex && ex.querySelector(".climb")) {
    doc.classList.add("js-explorer");
    var climb = ex.querySelector(".climb");
    var tabs = Array.prototype.slice.call(ex.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(ex.querySelectorAll('[role="tabpanel"]'));
    onView(climb, function (vis, io) { if (vis) { climb.classList.add("is-in"); if (io) io.disconnect(); } }, { threshold: 0.4 });
    if (reduce) climb.classList.add("is-in");
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
    var q = document.getElementById("ch-q"), count = ex.querySelector(".explorer__count"), results = document.getElementById("ch-results");
    var chs = Array.prototype.slice.call(ex.querySelectorAll(".ch"));
    var escRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    var escHtml = function (t) { return t.replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); };
    var mark = function (t, re) { return escHtml(t).replace(re, "<mark>$1</mark>"); };
    // open a chapter in its part: select the part, unfold the chapter, bring it into view
    var goTo = function (c) {
      var panel = c.closest('[role="tabpanel"]');
      var tab = tabs.filter(function (t) { return t.getAttribute("aria-controls") === panel.id; })[0];
      if (tab) select(tab);
      var d = c.querySelector("details"); d.open = true;
      c.classList.remove("is-flash"); void c.offsetWidth; c.classList.add("is-flash");
      c.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      var sum = c.querySelector("summary"); if (sum) sum.focus({ preventScroll: true });
    };
    // the matches list right under the box: each chapter and the sections that match, highlighted
    var search = function () {
      var v = q.value.trim(), lv = v.toLowerCase(), html = [], hits = 0;
      if (!v) { results.hidden = true; results.innerHTML = ""; count.textContent = ""; return; }
      var re = new RegExp("(" + escRe(v) + ")", "ig");
      chs.forEach(function (c, i) {
        var title = c.querySelector(".ch__t").firstChild.textContent, secs = [];
        c.querySelectorAll(".ch__body li").forEach(function (li) { if (li.textContent.toLowerCase().indexOf(lv) !== -1) secs.push(li.textContent); });
        if (title.toLowerCase().indexOf(lv) === -1 && !secs.length) return;
        hits++;
        var more = secs.length > 3 ? '<li class="more">and ' + (secs.length - 3) + " more " + (secs.length - 3 === 1 ? "section" : "sections") + "</li>" : "";
        html.push('<li><button type="button" class="hit" data-i="' + i + '"><span class="hit__n">' + c.getAttribute("data-ch") + '</span><span class="hit__body"><span class="hit__t">' + mark(title, re) + "</span>" +
          (secs.length ? '<ul class="hit__secs">' + secs.slice(0, 3).map(function (s) { return "<li>" + mark(s, re) + "</li>"; }).join("") + more + "</ul>" : "") + "</span></button></li>");
      });
      results.innerHTML = html.join("");
      results.hidden = !hits;
      count.textContent = hits ? hits + (hits === 1 ? " chapter matches. Pick it to open it." : " chapters match. Pick one to open it.") : "No chapter or section matches that search. Try a single word, such as risk.";
    };
    results.addEventListener("click", function (e) { var b = e.target.closest(".hit"); if (b) goTo(chs[+b.getAttribute("data-i")]); });
    q.addEventListener("keydown", function (e) { if (e.key === "ArrowDown" && !results.hidden) { e.preventDefault(); var b = results.querySelector(".hit"); if (b) b.focus(); } });
    results.addEventListener("keydown", function (e) {
      var bs = Array.prototype.slice.call(results.querySelectorAll(".hit")), k = bs.indexOf(document.activeElement);
      if (k === -1) return;
      if (e.key === "ArrowDown" && k < bs.length - 1) { e.preventDefault(); bs[k + 1].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); (k ? bs[k - 1] : q).focus(); }
    });
    var deb;
    q.addEventListener("input", function () { clearTimeout(deb); deb = setTimeout(search, 90); });
  }

  /* ------------------------------------------------------------ the position-size calculator (Chapter 22) */
  var calc = document.querySelector("[data-calc]");
  if (calc) {
    var f = { bal: calc.querySelector("#calc-bal"), risk: calc.querySelector("#calc-risk"), stop: calc.querySelector("#calc-stop") };
    var outEl = function (k) { return calc.querySelector('[data-out="' + k + '"]'); };
    var riskOut = calc.querySelector(".calc__risk-out"), help = calc.querySelector(".calc__help");
    var helpText = help.textContent;
    var money = function (n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var put = function (k, text) { var el = outEl(k); if (el.textContent !== text) { el.textContent = text; if (!reduce) { el.classList.remove("is-tick"); void el.offsetWidth; el.classList.add("is-tick"); } } };
    var err = function (input, msg) {
      var p = document.getElementById(input.id + "-err");
      input.parentNode.classList.toggle("is-bad", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (p) p.textContent = msg || "";
    };
    var run = function () {
      var bal = parseFloat(f.bal.value), pct = parseFloat(f.risk.value), stop = parseFloat(f.stop.value);
      riskOut.textContent = (pct % 1 ? pct.toFixed(2).replace(/0$/, "") : pct) + "%";
      var warn = pct > 2;
      help.classList.toggle("is-warn", warn);
      help.textContent = warn ? "Above 2%. The book keeps risk at 1% to 2% until you are consistently profitable, and never above 3%." : helpText;
      var okB = bal > 0, okS = stop > 0;
      err(f.bal, okB ? "" : "Enter an account balance above zero.");
      err(f.stop, okS ? "" : "Enter a stop distance above zero, in pips.");
      if (!okB || !okS) { ["risk", "lot1", "lots", "loss"].forEach(function (k) { put(k, k === "lots" ? "0.00" : "$0.00"); }); return; }
      var atRisk = bal * pct / 100, perLot = stop * 10;
      var lots = Math.floor(atRisk / perLot * 100 + 1e-9) / 100;
      put("risk", money(atRisk));
      put("lot1", money(perLot));
      put("lots", lots.toFixed(2));
      put("loss", money(lots * perLot));
    };
    ["input", "change"].forEach(function (ev) { calc.addEventListener(ev, run); });
    run();
  }

  /* ------------------------------------------------------------ the figure viewer: arrows, buttons, swipe */
  var dlg = document.querySelector("dialog.viewer");
  if (dlg && typeof dlg.showModal === "function") {
    var tiles = Array.prototype.slice.call(document.querySelectorAll(".wall__tile[data-full]"));
    var vImg = dlg.querySelector("img"), vCap = dlg.querySelector(".viewer__text"), vCount = dlg.querySelector(".viewer__count");
    var cur = 0, opener = null;
    var show = function (i, dir) {
      cur = (i + tiles.length) % tiles.length;
      var t = tiles[cur];
      var swap = function () {
        vImg.src = t.getAttribute("data-full");
        vImg.alt = t.getAttribute("data-alt") || "";
        vCap.textContent = t.getAttribute("data-alt") || "";
        vCount.textContent = (cur + 1) + " of " + tiles.length;
        vImg.classList.remove("is-swap");
      };
      if (dir && !reduce) { vImg.style.setProperty("--dir", (dir > 0 ? 14 : -14) + "px"); vImg.classList.add("is-swap"); setTimeout(swap, 160); } else swap();
      [cur + 1, cur - 1].forEach(function (k) { var n = tiles[(k + tiles.length) % tiles.length]; (new Image()).src = n.getAttribute("data-full"); });
    };
    tiles.forEach(function (t, i) { t.addEventListener("click", function () { opener = t; show(i); dlg.showModal(); }); });
    dlg.querySelectorAll("[data-step]").forEach(function (b) { b.addEventListener("click", function () { var d = +b.getAttribute("data-step"); show(cur + d, d); }); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1, 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1, -1); }
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.querySelector(".viewer__close").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", function () { if (opener) opener.focus(); });
    var sx = null, sy = 0;
    var st = dlg.querySelector(".viewer__stage");
    st.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
    st.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }
})();
