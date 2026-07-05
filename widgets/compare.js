/* Jämför mängder: vilken hög är störst? Välj rätt relation (>, =, <).
   config: { left, right, emojiLeft, emojiRight, emoji }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["compare"] = {
    render: function (box, it, api) {
      var cfg = it.config;
      var eL = cfg.emojiLeft || cfg.emoji || "🌰";
      var eR = cfg.emojiRight || cfg.emoji || "🌰";
      var L = cfg.left, R = cfg.right;
      var truth = L > R ? ">" : L < R ? "<" : "=";

      function pile(n, emoji, label) {
        var toks = U.el("div", { class: "tokens" });
        for (var i = 0; i < n; i++) toks.appendChild(U.el("span", { class: "token" }, [emoji]));
        return U.el("div", { class: "pile" }, [
          U.el("h4", { text: label }), toks, U.el("div", { class: "count", text: String(n) }),
        ]);
      }
      box.appendChild(U.el("div", { class: "piles" }, [pile(L, eL, "Vänster"), pile(R, eR, "Höger")]));

      var opts = [
        { sym: ">", txt: "Vänster har fler" },
        { sym: "=", txt: "Lika många" },
        { sym: "<", txt: "Höger har fler" },
      ];
      var choices = U.el("div", { class: "choices" });
      opts.forEach(function (o) {
        choices.appendChild(U.el("button", { class: "choice cmp",
          onclick: function (e) {
            var t = e.currentTarget;
            if (o.sym === truth) { t.classList.add("right"); api.solved(); }
            else { t.classList.remove("wrong"); void t.offsetWidth; t.classList.add("wrong"); api.wrong(); }
          } }, [U.el("div", { class: "cmp-sym", text: o.sym }), o.txt]));
      });
      box.appendChild(choices);
    },
  };
})();
