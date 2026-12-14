/* Stoppa på talet: en markör glider fram och tillbaka längs en tallinje och barnet
   trycker STOPP när markören är vid rätt tal. Obegränsade försök, ingen klocka,
   ingen poängförlust – bara "för tidigt / för sent"-känsla via en diskret grå prick.

   config: {
     min:    heltal, tallinjens vänstra ände. Default 0.
     max:    heltal, tallinjens högra ände. Default 10. (max - min klipps till 1..20 steg)
     target: heltal i [min,max], talet man ska stoppa på. Default mitten.
     speed:  "lugn" | "mellan" | "snabb"  (default "lugn")
             ELLER ett tal = sekunder för en hel vända över linjen (klipps till 2..60).
     emoji:  markörens tecken, t.ex. "🐿️". Default "🔻".
     showZone: true = rita ett svagt gult band över målrutan (hjälp för de yngsta).
               Default false (barnet får själv hitta talet på linjen).
   }

   Exempel-config för story.json:
   { "min": 0, "max": 10, "target": 7, "speed": "lugn", "emoji": "🐿️" }
*/
(function () {
  var U = window.MWUtil;

  if (!document.getElementById("tt-style")) {
    var st = document.createElement("style");
    st.id = "tt-style";
    st.textContent =
      ".tt-wrap{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;width:100%;max-width:92cqw}" +
      ".tt-chip{font-weight:800;font-size:clamp(13px,3cqh,24px);color:#5a2a00;background:var(--brand2,#ffd24d);" +
        "padding:.45cqh 3cqw;border-radius:999px;box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,.3))}" +
      ".tt-chip b{font-size:1.3em;vertical-align:-.05em}" +
      ".tt-stage{position:relative;width:100%;height:20cqh;min-height:104px;cursor:pointer;" +
        "touch-action:manipulation;-webkit-user-select:none;user-select:none}" +
      ".tt-stage:focus-visible{outline:.3cqh solid rgba(255,255,255,.55);outline-offset:.4cqh;border-radius:2cqh}" +
      ".tt-rail{position:absolute;left:6%;right:6%;top:56%;height:.9cqh;min-height:5px;" +
        "background:#e7dcc6;border-radius:999px;box-shadow:0 .25cqh 0 rgba(0,0,0,.22)}" +
      ".tt-tick{position:absolute;top:100%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none}" +
      ".tt-tick .tt-bar{width:2px;height:1.6cqh;min-height:7px;background:rgba(255,255,255,.55);border-radius:1px}" +
      ".tt-tick.lbl .tt-bar{width:3px;height:2.2cqh;background:rgba(255,255,255,.8)}" +
      ".tt-tick .tt-num{margin-top:.3cqh;font-weight:800;color:#fff;opacity:.92;font-size:clamp(10px,2.4cqh,18px);line-height:1}" +
      ".tt-tick.hit .tt-bar{background:var(--good,#3fb27f);width:4px}" +
      ".tt-tick.hit .tt-num{color:#8df0c2;opacity:1;transform:scale(1.25)}" +
      ".tt-zone{position:absolute;top:50%;transform:translate(-50%,-50%);height:2.6cqh;min-height:14px;" +
        "border-radius:999px;background:rgba(255,216,107,.28);border:2px dashed rgba(255,216,107,.7);pointer-events:none}" +
      ".tt-ghost{position:absolute;top:50%;transform:translate(-50%,-50%);width:1.5cqh;height:1.5cqh;min-width:9px;min-height:9px;" +
        "border-radius:50%;background:#9a93a8;border:2px solid rgba(255,255,255,.65);pointer-events:none}" +
      ".tt-marker{position:absolute;bottom:100%;transform:translateX(-50%) translateY(1.2cqh);" +
        "display:flex;flex-direction:column;align-items:center;pointer-events:none;will-change:left}" +
      ".tt-emoji{font-size:clamp(20px,5cqh,42px);line-height:1;filter:drop-shadow(0 .3cqh .4cqh rgba(0,0,0,.35))}" +
      ".tt-needle{width:3px;height:3.2cqh;min-height:16px;background:#fff;border-radius:2px;box-shadow:0 0 .4cqh rgba(0,0,0,.35)}" +
      ".tt-marker.win .tt-needle{background:var(--good,#3fb27f)}" +
      ".tt-marker.win .tt-emoji{animation:pop .3s ease}" +
      ".tt-marker.paused{opacity:.75}" +
      ".tt-stop{background:linear-gradient(180deg,#ff8f70,#e0683f);color:#fff;font-weight:900;letter-spacing:.03em;" +
        "font-size:clamp(15px,3.8cqh,28px);padding:.5em 1.5em;border-radius:999px;min-width:26cqw;" +
        "box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,.3));touch-action:manipulation;transition:transform .08s,filter .15s}" +
      ".tt-stop:active{transform:translateY(2px) scale(.97)}" +
      ".tt-stop:disabled{filter:grayscale(.55) opacity(.6);cursor:default}" +
      ".tt-pause{background:rgba(255,255,255,.9);color:#2a2440;font-weight:800;font-size:clamp(12px,2.8cqh,21px);" +
        "padding:.5em 1.1em;border-radius:999px;box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,.3));touch-action:manipulation}" +
      ".tt-pause:active{transform:translateY(2px) scale(.97)}" +
      ".tt-pause:disabled{filter:grayscale(.5) opacity(.55);cursor:default}" +
      ".tt-status{min-height:1.4em;font-weight:700;font-size:clamp(11px,2.5cqh,19px);color:#fff;opacity:.85;text-align:center}";
    document.head.appendChild(st);
  }

  var SPEEDS = {
    lugn:   { perStep: 0.60, minTotal: 5.0 },
    mellan: { perStep: 0.45, minTotal: 4.0 },
    snabb:  { perStep: 0.32, minTotal: 3.0 },
  };
  var TOL = 0.5;          // träff om |markör - target| <= ett halvt talsteg
  var TURN_MS = 300;      // liten vilopaus i vändningarna (rättvist även för min/max)
  var FREEZE_MS = 500;    // markören står still en kort stund efter ett felstopp
  var TAP_LOCK_MS = 260;  // skydd mot dubbelutlösning (pointerdown + click/tangent)
  var MAX_GHOSTS = 8;

  function n(v, def) {
    var x = typeof v === "string" ? parseFloat(v) : v;
    return (typeof x === "number" && isFinite(x)) ? x : def;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["timing-tap"] = {
    render: function (box, it, api) {
      var cfg = (it && it.config) || {};

      // ---- config → säkra värden -------------------------------------------
      var min = Math.round(n(cfg.min, 0));
      var max = Math.round(n(cfg.max, 10));
      if (max <= min) max = min + 10;
      if (max - min > 20) max = min + 20;      // högst 20 steg
      var span = max - min;
      var target = clamp(Math.round(n(cfg.target, min + Math.round(span / 2))), min, max);

      var emoji = (typeof cfg.emoji === "string" && cfg.emoji.trim()) ? cfg.emoji.trim() : "🔻";
      var dur;                                  // sekunder för en hel vända
      var sp = n(cfg.speed, null);
      if (sp !== null) dur = clamp(sp, 2, 60);
      else {
        var s = SPEEDS[String(cfg.speed || "lugn").toLowerCase()] || SPEEDS.lugn;
        dur = Math.max(s.minTotal, span * s.perStep);
      }
      var unitsPerSec = span / dur;

      // ---- UI ---------------------------------------------------------------
      var chip = U.el("div", { class: "tt-chip" });
      chip.appendChild(document.createTextNode("Stoppa vid "));
      chip.appendChild(U.el("b", { text: String(target) }));

      var rail = U.el("div", { class: "tt-rail" });
      var stage = U.el("div", {
        class: "tt-stage", role: "button", tabindex: "0",
        "aria-label": "Tryck på tallinjen för att stoppa markören vid " + target,
      }, [rail]);

      if (cfg.showZone === true) {
        rail.appendChild(U.el("div", {
          class: "tt-zone",
          style: "left:" + pct(target) + "%;width:" + (100 / span) + "%",
        }));
      }

      var lblEvery = span <= 10 ? 1 : 2;
      var ticks = {};
      for (var v = min; v <= max; v++) {
        var showNum = ((v - min) % lblEvery === 0) || v === max;
        var kids = [U.el("div", { class: "tt-bar" })];
        if (showNum) kids.push(U.el("div", { class: "tt-num", text: String(v) }));
        var tick = U.el("div", {
          class: "tt-tick" + (showNum ? " lbl" : ""),
          style: "left:" + pct(v) + "%",
        }, kids);
        ticks[v] = tick;
        rail.appendChild(tick);
      }

      var emoEl = U.el("div", { class: "tt-emoji", text: emoji });
      var marker = U.el("div", { class: "tt-marker" }, [emoEl, U.el("div", { class: "tt-needle" })]);
      rail.appendChild(marker);

      var status = U.el("div", { class: "tt-status", "aria-live": "polite" });
      var stopBtn = U.el("button", {
        type: "button", class: "tt-stop", "aria-label": "Stoppa markören", text: "⏹ STOPP",
      });
      var pauseBtn = U.el("button", {
        type: "button", class: "tt-pause", "aria-label": "Pausa markören", "aria-pressed": "false",
        text: "⏸ Pausa",
      });

      box.appendChild(U.el("div", { class: "tt-wrap" }, [
        chip, stage, status,
        U.el("div", { class: "row-actions" }, [stopBtn, pauseBtn]),
      ]));

      function pct(val) { return ((val - min) / span) * 100; }

      // ---- tillstånd --------------------------------------------------------
      var pos = min, dir = 1;
      var running = true;      // false = pausad av barnet
      var finished = false;    // löst → widgeten är passiv
      var dead = false;        // rAF-loopen ska dö (löst eller scenen borta)
      var holdUntil = 0;       // ms-tidpunkt då vändpaus/frysning släpper
      var lastTap = 0;
      var ghosts = [];
      var raf = 0, last = 0, mounted = false, waitFrames = 0;

      function draw() {
        marker.style.left = pct(pos).toFixed(3) + "%";
        emoEl.style.transform = dir < 0 ? "scaleX(-1)" : "";
      }
      draw();

      function loop(ts) {
        raf = 0;
        if (dead) return;
        // Widgeten monteras i DOM:en först efter render() → vänta in den,
        // men sluta direkt om scenen har bytts (då är box borta för alltid).
        if (!box.isConnected) {
          if (mounted) { dead = true; return; }
          if (++waitFrames > 900) { dead = true; return; }   // ~15 s: monterades aldrig
          last = ts;
          raf = requestAnimationFrame(loop);
          return;
        }
        mounted = true;

        var dt = last ? (ts - last) / 1000 : 0;
        last = ts;
        if (dt > 0.1) dt = 0.1;               // flikbyte/lagg → inget hopp

        if (running && ts >= holdUntil && dt > 0) {
          pos += dir * unitsPerSec * dt;
          if (pos >= max) { pos = max; dir = -1; holdUntil = ts + TURN_MS; }
          else if (pos <= min) { pos = min; dir = 1; holdUntil = ts + TURN_MS; }
          draw();
        }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);

      function stopLoop() {
        dead = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }

      // ---- bedömning --------------------------------------------------------
      function judge() {
        if (finished) return;
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        if (now - lastTap < TAP_LOCK_MS) return;   // pointerdown + click/tangent = ett tryck
        lastTap = now;
        if (U.click) U.click();

        var landed = clamp(Math.round(pos), min, max);
        if (Math.abs(pos - target) <= TOL) {
          finished = true;
          running = false;
          stopLoop();
          pos = target; draw();
          marker.classList.add("win");
          marker.classList.remove("paused");
          if (ticks[target]) ticks[target].classList.add("hit");
          stopBtn.disabled = true;
          pauseBtn.disabled = true;
          stage.removeAttribute("tabindex");
          stage.setAttribute("aria-disabled", "true");
          stage.style.cursor = "default";
          status.textContent = "Du stoppade precis vid " + target + "!";
          if (api && api.solved) api.solved();
          return;
        }

        // felstopp: diskret grå prick där man stoppade, markören står stilla en kort stund
        var g = U.el("div", { class: "tt-ghost", style: "left:" + pct(pos).toFixed(3) + "%", "aria-hidden": "true" });
        rail.appendChild(g);
        ghosts.push(g);
        while (ghosts.length > MAX_GHOSTS) { var old = ghosts.shift(); if (old.parentNode) old.parentNode.removeChild(old); }
        status.textContent = "Du stoppade vid " + landed + ". Försök igen!";
        holdUntil = ((window.performance && performance.now) ? performance.now() : Date.now()) + FREEZE_MS;
        if (api && api.wrong) api.wrong();
      }

      function togglePause() {
        if (finished) return;
        running = !running;
        pauseBtn.textContent = running ? "⏸ Pausa" : "▶ Fortsätt";
        pauseBtn.setAttribute("aria-label", running ? "Pausa markören" : "Starta markören igen");
        pauseBtn.setAttribute("aria-pressed", running ? "false" : "true");
        marker.classList.toggle("paused", !running);
        status.textContent = running ? "" : "Pausad – ta den tid du behöver.";
        if (U.click) U.click();
      }

      // ---- inmatning: peka/tryck + tangentbord ------------------------------
      function onDown(e) { if (e.button != null && e.button > 0) return; judge(); }
      stopBtn.addEventListener("pointerdown", onDown);
      stopBtn.addEventListener("click", onDown);                 // fallback utan Pointer Events
      stage.addEventListener("pointerdown", onDown);
      stage.addEventListener("click", onDown);

      function onKey(e) {
        if (e.key === " " || e.key === "Enter" || e.key === "Spacebar") { e.preventDefault(); judge(); }
      }
      stopBtn.addEventListener("keydown", onKey);
      stage.addEventListener("keydown", onKey);

      pauseBtn.addEventListener("click", togglePause);
    },
  };
})();
