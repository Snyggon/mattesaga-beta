/* Volym med enhetskuber.
   config: { w, h, d }  (sma heltal, var <=5)  ->  visar `d` lager,
   varje lager ett w x h-rutnat av sma kuber, markt 'Lager 1..d'.
   Fraga (ljus platta): 'Hur manga kuber ar det totalt?'.
   Svar = w * h * d. Barnet matar in totalen med sifferknappsats (avslojas aldrig).
   CSS self-injecting (drop-in): kraver ingen separat .css-fil. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function injectStyle() {
    if (document.getElementById("volume-style")) return;
    var css =
      ".volume-root{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6cqh;width:100%;}" +
      ".volume-layers{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:1.2cqh 2.4cqw;max-width:94cqw;}" +
      ".volume-layer{display:flex;flex-direction:column;align-items:center;gap:.8cqh;}" +
      ".volume-label{color:#fff;font-weight:800;font-size:clamp(12px,2.6cqh,20px);text-shadow:0 1px 2px rgba(0,0,0,.45);}" +
      ".volume-grid{display:grid;gap:.5cqh;padding:1cqh;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:1cqh;}" +
      ".volume-cube{width:clamp(16px,3.4cqh,30px);height:clamp(16px,3.4cqh,30px);border-radius:3px;" +
        "background:linear-gradient(135deg,#ffe08a 0%,#ffd24d 48%,#f0b73a 100%);border:1px solid rgba(0,0,0,.18);" +
        "box-shadow:inset .25cqh .25cqh 0 rgba(255,255,255,.5),inset -.25cqh -.25cqh 0 rgba(0,0,0,.16);}" +
      ".volume-prompt{background:#fff;color:var(--ink);font-weight:900;text-align:center;" +
        "font-size:clamp(15px,3.2cqh,26px);padding:.5em .9em;border-radius:1.4cqh;box-shadow:0 .6cqh 0 #e6dcc8;max-width:90cqw;}" +
      ".volume-sum{display:flex;align-items:center;justify-content:center;}" +
      ".volume-display.right{border-color:var(--good);color:var(--good);box-shadow:0 .6cqh 0 var(--good);}" +
      ".volume-display.volume-shake{animation:shake .35s;border-color:var(--bad);}";
    var s = document.createElement("style");
    s.id = "volume-style";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function dim(v, def) {
    return Number.isInteger(v) && v > 0 ? Math.min(v, 6) : def;
  }

  window.MathWidgets["volume"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};
      var w = dim(cfg.w, 3);
      var h = dim(cfg.h, 2);
      var d = dim(cfg.d, 2);
      var answer = w * h * d;

      var root = U.el("div", { class: "volume-root" });

      // Ett lager per "d": ett w x h-rutnat av sma kuber, markt 'Lager n'.
      var layers = U.el("div", { class: "volume-layers" });
      for (var l = 0; l < d; l++) {
        var layer = U.el("div", { class: "volume-layer" });
        layer.appendChild(U.el("div", { class: "volume-label" }, ["Lager " + (l + 1)]));
        var grid = U.el("div", { class: "volume-grid" });
        grid.style.gridTemplateColumns = "repeat(" + w + ", auto)";
        for (var c = 0; c < w * h; c++) {
          grid.appendChild(U.el("div", { class: "volume-cube" }));
        }
        layer.appendChild(grid);
        layers.appendChild(layer);
      }
      root.appendChild(layers);

      root.appendChild(U.el("div", { class: "volume-prompt" }, [
        "Hur många kuber är det totalt?",
      ]));

      var disp = U.el("div", { class: "answer-display volume-display", text: "?" });
      var current = "";
      function setDisp() { disp.textContent = current === "" ? "?" : current; }
      function press(v) {
        if (disp.classList.contains("right")) return;
        if (v === "back") current = current.slice(0, -1);
        else if (current.length < 4) current += v;
        setDisp();
      }
      function check() {
        if (disp.classList.contains("right") || current === "") return;
        if (parseInt(current, 10) === answer) {
          disp.classList.remove("volume-shake");
          disp.classList.add("right");
          api.solved();
        } else {
          disp.classList.remove("volume-shake");
          void disp.offsetWidth;
          disp.classList.add("volume-shake");
          api.wrong();
          current = "";
          setDisp();
        }
      }

      var pad = U.el("div", { class: "keypad" });
      ["1","2","3","4","5","6","7","8","9"].forEach(function (n) {
        pad.appendChild(U.el("button", { class: "key", onclick: function (e) { press(e.currentTarget.textContent); } }, [n]));
      });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));

      root.appendChild(U.el("div", { class: "volume-sum" }, [disp]));
      root.appendChild(pad);

      box.appendChild(root);
    },
  };
})();
