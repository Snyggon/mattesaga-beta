/* Decimaltal (tiondelar): en vagrat stapel i 10 lika delar, de forsta `tenths`
   delarna fargade och resten tomma. Eleven valjer ratt decimaltal i svensk form.
   config: { tenths: heltal 0-10 }. Varde = tenths/10.
   CSS injiceras sjalv (drop-in): inga externa filer behovs. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function injectStyle() {
    if (document.getElementById("decimal-style")) return;
    var css = ""
      + ".decimal-instr{font-weight:800;font-size:clamp(16px,3.8cqh,28px);"
      + "color:#5a2a00;background:var(--brand2);padding:.6cqh 3cqw;"
      + "border-radius:999px;box-shadow:var(--shadow);text-align:center;}"
      + ".decimal-bar{display:flex;width:min(82cqw,128cqh);"
      + "height:clamp(56px,16cqh,140px);background:#fff;border:.6cqh solid #fff;"
      + "border-radius:2.4cqh;overflow:hidden;box-shadow:var(--shadow);}"
      + ".decimal-seg{flex:1 1 0;height:100%;background:#fff;"
      + "border-right:3px dashed #cdbf9f;transition:background .12s;}"
      + ".decimal-seg:last-child{border-right:none;}"
      + ".decimal-seg.filled{background:linear-gradient(180deg,var(--brand2),var(--brand));}";
    var st = document.createElement("style");
    st.id = "decimal-style";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function clampInt(v, lo, hi, def) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = def;
    return Math.max(lo, Math.min(hi, v));
  }

  // Svensk decimalform for tiondelar: 0 -> "0,0", 4 -> "0,4", 10 -> "1,0".
  function fmt(t) {
    return t >= 10 ? "1,0" : "0," + t;
  }

  window.MathWidgets["decimal"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};
      var tenths = clampInt(cfg.tenths, 0, 10, 4);
      var done = false;

      var instr = U.el("div", { class: "decimal-instr", text: "Hur stor del är färgad?" });

      var bar = U.el("div", { class: "decimal-bar", "aria-hidden": "true" });
      for (var i = 0; i < 10; i++) {
        bar.appendChild(U.el("div", { class: i < tenths ? "decimal-seg filled" : "decimal-seg" }));
      }

      var opts = U.options(tenths, 4, 0, 10);
      var choices = U.el("div", { class: "choices" });
      opts.forEach(function (v) {
        choices.appendChild(U.el("button", {
          class: "choice", type: "button", "aria-label": fmt(v),
          onclick: function (e) {
            if (done) return;
            var b = e.currentTarget;
            if (v === tenths) {
              done = true;
              b.classList.add("right");
              api.solved();
            } else {
              b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
              api.wrong();
            }
          },
        }, [fmt(v)]));
      });

      box.appendChild(instr);
      box.appendChild(bar);
      box.appendChild(choices);
    },
  };
})();
