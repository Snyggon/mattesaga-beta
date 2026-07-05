/* Räkna och tryck: tryck på varje föremål för att MARKERA det (grön markering + klickljud)
   och en löpande räknare hjälper barnet räkna visuellt. Tryck sedan på rätt tal.
   config: { count, emoji, max }. */
(function () {
  var U = window.MWUtil;
  if (!document.getElementById("ct-style")) {
    var st = document.createElement("style");
    st.id = "ct-style";
    st.textContent =
      ".tokens .token.tappable{cursor:pointer}" +
      ".tokens .token.counted{background:#eafbe7;border-color:#6fcf6f;box-shadow:0 0 0 .4cqh #6fcf6f;transform:scale(.93)}" +
      ".ct-tally{margin:1.4cqh auto .2cqh;font-weight:800;font-size:clamp(15px,3.2cqh,26px);color:#fff;text-align:center;opacity:.95}" +
      ".ct-tally b{display:inline-block;min-width:1.6em;color:#ffd86b}";
    document.head.appendChild(st);
  }
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["count-tap"] = {
    render: function (box, it, api) {
      var cfg = it.config;
      var count = cfg.count, emoji = cfg.emoji || "🍎";
      var hi = Math.max(cfg.max || count + 4, count + 2);

      var marked = 0;
      var tally = U.el("div", { class: "ct-tally" });
      function updTally() { tally.innerHTML = "Du har räknat: <b>" + marked + "</b>"; }

      var toks = U.el("div", { class: "tokens" });
      for (var i = 0; i < count; i++) {
        var tk = U.el("span", { class: "token tappable", role: "button", "aria-label": "Tryck för att räkna" }, [emoji]);
        tk.addEventListener("click", function () {
          var on = this.classList.toggle("counted");
          marked += on ? 1 : -1;
          if (U.click) U.click();
          updTally();
        });
        toks.appendChild(tk);
      }
      updTally();

      var opts = U.options(count, Math.min(5, hi + 1), 0, hi);
      var choices = U.el("div", { class: "choices" });
      opts.forEach(function (v) {
        choices.appendChild(U.el("button", {
          class: "choice", "aria-label": "Tal " + v, onclick: function (e) {
            if (v === count) { e.target.classList.add("right"); api.solved(); }
            else { e.target.classList.remove("wrong"); void e.target.offsetWidth; e.target.classList.add("wrong"); api.wrong(); }
          },
        }, [String(v)]));
      });

      box.appendChild(toks);
      box.appendChild(tally);
      box.appendChild(choices);
    },
  };
})();
