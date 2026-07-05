/* Addition/subtraktion med bildstöd + sifferknappsats.
   config: { a, b, op:"+"|"-", emoji,
             aItems?:[{emoji,n}], bItems?:[{emoji,n}] }  // grupper kan blanda föremål
   Svar = a op b. Visualiseringen följer aItems/bItems om de finns (rätt symboler). */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function group(items, fallbackEmoji, fallbackN, crossed) {
    var g = U.el("div", { class: "tokens addgroup" });
    var list = (items && items.length) ? items : [{ emoji: fallbackEmoji, n: fallbackN }];
    list.forEach(function (it) {
      for (var i = 0; i < it.n; i++) g.appendChild(U.el("span", { class: "token" + (crossed ? " crossed" : "") }, [it.emoji]));
    });
    return g;
  }

  window.MathWidgets["add-subtract"] = {
    render: function (box, it, api) {
      var cfg = it.config;
      var op = cfg.op === "-" ? "-" : "+";
      var a = Number.isInteger(cfg.a) ? cfg.a : (cfg.aItems || []).reduce(function (s, x) { return s + x.n; }, 0);
      var b = Number.isInteger(cfg.b) ? cfg.b : (cfg.bItems || []).reduce(function (s, x) { return s + x.n; }, 0);
      var answer = op === "+" ? a + b : a - b;

      var visual = U.el("div", { class: "tokens addrow" }, [
        group(cfg.aItems, cfg.emoji || "🍎", a, false),
        U.el("span", { class: "op", text: op }),
        group(cfg.bItems, cfg.emoji || "🍎", b, op === "-"),
      ]);

      var disp = U.el("div", { class: "answer-display", text: "?" });
      var current = "";
      function setDisp() { disp.textContent = current === "" ? "?" : current; }
      function press(v) { if (v === "back") current = current.slice(0, -1); else if (current.length < 4) current += v; setDisp(); }
      function check() {
        if (current === "") return;
        if (parseInt(current, 10) === answer) { disp.classList.add("right"); api.solved(); }
        else { disp.classList.remove("wrong"); void disp.offsetWidth; disp.classList.add("wrong"); api.wrong(); current = ""; setDisp(); }
      }

      var pad = U.el("div", { class: "keypad" });
      ["1","2","3","4","5","6","7","8","9"].forEach(function (d) { pad.appendChild(U.el("button", { class: "key", onclick: function () { press(d); } }, [d])); });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));

      box.appendChild(visual);
      box.appendChild(U.el("div", { class: "tokens addsum" }, [U.el("span", { class: "op", text: "=" }), disp]));
      box.appendChild(pad);
    },
  };
})();
