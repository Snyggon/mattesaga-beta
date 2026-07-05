/* Brak: fixera helheten i lika delar och farga ratt antal (halften, tredjedel, fjardedel).
   config: { parts: 2|3|4, target: antal delar som ska fargas }.
   CSS injiceras sjalv (drop-in): inga externa filer behovs. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function injectStyle() {
    if (document.getElementById("fraction-style")) return;
    var css = ""
      + ".fraction-instr{font-weight:800;font-size:clamp(16px,3.8cqh,28px);"
      + "color:#5a2a00;background:var(--brand2);padding:.6cqh 3cqw;"
      + "border-radius:999px;box-shadow:var(--shadow);text-align:center;}"
      + ".fraction-bar{display:flex;width:min(78cqw,120cqh);"
      + "height:clamp(64px,18cqh,150px);background:#fff;border:.6cqh solid #fff;"
      + "border-radius:2.4cqh;overflow:hidden;box-shadow:var(--shadow);}"
      + ".fraction-bar.shake{animation:shake .35s;}"
      + ".fraction-bar.right{border-color:var(--good);"
      + "box-shadow:0 0 0 .5cqh rgba(63,178,127,.45),var(--shadow);}"
      + ".fraction-seg{flex:1 1 0;min-width:40px;height:100%;background:#fff;"
      + "border:none;border-right:3px dashed #cdbf9f;cursor:pointer;"
      + "transition:background .12s,transform .08s;}"
      + ".fraction-seg:last-child{border-right:none;}"
      + ".fraction-seg:active{transform:scale(.97);}"
      + ".fraction-seg.filled{background:linear-gradient(180deg,var(--brand2),var(--brand));}"
      + ".fraction-seg:disabled{cursor:default;}"
      + ".fraction-readout{font-weight:800;font-size:clamp(14px,3cqh,24px);color:#fff;}";
    var st = document.createElement("style");
    st.id = "fraction-style";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function clampInt(v, lo, hi, def) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = def;
    return Math.max(lo, Math.min(hi, v));
  }

  // Svenskt brak-namn nar det gar att uttrycka enkelt, annars tom strang.
  function fractionName(t, p) {
    var ones = ["noll", "en", "tva", "tre", "fyra"];
    if (t <= 0) return "";
    if (t === p) return "en hel";
    if (p === 2 && t === 1) return "en halv";
    var denom = ({ 2: "halv", 3: "tredjedel", 4: "fjardedel" })[p];
    if (!denom) return "";
    if (t === 1) return "en " + denom;
    var plural = denom === "halv" ? "halvor" : denom + "ar";
    return (ones[t] || String(t)) + " " + plural;
  }

  window.MathWidgets["fraction"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = it.config || {};
      var parts = clampInt(cfg.parts, 2, 4, 2);
      var target = clampInt(cfg.target, 1, parts, 1);
      var done = false;

      var name = fractionName(target, parts);
      var instrText = "Farga " + target + " av " + parts + (name ? " = " + name : "");
      var instr = U.el("div", { class: "fraction-instr", text: instrText });

      var bar = U.el("div", { class: "fraction-bar" });
      var readout = U.el("div", { class: "fraction-readout" });

      function countFilled() {
        var n = 0, segs = bar.querySelectorAll(".fraction-seg");
        for (var i = 0; i < segs.length; i++) if (segs[i].classList.contains("filled")) n++;
        return n;
      }
      function updateReadout() {
        readout.textContent = "Fargade delar: " + countFilled() + " av " + parts;
      }
      function toggle(seg) {
        if (done) return;
        var filled = seg.classList.toggle("filled");
        seg.setAttribute("aria-pressed", filled ? "true" : "false");
        updateReadout();
      }

      for (var i = 0; i < parts; i++) {
        (function () {
          var seg = U.el("button", {
            class: "fraction-seg",
            type: "button",
            "aria-label": "Del " + (i + 1),
            "aria-pressed": "false",
            onclick: function () { toggle(seg); },
          });
          bar.appendChild(seg);
        })();
      }

      function check() {
        if (done) return;
        if (countFilled() === target) {
          done = true;
          bar.classList.add("right");
          var segs = bar.querySelectorAll(".fraction-seg");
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
        U.el("button", { class: "btn", onclick: check }, ["Klar!"]),
      ]));
      updateReadout();
    },
  };
})();
