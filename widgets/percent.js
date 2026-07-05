/* Procent som andel: en stapel delad i 10 lika delar (varje = 10 %).
   Barnet trycker delar for att farga/avfarga och far ihop ratt procent.
   config: { target: heltal, multipel av 10, 0-100 }.
   CSS injiceras sjalv (drop-in): inga externa filer behovs. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function injectStyle() {
    if (document.getElementById("percent-style")) return;
    var css = ""
      + ".percent-instr{font-weight:800;font-size:clamp(16px,3.8cqh,28px);"
      + "color:#5a2a00;background:var(--brand2);padding:.6cqh 3cqw;"
      + "border-radius:999px;box-shadow:var(--shadow);text-align:center;}"
      + ".percent-bar{display:flex;width:min(92cqw,160cqh);"
      + "height:clamp(56px,16cqh,130px);background:#fff;border:.6cqh solid #fff;"
      + "border-radius:2.4cqh;overflow:hidden;box-shadow:var(--shadow);}"
      + ".percent-bar.shake{animation:shake .35s;}"
      + ".percent-bar.right{border-color:var(--good);"
      + "box-shadow:0 0 0 .5cqh rgba(63,178,127,.45),var(--shadow);}"
      + ".percent-seg{flex:1 1 0;min-width:30px;height:100%;background:#fff;"
      + "border:none;border-right:2px solid #e0d8c4;cursor:pointer;"
      + "transition:background .12s,transform .08s;}"
      + ".percent-seg:last-child{border-right:none;}"
      + ".percent-seg:active{transform:scaleY(.95);}"
      + ".percent-seg.filled{background:linear-gradient(180deg,var(--brand2),var(--brand));}"
      + ".percent-seg:disabled{cursor:default;}"
      + ".percent-readout{font-weight:800;font-size:clamp(16px,3.4cqh,26px);color:#fff;}";
    var st = document.createElement("style");
    st.id = "percent-style";
    st.textContent = css;
    document.head.appendChild(st);
  }

  // Snappa target till narmaste multipel av 10 inom [0,100]; default 50 om saknas.
  function snapTarget(v) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = 50;
    v = Math.round(v / 10) * 10;
    return Math.max(0, Math.min(100, v));
  }

  window.MathWidgets["percent"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = it.config || {};
      var target = snapTarget(cfg.target);
      var done = false;

      var instr = U.el("div", { class: "percent-instr", text: "Färga " + target + " %" });
      var bar = U.el("div", { class: "percent-bar" });
      var readout = U.el("div", { class: "percent-readout" });

      function countFilled() {
        var n = 0, segs = bar.querySelectorAll(".percent-seg");
        for (var i = 0; i < segs.length; i++) if (segs[i].classList.contains("filled")) n++;
        return n;
      }
      function updateReadout() {
        readout.textContent = (countFilled() * 10) + " %";
      }
      function toggle(seg) {
        if (done) return;
        var filled = seg.classList.toggle("filled");
        seg.setAttribute("aria-pressed", filled ? "true" : "false");
        updateReadout();
      }

      for (var i = 0; i < 10; i++) {
        (function () {
          var seg = U.el("button", {
            class: "percent-seg",
            type: "button",
            "aria-label": "Del " + (i + 1) + " av 10 (10 %)",
            "aria-pressed": "false",
            onclick: function () { toggle(seg); },
          });
          bar.appendChild(seg);
        })();
      }

      function check() {
        if (done) return;
        if (countFilled() * 10 === target) {
          done = true;
          bar.classList.add("right");
          var segs = bar.querySelectorAll(".percent-seg");
          for (var i = 0; i < segs.length; i++) segs[i].disabled = true;
          api.solved();
        } else {
          bar.classList.remove("shake"); void bar.offsetWidth; bar.classList.add("shake");
          api.wrong();
        }
      }

      box.appendChild(instr);
      box.appendChild(bar);
      box.appendChild(readout);
      box.appendChild(U.el("div", { class: "row-actions" }, [
        U.el("button", { class: "btn", type: "button", onclick: check }, ["Klar!"]),
      ]));
      updateReadout();
    },
  };
})();
