/* Spegelsymmetri: spegla vanster halva i hoger halva over en lodrat spegellinje.
   config: { cols: jamnt heltal, rows: heltal, left: [[r,c], ...] med c < cols/2 }.
   Barnet trycker pa hoger ruta (r, cols-1-c) sa att hoger blir en exakt spegelbild. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var STYLE_ID = "symmetry-style";
  if (!document.getElementById(STYLE_ID)) {
    var css = [
      ".sym-hint{color:#fff;font-weight:700;font-size:clamp(13px,2.9cqh,22px);text-align:center;max-width:84cqw;opacity:.95;line-height:1.35}",
      ".sym-wrap{position:relative;display:inline-block}",
      ".sym-grid{display:grid;width:max-content;--sym-cell:clamp(36px,6.4cqh,56px);grid-auto-rows:var(--sym-cell);gap:clamp(3px,.8cqh,7px);padding:clamp(4px,1cqh,10px);background:rgba(255,255,255,.06);border-radius:1.6cqh}",
      ".sym-cell{width:var(--sym-cell);height:var(--sym-cell);border-radius:clamp(4px,1cqh,9px);border:2px solid #cdbf9e;background:#fdf7ec;padding:0;transition:transform .08s,background .12s,border-color .12s}",
      ".sym-left{cursor:default}",
      ".sym-left.on{background:var(--brand);border-color:var(--brand);box-shadow:inset 0 0 0 .4cqh rgba(255,255,255,.28)}",
      ".sym-right{cursor:pointer;box-shadow:0 .5cqh 0 #d9cbab}",
      ".sym-right:hover{border-color:var(--accent)}",
      ".sym-right:active{transform:translateY(.4cqh);box-shadow:0 .1cqh 0 #d9cbab}",
      ".sym-right.on{background:var(--brand);border-color:var(--brand);box-shadow:inset 0 0 0 .4cqh rgba(255,255,255,.28),0 .5cqh 0 var(--brand)}",
      ".sym-line{position:absolute;top:clamp(4px,1cqh,10px);bottom:clamp(4px,1cqh,10px);left:50%;width:clamp(3px,.85cqh,6px);transform:translateX(-50%);background:repeating-linear-gradient(180deg,var(--brand2) 0 9px,transparent 9px 18px);border-radius:999px;pointer-events:none;filter:drop-shadow(0 0 4px rgba(255,210,77,.7))}",
      ".sym-grid.sym-shaking{animation:sym-shake .4s}",
      "@keyframes sym-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}",
    ].join("\n");
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  function toInt(v, d) { var n = parseInt(v, 10); return isFinite(n) ? n : d; }

  window.MathWidgets["symmetry"] = {
    render: function (box, it, api) {
      var cfg = (it && it.config) || {};

      var cols = toInt(cfg.cols, 6);
      if (cols < 2) cols = 2;
      if (cols % 2 !== 0) cols -= 1;     // spegellinjen kraver jamnt antal kolumner
      if (cols < 2) cols = 2;
      var rows = toInt(cfg.rows, 5);
      if (rows < 1) rows = 1;
      var half = cols / 2;

      // vanster ifyllda celler (referensbilden) -> mangd "r,c"
      var leftSet = {};
      (Array.isArray(cfg.left) ? cfg.left : []).forEach(function (p) {
        if (!p || p.length < 2) return;
        var r = toInt(p[0], -1), c = toInt(p[1], -1);
        if (r >= 0 && r < rows && c >= 0 && c < half) leftSet[r + "," + c] = true;
      });

      // forvantad spegel i hoger halva -> mangd "r,c"
      var expect = {};
      Object.keys(leftSet).forEach(function (k) {
        var rc = k.split(","), r = +rc[0], c = +rc[1];
        expect[r + "," + (cols - 1 - c)] = true;
      });

      var right = {};            // barnets ifyllda hogerceller
      var nodes = {};            // "r,c" -> hogercellens node

      var grid = U.el("div", { class: "sym-grid" });
      grid.style.gridTemplateColumns = "repeat(" + cols + ", var(--sym-cell))";

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var key = r + "," + c;
          if (c < half) {
            grid.appendChild(U.el("div", {
              class: "sym-cell sym-left" + (leftSet[key] ? " on" : ""),
              "aria-hidden": "true",
            }));
          } else {
            (function (rr, cc, kk) {
              var node = U.el("button", {
                class: "sym-cell sym-right",
                type: "button",
                "aria-label": "Ruta rad " + (rr + 1) + ", kolumn " + (cc + 1),
                onclick: function () {
                  if (right[kk]) { delete right[kk]; node.classList.remove("on"); }
                  else { right[kk] = true; node.classList.add("on"); }
                },
              });
              nodes[kk] = node;
              grid.appendChild(node);
            })(r, c, key);
          }
        }
      }

      var line = U.el("div", { class: "sym-line", "aria-hidden": "true" });
      var wrap = U.el("div", { class: "sym-wrap" }, [grid, line]);

      function check() {
        var ek = Object.keys(expect), rk = Object.keys(right);
        var ok = ek.length === rk.length && ek.every(function (k) { return right[k]; });
        if (ok) { api.solved(); }
        else {
          grid.classList.remove("sym-shaking"); void grid.offsetWidth; grid.classList.add("sym-shaking");
          api.wrong();
        }
      }

      box.appendChild(U.el("div", { class: "sym-hint", text: "Tryck pa rutorna till hoger sa att hoger sida blir en spegelbild av vanster." }));
      box.appendChild(wrap);
      box.appendChild(U.el("div", { class: "row-actions" }, [U.el("button", { class: "btn", onclick: check }, ["Klar!"])]));
    },
  };
})();
