/* Area & omkrets: rita en rektangel w x h pa ett rutnat av enhetsrutor.
   config: { w:heltal, h:heltal, mode:"area"|"perimeter" }
   Svar: area = w*h ; perimeter (omkrets) = 2*(w+h). Barnet matar in med sifferknappsats.
   CSS self-injectas (guardad style#area-style). Svaret avslojas aldrig i text. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".area-q{margin:0;color:var(--ink);background:var(--panel);font-weight:800;text-align:center;",
    "  padding:1.2cqh 2.6cqw;border-radius:2cqw;box-shadow:var(--shadow);max-width:92cqw;",
    "  font-size:clamp(15px,3.3cqh,26px);}",
    ".area-scroll{max-width:92cqw;overflow:auto;padding:1cqh;display:flex;justify-content:center;}",
    ".area-grid{display:grid;gap:2px;padding:2px;background:rgba(255,255,255,.32);",
    "  border-radius:1cqh;box-shadow:var(--shadow);border:3px solid transparent;",
    "  transition:border-color .2s,box-shadow .2s;}",
    ".area-grid.peri{border-color:var(--brand2);",
    "  box-shadow:0 0 0 3px rgba(255,255,255,.4),var(--shadow);}",
    ".area-cell{width:var(--cell);height:var(--cell);border-radius:.5cqh;",
    "  background:linear-gradient(180deg,var(--brand2),var(--brand));",
    "  border:1px solid rgba(217,112,31,.55);}",
    ".area-disp{font-size:clamp(20px,4.4cqh,34px);font-weight:900;min-width:11cqh;text-align:center;",
    "  color:var(--ink);background:#fff;border:3px solid #efe3cd;border-radius:1.4cqh;padding:.05em .4em;",
    "  transition:background .15s,border-color .15s,color .15s;}",
    ".area-disp.wrong{animation:shake .35s;border-color:var(--bad);background:#ffe3da;}",
    ".area-disp.right{border-color:var(--good);background:var(--good);color:#fff;}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("area-style")) return;
    var s = document.createElement("style");
    s.id = "area-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function toPosInt(v, def) {
    var n = parseInt(v, 10);
    if (!isFinite(n) || n < 1) return def;
    return Math.min(n, 20);
  }

  window.MathWidgets["area"] = {
    render: function (box, it, api) {
      injectStyle();
      var cfg = (it && it.config) || {};
      var w = toPosInt(cfg.w, 3);
      var h = toPosInt(cfg.h, 2);
      var mode = cfg.mode === "perimeter" ? "perimeter" : "area";
      var answer = mode === "perimeter" ? 2 * (w + h) : w * h;

      // fraga pa ljus platta
      var qText = mode === "perimeter"
        ? "Hur lång är omkretsen (rutor runt om)?"
        : "Hur många rutor är arean?";
      box.appendChild(U.el("p", { class: "area-q", text: qText }));

      // rutnat: skala rutstorlek efter antal rutor sa allt far plats
      var maxDim = Math.max(w, h);
      var cap = maxDim <= 4 ? 46 : maxDim <= 6 ? 38 : maxDim <= 8 ? 30 : maxDim <= 11 ? 24 : 18;
      var cqh = Math.max(4.5, Math.min(8.5, 40 / h));
      var cell = "clamp(14px," + cqh.toFixed(1) + "cqh," + cap + "px)";

      var grid = U.el("div", { class: "area-grid" + (mode === "perimeter" ? " peri" : "") });
      grid.style.gridTemplateColumns = "repeat(" + w + ", var(--cell))";
      grid.style.setProperty("--cell", cell);
      for (var i = 0; i < w * h; i++) grid.appendChild(U.el("div", { class: "area-cell" }));
      box.appendChild(U.el("div", { class: "area-scroll" }, [grid]));

      // svarsruta + sifferknappsats
      var disp = U.el("div", { class: "area-disp", text: "?" });
      var current = "";
      var done = false;
      function setDisp() { disp.textContent = current === "" ? "?" : current; }
      function press(v) {
        if (done) return;
        if (v === "back") current = current.slice(0, -1);
        else if (current.length < 4) current += v;
        setDisp();
      }
      function check() {
        if (done || current === "") return;
        if (parseInt(current, 10) === answer) {
          done = true;
          disp.classList.add("right");
          api.solved();
        } else {
          disp.classList.remove("wrong");
          void disp.offsetWidth;
          disp.classList.add("wrong");
          api.wrong();
          current = "";
          setDisp();
        }
      }

      var pad = U.el("div", { class: "keypad" });
      ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach(function (d) {
        pad.appendChild(U.el("button", { class: "key", onclick: function () { press(d); } }, [d]));
      });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));

      box.appendChild(disp);
      box.appendChild(pad);
    },
  };
})();
