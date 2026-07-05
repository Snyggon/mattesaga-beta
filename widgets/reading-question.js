/* Läsförståelse: en fråga om den upplästa berättelsen. Välj rätt svar.
   Frågan står i header (it.prompt, läses upp). config: { options: [string], answer: number }.
   Svarar aldrig ut svaret; hints (it.hints) guidar tillbaka till texten. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  if (!document.getElementById("rq-style")) {
    var st = document.createElement("style"); st.id = "rq-style";
    st.textContent =
      ".rq-opts{display:flex;flex-direction:column;gap:1.4cqh;width:100%;max-width:94cqw;margin:0 auto}" +
      ".rq-opt{font-size:clamp(15px,3.1cqh,24px);font-weight:700;padding:1.5cqh 3cqw;border-radius:2cqh;" +
      "background:#fff;border:2px solid #e6dcc8;color:#3a2f22;cursor:pointer;text-align:left;line-height:1.3;transition:transform .1s}" +
      ".rq-opt:active{transform:scale(.98)}" +
      ".rq-opt.right{background:var(--good,#3fb27f);border-color:var(--good-dark,#2f8a62);color:#fff}" +
      ".rq-opt.wrong{animation:rq-shake .35s}" +
      "@keyframes rq-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}";
    document.head.appendChild(st);
  }
  window.MathWidgets["reading-question"] = {
    render: function (box, it, api) {
      var cfg = it.config || {};
      var opts = Array.isArray(cfg.options) ? cfg.options.slice() : [];
      var correct = opts[cfg.answer != null ? cfg.answer : 0];
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      var wrap = U.el("div", { class: "rq-opts" });
      opts.forEach(function (o) {
        wrap.appendChild(U.el("button", { class: "rq-opt", onclick: function (e) {
          var b = e.currentTarget;
          if (o === correct) { b.classList.add("right"); api.solved(); }
          else { b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [o]));
      });
      box.appendChild(wrap);
    },
  };
})();
