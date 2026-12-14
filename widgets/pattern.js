/* Mönster: vad kommer härnäst i följden? (tal- eller geometriska mönster)
   config: { items:[synliga steg], answer, options, presentation?:"pennants" (rita 🔴🟡🔵 som vimplar) }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function isEmoji(s) { return /\p{Extended_Pictographic}/u.test(s); }

  window.MathWidgets["pattern"] = {
    render: function (box, it, api) {
      var items = it.config.items || [];
      var answer = String(it.config.answer);
      var options = it.config.options || [];
      var emojiMode = items.some(isEmoji);
      var pennant = it.config.presentation === "pennants";
      var COLORS = { "🔴": "#e23b3b", "🟡": "#f2c037", "🔵": "#3b7fe2" };
      var NAMES = { "🔴": "röd", "🟡": "gul", "🔵": "blå" };

      if (pennant && !document.getElementById("pat-vimpel-style")) {
        var st = document.createElement("style");
        st.id = "pat-vimpel-style";
        st.textContent =
          ".pat-vimpel{display:inline-block;width:clamp(22px,5.4cqh,46px);height:clamp(26px,6.6cqh,56px);clip-path:polygon(0 0,100% 0,50% 100%);border-radius:2px 2px 0 0;box-shadow:0 .3cqh .6cqh rgba(0,0,0,.28)}" +
          ".pat-chip.vimpel,.choice.vimpel{display:inline-flex;align-items:flex-start;justify-content:center;padding-top:.4cqh}";
        document.head.appendChild(st);
      }
      function faceOf(x) {
        var s = String(x);
        if (!(pennant && COLORS[s])) return null;
        return U.el("span", { class: "pat-vimpel", style: "background:" + COLORS[s], role: "img", "aria-label": NAMES[s] + " vimpel" });
      }

      var seq = U.el("div", { class: "pat-seq" });
      items.forEach(function (x) {
        var f = faceOf(x);
        if (f) seq.appendChild(U.el("div", { class: "pat-chip emoji vimpel" }, [f]));
        else seq.appendChild(U.el("div", { class: "pat-chip" + (emojiMode ? " emoji" : "") }, [String(x)]));
      });
      seq.appendChild(U.el("div", { class: "pat-chip pat-q", text: "?" }));

      var choices = U.el("div", { class: "choices" });
      options.forEach(function (v) {
        var f = faceOf(v);
        var cls = "choice" + (f ? " vimpel" : (emojiMode && isEmoji(String(v)) ? " emoji" : ""));
        choices.appendChild(U.el("button", { class: cls, onclick: function (e) {
          if (String(v) === answer) { e.currentTarget.classList.add("right"); api.solved(); }
          else { var b = e.currentTarget; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [f || String(v)]));
      });

      box.appendChild(seq);
      box.appendChild(choices);
    },
  };
})();
