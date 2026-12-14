/* Sortera i korgar: barnet drar föremål till rätt korg (eller trycker-väljer + trycker på korgen).
   Pointer Events (funkar med finger + mus), ingen HTML5 drag-and-drop. Obegränsade försök, ingen tid.

   config: {
     bins:  [ { label: "Jämnt", emoji: "🧺" }, ... ]      // 2–4 korgar (sträng funkar också: "Jämnt")
     items: [ { label: "4", bin: 0 }, ... ]               // 4–8 föremål, bin = index i bins
     shuffle: true                                        // valfritt, default true
   }

   Exempel-config att klistra in i en story.json:
   {
     "bins": [
       { "label": "Jämnt", "emoji": "🧺" },
       { "label": "Udda", "emoji": "🧺" }
     ],
     "items": [
       { "label": "4", "bin": 0 },
       { "label": "7", "bin": 1 },
       { "label": "10", "bin": 0 },
       { "label": "3", "bin": 1 }
     ]
   }

   Self-injecting CSS -> drop-in, ingen separat .css-fil behövs. */
(function () {
  var U = window.MWUtil || {};
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".sd-root{position:relative;display:flex;flex-direction:column;align-items:center;",
    "gap:1.2cqh;width:100%;}",
    /* kvar-räknare + hjälprad i ljus text (bakgrunden är mörk) */
    ".sd-count{color:#fff;font-weight:800;font-size:clamp(14px,3.1cqh,24px);text-align:center;opacity:.96;}",
    ".sd-count b{color:#ffd86b;display:inline-block;min-width:1.3em;}",
    ".sd-count.sd-win{color:#6fe3a8;}",
    ".sd-help{color:rgba(255,255,255,.78);font-size:clamp(11px,2.4cqh,18px);text-align:center;",
    "max-width:80cqw;line-height:1.35;transition:color .15s;}",
    ".sd-help.sd-flash{color:#ffd86b;}",
    /* brickan med osorterade föremål */
    ".sd-tray{display:flex;flex-wrap:wrap;gap:1.1cqh;justify-content:center;align-items:center;",
    "width:min(90cqw,860px);min-height:clamp(44px,10.5cqh,94px);padding:1cqh 1.4cqw;border-radius:2cqw;",
    "background:rgba(255,255,255,.10);border:2px dashed rgba(255,255,255,.34);}",
    ".sd-tray-empty{color:rgba(255,255,255,.82);font-size:clamp(12px,2.6cqh,19px);}",
    /* föremål – vit platta med mörk text */
    ".sd-item{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;",
    "font-family:inherit;font-weight:900;font-size:clamp(15px,3.8cqh,32px);line-height:1;color:var(--ink,#2a2440);",
    "background:#fff;border:2px solid #efe3cd;border-radius:1.4cqh;padding:.28em .42em;min-width:1.9em;",
    "box-shadow:0 .5cqh 0 #e6dcc8;cursor:grab;user-select:none;-webkit-user-select:none;",
    "touch-action:none;-webkit-tap-highlight-color:transparent;",
    "transition:transform .1s,box-shadow .12s,border-color .12s,opacity .12s;}",
    ".sd-item.sd-emoji{font-size:clamp(20px,4.8cqh,40px);border-color:transparent;box-shadow:0 .4cqh 0 rgba(0,0,0,.14);}",
    ".sd-item:active{transform:scale(.95);}",
    ".sd-item.sd-sel{border-color:var(--accent,#5b8def);transform:translateY(-.5cqh) scale(1.06);",
    "box-shadow:0 0 0 .45cqh rgba(91,141,239,.55),0 .5cqh 0 #c9d6f6;}",
    ".sd-item.sd-lift{opacity:.22;box-shadow:none;}",
    ".sd-item.sd-shake{animation:sd-shake .38s;border-color:var(--bad,#e0683f);}",
    ".sd-item.sd-placed{cursor:default;border-color:#a7e2c4;box-shadow:none;transform:none;}",
    ".sd-item:focus-visible{outline:.45cqh solid #ffd86b;outline-offset:.25cqh;}",
    /* korgarna */
    ".sd-bins{display:flex;flex-wrap:wrap;gap:2.2cqw;justify-content:center;align-items:flex-start;",
    "width:min(94cqw,900px);}",
    ".sd-bin{flex:1 1 0;min-width:min(24cqw,132px);max-width:44cqw;display:flex;flex-direction:column;",
    "align-items:center;gap:.5cqh;padding:1.1cqh 1cqw;border-radius:2cqh;background:#fbeede;",
    "border:3px solid #e3b07a;cursor:pointer;-webkit-tap-highlight-color:transparent;",
    "transition:transform .12s,background .12s,border-color .12s,box-shadow .12s;}",
    ".sd-bin-emoji{font-size:clamp(18px,4.4cqh,38px);line-height:1;pointer-events:none;}",
    ".sd-bin-label{margin:0;font-weight:800;font-size:clamp(11px,2.5cqh,19px);color:#5a3a12;",
    "text-align:center;pointer-events:none;}",
    ".sd-bin-hold{display:flex;flex-wrap:wrap;gap:.6cqh;justify-content:center;align-content:flex-start;",
    "width:100%;min-height:clamp(28px,6.5cqh,60px);}",
    ".sd-bin-hold .sd-item{font-size:clamp(12px,2.8cqh,22px);}",
    ".sd-bin-hold .sd-item.sd-emoji{font-size:clamp(16px,3.6cqh,28px);}",
    ".sd-bin.sd-armed{border-style:dashed;border-color:var(--accent,#5b8def);background:#eef3ff;}",
    ".sd-bin.sd-over{border-style:solid;border-color:var(--good,#3fb27f);background:#e7f8ef;",
    "transform:scale(1.05);box-shadow:0 0 0 .5cqh rgba(63,178,127,.34);}",
    ".sd-bin.sd-good{border-color:var(--good,#3fb27f);background:#e7f8ef;}",
    ".sd-bin.sd-bad{animation:sd-shake .38s;border-color:var(--bad,#e0683f);background:#ffeee7;}",
    ".sd-bin:focus-visible{outline:.45cqh solid #ffd86b;outline-offset:.25cqh;}",
    /* draglager – ligger ovanpå scenen så inget klipps av rullningsytor */
    ".sd-layer{position:absolute;inset:0;z-index:60;pointer-events:none;overflow:visible;}",
    ".sd-ghost{position:absolute;margin:0;pointer-events:none;cursor:grabbing;",
    "box-shadow:0 1.2cqh 2.2cqh rgba(0,0,0,.38);transition:none;}",
    ".sd-puff{animation:sd-puff .42s ease;}",
    "@keyframes sd-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}",
    "@keyframes sd-puff{0%{transform:scale(.55);opacity:.25}55%{transform:scale(1.2);opacity:1}100%{transform:scale(1)}}",
    "@media (prefers-reduced-motion:reduce){.sd-item,.sd-bin{transition:none}.sd-puff{animation:none}}"
  ].join("");

  if (!document.getElementById("sort-drag-style")) {
    var st = document.createElement("style");
    st.id = "sort-drag-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function clickSfx() { try { if (U && U.click) U.click(); } catch (e) {} }
  function shuf(a) { try { if (U && U.shuffle) return U.shuffle(a); } catch (e) {} return a.slice(); }
  function isEmojiLabel(s) { return !/[0-9A-Za-zÅÄÖåäöÉé]/.test(s); }

  /* ---- config -> normaliserad modell (tål trasig/saknad config) ---- */
  function readBins(raw) {
    var out = [], i, b;
    if (!raw || typeof raw.length !== "number") return out;
    for (i = 0; i < raw.length && out.length < 4; i++) {
      b = raw[i];
      if (b == null) continue;
      if (typeof b === "object") {
        var lab = b.label != null && b.label !== "" ? String(b.label)
          : (b.name != null && b.name !== "" ? String(b.name) : "Korg " + (out.length + 1));
        out.push({ label: lab, emoji: b.emoji == null ? "🧺" : String(b.emoji) });
      } else {
        out.push({ label: String(b), emoji: "🧺" });
      }
    }
    return out;
  }

  function readItems(raw, binCount) {
    var out = [], i, t, bi, lab;
    if (!raw || typeof raw.length !== "number") return out;
    for (i = 0; i < raw.length && out.length < 8; i++) {
      t = raw[i];
      if (t == null || typeof t !== "object") continue;
      bi = Math.floor(Number(t.bin));
      if (!isFinite(bi) || bi < 0 || bi >= binCount) continue;
      lab = t.label != null && t.label !== "" ? String(t.label)
        : (t.emoji != null && t.emoji !== "" ? String(t.emoji)
          : (t.text != null && t.text !== "" ? String(t.text) : ""));
      if (lab === "") continue;
      out.push({ label: lab, bin: bi });
    }
    return out;
  }

  function fallback() {
    var bins = [{ label: "Jämnt", emoji: "🧺" }, { label: "Udda", emoji: "🧺" }];
    var nums = [4, 7, 10, 3], items = [], i;
    for (i = 0; i < nums.length; i++) items.push({ label: String(nums[i]), bin: nums[i] % 2 === 0 ? 0 : 1 });
    return { bins: bins, items: items };
  }

  window.MathWidgets["sort-drag"] = {
    render: function (box, it, api) {
      try { build(box, it, api); }
      catch (e) {
        if (window.console && console.error) console.error("sort-drag:", e);
        try {
          box.appendChild(U.el("p", { class: "sd-count", text: "Kunde inte visa sorteringen." }));
        } catch (e2) {}
      }
    }
  };

  function build(box, it, api) {
    var cfg = (it && it.config) || {};
    var bins = readBins(cfg.bins);
    var items = readItems(cfg.items, bins.length);
    if (bins.length < 2 || items.length < 2) { var fb = fallback(); bins = fb.bins; items = fb.items; }
    if (cfg.shuffle !== false) items = shuf(items);

    var done = false, remaining = items.length, sel = null, drag = null;

    var root = U.el("div", { class: "sd-root" });
    var count = U.el("div", { class: "sd-count", "aria-live": "polite" });
    var help = U.el("div", {
      class: "sd-help",
      text: "Dra föremålet till rätt korg – eller tryck på föremålet och sedan på korgen."
    });
    var tray = U.el("div", { class: "sd-tray", role: "group", "aria-label": "Föremål att sortera" });
    var binsRow = U.el("div", { class: "sd-bins", role: "group", "aria-label": "Korgar" });

    /* ---- korgar ---- */
    for (var b = 0; b < bins.length; b++) bins[b] = makeBin(bins[b], b);

    function makeBin(def, idx) {
      var hold = U.el("div", { class: "sd-bin-hold" });
      var kids = [];
      if (def.emoji) kids.push(U.el("div", { class: "sd-bin-emoji", text: def.emoji }));
      kids.push(U.el("p", { class: "sd-bin-label", text: def.label }));
      kids.push(hold);
      var node = U.el("div", {
        class: "sd-bin", role: "button", tabindex: "0",
        "aria-label": "Korgen " + def.label + ". Tryck för att lägga det valda föremålet här."
      }, kids);
      node.addEventListener("pointerdown", function (e) {
        if (e.isPrimary === false) return;
        activateBin(idx);
      });
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); activateBin(idx); }
      });
      binsRow.appendChild(node);
      return { label: def.label, node: node, hold: hold };
    }

    /* ---- föremål ---- */
    for (var i = 0; i < items.length; i++) items[i] = makeItem(items[i]);

    function makeItem(def) {
      var emo = isEmojiLabel(def.label);
      var node = U.el("div", {
        class: "sd-item" + (emo ? " sd-emoji" : ""), role: "button", tabindex: "0",
        "aria-pressed": "false",
        "aria-label": def.label + ". Tryck för att välja, eller dra till en korg."
      }, [def.label]);
      var obj = { label: def.label, bin: def.bin, node: node, emoji: emo, placed: false };
      node.addEventListener("pointerdown", function (e) { beginDrag(obj, e); });
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); toggleSelect(obj); }
      });
      tray.appendChild(node);
      return obj;
    }

    /* ---- val (tryck-vägen) ---- */
    function armBins(on) {
      for (var k = 0; k < bins.length; k++) bins[k].node.classList[on ? "add" : "remove"]("sd-armed");
    }
    function deselect() {
      if (sel) { sel.node.classList.remove("sd-sel"); sel.node.setAttribute("aria-pressed", "false"); sel = null; }
      armBins(false);
    }
    function toggleSelect(obj) {
      if (done || obj.placed) return;
      if (sel === obj) { deselect(); clickSfx(); return; }
      deselect();
      sel = obj;
      obj.node.classList.add("sd-sel");
      obj.node.setAttribute("aria-pressed", "true");
      armBins(true);
      clickSfx();
    }
    function nudge() {
      help.classList.remove("sd-flash");
      void help.offsetWidth;
      help.classList.add("sd-flash");
      setTimeout(function () { help.classList.remove("sd-flash"); }, 700);
    }
    function activateBin(idx) {
      if (done) return;
      if (!sel) { nudge(); return; }
      var obj = sel;
      if (obj.bin === idx) { commit(obj); land(obj, idx); }
      else reject(obj, idx);
    }

    /* ---- bedömning ---- */
    function commit(obj) {
      obj.placed = true;
      remaining--;
      deselect();
      updCount();
      clickSfx();
      if (remaining <= 0) finish();
    }
    function land(obj, idx) {
      var n = obj.node;
      n.classList.remove("sd-lift", "sd-sel", "sd-shake");
      n.classList.add("sd-placed");
      n.setAttribute("tabindex", "-1");
      n.setAttribute("aria-disabled", "true");
      n.removeAttribute("aria-pressed");
      n.setAttribute("aria-label", obj.label + " ligger i korgen " + bins[idx].label + ".");
      bins[idx].hold.appendChild(n);
      n.classList.remove("sd-puff"); void n.offsetWidth; n.classList.add("sd-puff");
      var bn = bins[idx].node;
      bn.classList.add("sd-good");
      setTimeout(function () { bn.classList.remove("sd-good"); }, 520);
      refreshTray();
      if (drag) drag.rects = binRects();   /* layouten kan ha ändrats mitt i ett drag */
    }
    function reject(obj, idx) {
      deselect();
      var n = obj.node;
      n.classList.remove("sd-lift");
      n.classList.remove("sd-shake"); void n.offsetWidth; n.classList.add("sd-shake");
      var bn = bins[idx].node;
      bn.classList.remove("sd-bad"); void bn.offsetWidth; bn.classList.add("sd-bad");
      setTimeout(function () { bn.classList.remove("sd-bad"); n.classList.remove("sd-shake"); }, 460);
      if (api && typeof api.wrong === "function") api.wrong();
    }
    function finish() {
      if (done) return;
      done = true;
      deselect();
      for (var k = 0; k < items.length; k++) items[k].node.setAttribute("tabindex", "-1");
      for (var j = 0; j < bins.length; j++) {
        bins[j].node.setAttribute("tabindex", "-1");
        bins[j].node.setAttribute("aria-disabled", "true");
      }
      help.textContent = "Allt ligger i rätt korg.";
      if (api && typeof api.solved === "function") api.solved();
    }

    /* ---- räknare & bricka ---- */
    function updCount() {
      U.clear(count);
      if (remaining <= 0) {
        count.className = "sd-count sd-win";
        count.appendChild(document.createTextNode("Klart! Allt är sorterat 🎉"));
      } else {
        count.className = "sd-count";
        count.appendChild(document.createTextNode("Kvar att sortera: "));
        count.appendChild(U.el("b", { text: String(remaining) }));
      }
    }
    function refreshTray() {
      var left = tray.querySelectorAll(".sd-item").length;
      var ph = tray.querySelector(".sd-tray-empty");
      if (left === 0 && !ph) tray.appendChild(U.el("span", { class: "sd-tray-empty", text: "Brickan är tom – bra jobbat!" }));
      else if (left > 0 && ph) tray.removeChild(ph);
    }

    /* ---- drag (Pointer Events) ---- */
    function hostFor() {
      var st = null;
      try { if (root.closest) st = root.closest("#stage16"); } catch (e) {}
      if (!st) st = document.getElementById("stage16");
      return st || root;
    }
    function binRects() {
      var r = [];
      for (var k = 0; k < bins.length; k++) r.push(bins[k].node.getBoundingClientRect());
      return r;
    }
    function hitBin(x, y, rects) {
      for (var k = 0; k < rects.length; k++) {
        var r = rects[k];
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return k;
      }
      return -1;
    }
    function highlight(idx) {
      for (var k = 0; k < bins.length; k++) bins[k].node.classList[k === idx ? "add" : "remove"]("sd-over");
    }
    function killLayer(d) { if (d.layer && d.layer.parentNode) d.layer.parentNode.removeChild(d.layer); }
    function unlisten() {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      window.removeEventListener("lostpointercapture", onCancel, true);
    }

    function beginDrag(obj, e) {
      if (done || obj.placed || drag) return;
      var host = hostFor();
      var hr = host.getBoundingClientRect();
      var r = obj.node.getBoundingClientRect();
      var layer = U.el("div", { class: "sd-layer" });
      var ghost = U.el("div", { class: "sd-item sd-ghost" + (obj.emoji ? " sd-emoji" : "") }, [obj.label]);
      ghost.style.left = (r.left - hr.left) + "px";
      ghost.style.top = (r.top - hr.top) + "px";
      ghost.style.width = r.width + "px";
      ghost.style.height = r.height + "px";
      layer.appendChild(ghost);
      host.appendChild(layer);
      obj.node.classList.add("sd-lift");
      drag = { obj: obj, ghost: ghost, layer: layer, r: r, x: e.clientX, y: e.clientY, moved: false, rects: binRects(), pid: e.pointerId };
      try { obj.node.setPointerCapture(e.pointerId); } catch (err) {}
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onCancel, true);
      window.addEventListener("lostpointercapture", onCancel, true);
      if (e.cancelable) e.preventDefault();
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) drag.moved = true;
      drag.ghost.style.transform = "translate3d(" + dx + "px," + dy + "px,0)" + (drag.moved ? " scale(1.06)" : "");
      highlight(drag.moved ? hitBin(e.clientX, e.clientY, drag.rects) : -1);
      if (e.cancelable) e.preventDefault();
    }

    function onCancel(e) {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      var d = drag; drag = null;
      unlisten(); highlight(-1); killLayer(d);
      d.obj.node.classList.remove("sd-lift");   /* tyst retur */
    }

    function onUp(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      var d = drag; drag = null;
      unlisten(); highlight(-1);

      if (!d.moved) {                            /* stod still = tryck */
        killLayer(d);
        d.obj.node.classList.remove("sd-lift");
        toggleSelect(d.obj);
        return;
      }
      var hit = hitBin(e.clientX, e.clientY, d.rects);
      if (hit < 0) {                             /* släppt utanför alla korgar = tyst retur */
        killLayer(d);
        d.obj.node.classList.remove("sd-lift");
        return;
      }
      if (d.obj.bin !== hit) {                   /* fel korg */
        killLayer(d);
        reject(d.obj, hit);
        return;
      }
      /* rätt korg: låt föremålet glida in i korgen, placera när glidet är klart */
      commit(d.obj);
      var hc = bins[hit].hold.getBoundingClientRect();
      var tx = (hc.left + hc.width / 2) - (d.r.left + d.r.width / 2);
      var ty = (hc.top + hc.height / 2) - (d.r.top + d.r.height / 2);
      d.ghost.style.transition = "transform .18s ease-out";
      d.ghost.style.transform = "translate3d(" + tx + "px," + ty + "px,0) scale(.82)";
      setTimeout(function () { killLayer(d); land(d.obj, hit); }, 190);
    }

    updCount();
    root.appendChild(count);
    root.appendChild(help);
    root.appendChild(tray);
    root.appendChild(binsRow);
    box.appendChild(root);
  }
})();
