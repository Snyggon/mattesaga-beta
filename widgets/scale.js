/* Skala: vilken figur ar `factor` ganger sa stor (eller liten) som originalet?
   config: { factor: 2|3, mode: "larger"|"smaller", baseCqh?: number }.
   Sjalvinjicerar sin CSS (en gang) sa widgeten ar drop-in. */
(function () {
  var U = window.MWUtil;

  if (!document.getElementById("scale-style")) {
    var st = document.createElement("style");
    st.id = "scale-style";
    st.textContent = [
      ".scale-base{display:flex;flex-direction:column;align-items:center;gap:.9cqh;}",
      ".scale-cap{color:#fff;font-weight:800;font-size:clamp(11px,2.6cqh,20px);opacity:.92;}",
      ".scale-prompt{background:var(--panel);color:var(--ink);font-weight:800;",
      "font-size:clamp(14px,3cqh,24px);padding:1.2cqh 3cqw;border-radius:2cqh;",
      "box-shadow:var(--shadow);text-align:center;max-width:88cqw;}",
      ".scale-choices{align-items:center;}",
      ".scale-opt{min-width:0;padding:1.2cqh;}",
      ".scale-sq{background:var(--accent);border-radius:1.4cqh;box-shadow:0 .6cqh 0 rgba(0,0,0,.18);}",
      ".scale-base-sq{box-shadow:0 .6cqh 0 rgba(0,0,0,.18),0 0 0 .5cqh rgba(255,255,255,.20);}",
      ".scale-opt .scale-sq{box-shadow:none;}",
    ].join("");
    document.head.appendChild(st);
  }

  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["scale"] = {
    render: function (box, it, api) {
      var cfg = it.config || {};
      var factor = (cfg.factor === 3) ? 3 : 2;
      var mode = (cfg.mode === "smaller") ? "smaller" : "larger";
      var baseCqh = (typeof cfg.baseCqh === "number" && cfg.baseCqh > 0) ? cfg.baseCqh : 6;
      var target = mode === "larger" ? factor : 1 / factor;

      // multiplikatorer: original (1) + ratt svar + kontrasterande distraktorer
      var mults = [1, target];
      if (mode === "larger") {
        mults.push(0.5);
        mults.push(factor === 2 ? 3 : 2);
      } else {
        mults.push(factor);                // "multiplicerade i stallet" = vanligt fel
        mults.push(factor === 2 ? 3 : 0.5);
      }
      var uniq = [];
      mults.forEach(function (m) {
        for (var i = 0; i < uniq.length; i++) if (Math.abs(uniq[i] - m) < 1e-6) return;
        uniq.push(m);
      });
      uniq = U.shuffle(uniq);

      function sizeStr(m) {
        return "clamp(14px, " + (m * baseCqh).toFixed(2) + "cqh, 26cqh)";
      }
      function square(m) {
        var sq = U.el("div", { class: "scale-sq" });
        sq.style.width = sizeStr(m);
        sq.style.height = sizeStr(m);
        return sq;
      }

      // originalfigur (referens, ej tappbar)
      var baseSq = square(1);
      baseSq.classList.add("scale-base-sq");
      var baseBox = U.el("div", { class: "scale-base" }, [
        baseSq, U.el("div", { class: "scale-cap", text: "Originalfigur" }),
      ]);

      // instruktion pa ljus platta -> mork text
      var word = mode === "larger" ? "STOR" : "LITEN";
      var prompt = U.el("div", { class: "scale-prompt",
        text: "Vilken figur ar " + factor + " ganger sa " + word + "?" });

      // alternativ
      var solved = false;
      var choices = U.el("div", { class: "choices scale-choices" });
      uniq.forEach(function (m) {
        var btn = U.el("button", { class: "choice scale-opt", "aria-label": "Valj figur",
          onclick: function (e) {
            if (solved) return;
            var t = e.currentTarget;
            if (Math.abs(m - target) < 1e-6) {
              solved = true;
              t.classList.add("right");
              api.solved();
            } else {
              t.classList.remove("wrong"); void t.offsetWidth; t.classList.add("wrong");
              api.wrong();
            }
          } }, [square(m)]);
        choices.appendChild(btn);
      });

      box.appendChild(baseBox);
      box.appendChild(prompt);
      box.appendChild(choices);
    },
  };
})();
