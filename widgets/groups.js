/* Multiplikation som lika grupper / upprepad addition.
   config: { groups, per, emoji }  -> visar `groups` korgar med `per` emoji i varje.
   Svar = groups * per. Barnet matar in totalen med sifferknappsats (avslojas aldrig).
   CSS self-injecting (drop-in): kraver ingen separat .css-fil. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function injectStyle() {
    if (document.getElementById("groups-style")) return;
    var css =
      ".groups-root{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6cqh;width:100%;}" +
      ".groups-prompt{color:#fff;font-weight:900;font-size:clamp(16px,3.6cqh,30px);text-align:center;}" +
      ".groups-baskets{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:1.4cqh;max-width:94cqw;}" +
      ".groups-basket{background:#fff7ec;border:3px dashed var(--brand);border-radius:1.8cqh;padding:1cqh 1.2cqw;box-shadow:0 .6cqh 0 #e6dcc8;min-width:clamp(48px,9cqh,92px);}" +
      ".groups-items{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.5cqh;max-width:22cqw;}" +
      ".groups-item{font-size:clamp(16px,3.6cqh,30px);line-height:1;user-select:none;color:var(--ink);}" +
      ".groups-sum{display:flex;align-items:center;justify-content:center;}" +
      ".groups-display.right{border-color:var(--good);color:var(--good);box-shadow:0 .6cqh 0 var(--good);}" +
      ".groups-display.groups-shake{animation:shake .35s;border-color:var(--bad);}";
    var s = document.createElement("style");
    s.id = "groups-style";
    s.textContent = css;
    document.head.appendChild(s);
  }

  window.MathWidgets["groups"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};
      var groups = Number.isInteger(cfg.groups) && cfg.groups > 0 ? cfg.groups : 3;
      var per = Number.isInteger(cfg.per) && cfg.per > 0 ? cfg.per : 4;
      var emoji = cfg.emoji || "🍎";
      var answer = groups * per;

      var root = U.el("div", { class: "groups-root" });

      root.appendChild(U.el("div", { class: "groups-prompt" }, [
        groups + " grupper med " + per,
      ]));

      var baskets = U.el("div", { class: "groups-baskets" });
      for (var g = 0; g < groups; g++) {
        var basket = U.el("div", { class: "groups-basket" });
        var items = U.el("div", { class: "groups-items" });
        for (var i = 0; i < per; i++) {
          items.appendChild(U.el("span", { class: "groups-item" }, [emoji]));
        }
        basket.appendChild(items);
        baskets.appendChild(basket);
      }
      root.appendChild(baskets);

      var disp = U.el("div", { class: "answer-display groups-display", text: "?" });
      var current = "";
      function setDisp() { disp.textContent = current === "" ? "?" : current; }
      function press(v) {
        if (v === "back") current = current.slice(0, -1);
        else if (current.length < 4) current += v;
        setDisp();
      }
      function check() {
        if (current === "") return;
        if (parseInt(current, 10) === answer) {
          disp.classList.remove("groups-shake");
          disp.classList.add("right");
          api.solved();
        } else {
          disp.classList.remove("groups-shake");
          void disp.offsetWidth;
          disp.classList.add("groups-shake");
          api.wrong();
          current = "";
          setDisp();
        }
      }

      var pad = U.el("div", { class: "keypad" });
      ["1","2","3","4","5","6","7","8","9"].forEach(function (d) {
        pad.appendChild(U.el("button", { class: "key", onclick: function (e) { press(e.currentTarget.textContent); } }, [d]));
      });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));

      root.appendChild(U.el("div", { class: "groups-sum" }, [disp]));
      root.appendChild(pad);

      box.appendChild(root);
    },
  };
})();
