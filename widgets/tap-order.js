/* Tryck i ordning: barnet trycker på brickorna i storleksordning – minsta till största
   (eller omvänt). Varje rätt tryck låser brickan med en grön ordningssiffra + klickljud.
   Ett fel tryck skakar raden, nollställer kedjan och barnet börjar om. Ingen tidspress,
   obegränsade försök, inget som försvinner.

   config: {
     items: [ item, ... ],        // 3–6 föremål (max 10 används), obligatoriskt
     order: "asc" | "desc",       // default "asc" (minsta först)
     hint:  "egen ledtext"        // valfri; avslöja ALDRIG ordningen
   }
   item = { label?: string, value?: number, emoji?: string, count?: number, icon?: string }
        | number | string         // kortform: 8  eller  "8"
   - value styr ordningen. Saknas value används count, annars label tolkat som tal.
   - label visas (tal, kort ord). Med emoji + count visas count st emoji i brickan
     (antalsuppfattning för fk/åk1) och value blir count om value saknas.
   - Lika värden är tillåtna: vilken som helst av de lika brickorna duger i det steget.
   - icon: EN dekorativ emoji som visas EN gång ovanför label (t.ex. "🎃" + vikt-tal).
     Påverkar inte value/ordning; skild från emoji+count (som visar count st emoji).

   Exempel (tal, minsta först):
   { "items": [{ "label": "8", "value": 8 }, { "label": "3", "value": 3 },
               { "label": "12", "value": 12 }, { "label": "5", "value": 5 }],
     "order": "asc" }

   Exempel (antal, störst först):
   { "items": [{ "emoji": "🍎", "count": 3 }, { "emoji": "🍎", "count": 1 },
               { "emoji": "🍎", "count": 5 }, { "emoji": "🍎", "count": 2 }],
     "order": "desc" }
*/
(function () {
  var U = window.MWUtil;

  if (!document.getElementById("tap-order-style")) {
    var st = document.createElement("style");
    st.id = "tap-order-style";
    st.textContent =
      ".to-wrap{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;width:100%}" +
      ".to-hint{margin:0;color:#fff;font-weight:800;text-align:center;opacity:.95;" +
        "font-size:clamp(13px,3cqh,24px)}" +
      ".to-prog{color:#ffd86b;font-weight:800;text-align:center;min-height:1.2em;" +
        "font-size:clamp(12px,2.6cqh,20px)}" +
      ".to-grid{display:flex;flex-wrap:wrap;gap:2.2cqh;justify-content:center;" +
        "align-items:center;max-width:94cqw;padding:1cqh .5cqw}" +
      ".to-tile{position:relative;display:flex;align-items:center;justify-content:center;" +
        "min-width:clamp(56px,14cqh,112px);min-height:clamp(56px,14cqh,112px);" +
        "padding:.35em .55em;background:#fff;border:3px solid #e6dcc8;border-radius:2.2cqh;" +
        "box-shadow:0 .7cqh 0 #e6dcc8;color:#2a2440;font-weight:900;" +
        "font-size:clamp(20px,4.8cqh,38px);line-height:1;cursor:pointer;user-select:none;" +
        "-webkit-user-select:none;touch-action:manipulation;" +
        "transition:transform .08s,box-shadow .08s,border-color .15s,background .15s}" +
      ".to-tile:active{transform:translateY(.6cqh);box-shadow:0 .1cqh 0 #e6dcc8}" +
      ".to-tile:focus-visible{outline:.4cqh solid #5b8def;outline-offset:.35cqh}" +
      ".to-tile.locked{background:#eafbe7;border-color:#3fb27f;box-shadow:0 .7cqh 0 #3fb27f;" +
        "cursor:default}" +
      ".to-tile.locked:active{transform:none;box-shadow:0 .7cqh 0 #3fb27f}" +
      ".to-emo{display:flex;flex-wrap:wrap;gap:.18em;justify-content:center;align-items:center;" +
        "max-width:clamp(64px,22cqh,170px);font-size:clamp(14px,3.4cqh,28px);line-height:1}" +
      ".to-badge{position:absolute;top:-1.6cqh;left:-1.2cqh;display:flex;align-items:center;" +
        "justify-content:center;box-sizing:border-box;padding:0 .22em;border-radius:999px;" +
        "min-width:clamp(22px,4.8cqh,38px);height:clamp(22px,4.8cqh,38px);" +
        "background:#3fb27f;border:2px solid #fff;color:#fff;font-weight:900;" +
        "font-size:clamp(13px,3cqh,24px);line-height:1;" +
        "box-shadow:0 2px 6px rgba(0,0,0,.3);animation:to-pop .22s ease}" +
      "@keyframes to-pop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}" +
      "@keyframes to-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}" +
        "50%{transform:translateX(6px)}80%{transform:translateX(-4px)}}" +
      ".to-grid.to-shake{animation:to-shake .38s}" +
      ".to-face{display:flex;flex-direction:column;align-items:center;gap:.12em;line-height:1}" +
      ".to-icon{font-size:clamp(24px,6cqh,48px);line-height:1}" +
      ".to-num{font-size:clamp(18px,4.2cqh,34px);font-weight:900}";
    document.head.appendChild(st);
  }

  window.MathWidgets = window.MathWidgets || {};

  var MAX_ITEMS = 10;   // fler brickor än så får inte plats snyggt
  var MAX_EMOJI = 24;   // skydd mot orimliga count-värden

  // tolerant tal-tolkning: null/""/skräp -> NaN (aldrig 0 av misstag)
  function num(x) {
    if (x === null || x === undefined || x === "" || typeof x === "boolean") return NaN;
    var n = Number(x);
    return isFinite(n) ? n : NaN;
  }

  function normItems(raw) {
    var out = [];
    if (!raw || typeof raw.length !== "number") return out;
    for (var i = 0; i < raw.length && out.length < MAX_ITEMS; i++) {
      var r = raw[i], o;
      if (typeof r === "number" || typeof r === "string") o = { label: String(r) };
      else if (r && typeof r === "object") o = r;
      else continue;

      var emoji = (typeof o.emoji === "string" && o.emoji) ? o.emoji : null;
      var icon = (typeof o.icon === "string" && o.icon) ? o.icon : null;
      var cnt = num(o.count);
      // klamra count FÖRST så att visad mängd och ordningsvärde alltid stämmer
      if (!isNaN(cnt)) cnt = Math.min(MAX_EMOJI, Math.max(0, Math.round(cnt)));
      var val = num(o.value);
      if (isNaN(val)) val = !isNaN(cnt) ? cnt : num(o.label);
      if (isNaN(val)) { if (!emoji) continue; val = 1; }

      var shown = null;
      if (emoji) {
        var k = Math.round(!isNaN(cnt) ? cnt : val);
        if (!isFinite(k) || k < 0) k = 0;
        if (k > 0) shown = { emoji: emoji, n: Math.min(MAX_EMOJI, k) };
      }

      var text = (o.label !== null && o.label !== undefined && String(o.label) !== "")
        ? String(o.label)
        : (shown ? String(shown.n) : String(val));

      out.push({
        value: val,
        text: text,
        shown: shown,
        icon: icon,
        desc: shown ? (shown.n + " st " + emoji) : (icon ? (text + " " + icon) : text),
      });
    }
    return out;
  }

  function isEnter(e) {
    return e.key === "Enter" || e.key === " " || e.key === "Spacebar" || e.keyCode === 13 || e.keyCode === 32;
  }

  window.MathWidgets["tap-order"] = {
    render: function (box, it, api) {
      api = api || {};
      var cfg = (it && it.config) || {};
      var items = normItems(cfg.items);
      var asc = String(cfg.order === null || cfg.order === undefined ? "asc" : cfg.order).toLowerCase() !== "desc";
      var hintText = (typeof cfg.hint === "string" && cfg.hint)
        ? cfg.hint
        : (asc ? "Tryck från minsta till största" : "Tryck från största till minsta");

      var done = false, busy = false, step = 0;
      var wrap = U.el("div", { class: "to-wrap" });
      var grid = U.el("div", { class: "to-grid" });

      // ---- trasig config: lås aldrig barnet fast, men kräv ett medvetet tryck ----
      if (!items.length) {
        var go = U.el("div", {
          class: "to-tile", role: "button", tabindex: "0", "aria-label": "Fortsätt",
        }, ["Klar ✓"]);
        var fin = function () {
          if (done) return;
          done = true;
          go.classList.add("locked");
          go.setAttribute("aria-disabled", "true");
          if (U.click) U.click();
          if (api.solved) api.solved();
        };
        go.addEventListener("pointerdown", fin);
        go.addEventListener("keydown", function (e) { if (isEnter(e)) { e.preventDefault(); fin(); } });
        grid.appendChild(go);
        wrap.appendChild(U.el("p", { class: "to-hint", text: "Inget att sortera här." }));
        wrap.appendChild(grid);
        box.appendChild(wrap);
        return;
      }

      var prog = U.el("div", { class: "to-prog", "aria-live": "polite" });
      var order = items.slice().sort(function (a, b) {
        return asc ? a.value - b.value : b.value - a.value;
      });
      var recs = [];

      function updProg() {
        prog.textContent = done
          ? "Klart! 🎉"
          : step + " av " + items.length + " i ordning";
      }

      function resetChain() {
        for (var i = 0; i < recs.length; i++) {
          var r = recs[i];
          if (!r.locked) continue;
          r.locked = false;
          r.node.classList.remove("locked");
          r.node.removeAttribute("aria-disabled");
          r.node.setAttribute("aria-label", "Tryck på " + r.item.desc);
          if (r.badge && r.badge.parentNode) r.badge.parentNode.removeChild(r.badge);
          r.badge = null;
        }
        step = 0;
        updProg();
      }

      function tap(rec) {
        if (done || busy || rec.locked) return;
        if (rec.item.value === order[step].value) {
          rec.locked = true;
          step++;
          rec.node.classList.add("locked");
          rec.node.setAttribute("aria-disabled", "true");
          rec.node.setAttribute("aria-label", "Nummer " + step + ": " + rec.item.desc);
          rec.badge = U.el("span", { class: "to-badge", text: String(step) });
          rec.node.appendChild(rec.badge);
          if (U.click) U.click();
          if (step >= order.length) {
            done = true;
            updProg();
            if (api.solved) api.solved();
          } else {
            updProg();
          }
        } else {
          if (api.wrong) api.wrong();
          busy = true;
          grid.classList.remove("to-shake");
          void grid.offsetWidth;
          grid.classList.add("to-shake");
          setTimeout(function () {
            grid.classList.remove("to-shake");
            resetChain();
            busy = false;
          }, 420);
        }
      }

      U.shuffle(items).forEach(function (item) {
        var inner;
        if (item.shown) {
          inner = U.el("span", { class: "to-emo" });
          for (var j = 0; j < item.shown.n; j++) {
            inner.appendChild(U.el("span", { text: item.shown.emoji }));
          }
      } else if (item.icon) {
        inner = U.el("span", { class: "to-face" }, [
          U.el("span", { class: "to-icon", text: item.icon }),
          U.el("span", { class: "to-num", text: item.text }),
        ]);
      } else {
        inner = U.el("span", { text: item.text });
      }
        var node = U.el("div", {
          class: "to-tile", role: "button", tabindex: "0",
          "aria-label": "Tryck på " + item.desc,
        }, [inner]);
        var rec = { item: item, node: node, badge: null, locked: false };
        recs.push(rec);
        node.addEventListener("pointerdown", function () { tap(rec); });
        node.addEventListener("keydown", function (e) { if (isEnter(e)) { e.preventDefault(); tap(rec); } });
        grid.appendChild(node);
      });

      updProg();
      wrap.appendChild(U.el("p", { class: "to-hint", text: hintText }));
      wrap.appendChild(grid);
      wrap.appendChild(prog);
      box.appendChild(wrap);
    },
  };
})();
