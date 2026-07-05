/* Koordinatsystem (forsta kvadranten): satt en punkt pa (x, y).
   config: { x: heltal, y: heltal, max: heltal (rutnatets storlek, default 6) }.
   Origo nere till vanster, x oker at hoger, y oker uppat. Varje gitterpunkt ar tappbar.
   Ratt punkt (x, y) -> markera + api.solved(); fel punkt -> kort rod markering + api.wrong().
   CSS self-injectas (guardad style#coordinate-style). Classic script, inga beroenden. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var STYLE_ID = "coordinate-style";
  if (!document.getElementById(STYLE_ID)) {
    var css = [
      ".coordinate-wrap{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;width:100%;}",
      // ljus instruktionsplatta: vit botten -> mork text (kontrast pa mork scen)
      ".coordinate-hint{margin:0;background:#fff;color:var(--ink);font-weight:800;",
      "  font-size:clamp(14px,3.2cqh,24px);line-height:1.25;text-align:center;",
      "  padding:.5em .9em;border-radius:1.4cqh;box-shadow:0 .6cqh 0 #e6dcc8;max-width:90cqw;}",
      ".coordinate-hint b{color:var(--brand);white-space:nowrap;}",
      ".coordinate-svgwrap{display:flex;justify-content:center;width:100%;}",
      ".coordinate-svg{width:min(94cqw,60cqh);height:auto;display:block;",
      "  touch-action:manipulation;-webkit-tap-highlight-color:transparent;}",
      ".coordinate-grid{stroke:rgba(255,255,255,.16);stroke-width:1.2;fill:none;}",
      ".coordinate-axis{stroke:#fff;stroke-width:3.2;stroke-linecap:round;fill:none;}",
      ".coordinate-arrow{fill:#fff;}",
      ".coordinate-num{fill:#fff;font-family:inherit;font-weight:800;font-size:20px;",
      "  paint-order:stroke;stroke:rgba(0,0,0,.25);stroke-width:.6px;}",
      ".coordinate-axlabel{fill:var(--brand2);font-family:inherit;font-weight:900;font-size:24px;}",
      ".coordinate-dot{fill:rgba(255,255,255,.55);stroke:rgba(255,255,255,0);stroke-width:2;",
      "  transform-box:fill-box;transform-origin:center;",
      "  transition:fill .15s,stroke .15s;pointer-events:none;}",
      ".coordinate-hit{fill:#000;fill-opacity:0;cursor:pointer;}",
      ".coordinate-pt{outline:none;}",
      ".coordinate-pt:hover .coordinate-dot,.coordinate-pt:focus .coordinate-dot{",
      "  fill:#fff;stroke:var(--brand2);}",
      ".coordinate-dot.right{fill:var(--good);stroke:#fff;stroke-width:3;",
      "  animation:coordinate-pop .35s ease;}",
      ".coordinate-dot.wrong{fill:var(--bad);stroke:#fff;stroke-width:2;}",
      ".coordinate-pt.coordinate-nudge{transform-box:fill-box;transform-origin:center;",
      "  animation:coordinate-nudge .4s;}",
      "@keyframes coordinate-nudge{0%,100%{transform:translateX(0)}",
      "  25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}",
      "@keyframes coordinate-pop{0%{transform:scale(.7)}45%{transform:scale(1.5)}100%{transform:scale(1)}}",
    ].join("");
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  function toInt(v, d) { var n = parseInt(v, 10); return isFinite(n) ? n : d; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  window.MathWidgets["coordinate"] = {
    render: function (box, it, api) {
      var cfg = (it && it.config) || {};

      var N = clamp(toInt(cfg.max, 6), 2, 12);                 // rutnatets storlek 0..N
      var tx = clamp(toInt(cfg.x, Math.min(2, N)), 0, N);      // mal-x (defensiv default)
      var ty = clamp(toInt(cfg.y, Math.min(3, N)), 0, N);      // mal-y

      // ---- geometri i viewBox-enheter ----
      var S = 40;                                  // cellstorlek
      var ML = 1.4 * S, MR = 0.9 * S, MT = 0.9 * S, MB = 1.4 * S;
      var plot = N * S;
      var vbW = ML + plot + MR, vbH = MT + plot + MB;
      var ox = ML, oy = MT + plot;                 // origo nere till vanster
      function PX(c) { return ML + c * S; }        // x at hoger
      function PY(r) { return oy - r * S; }        // y uppat

      var parts = [];

      // rutnat
      for (var i = 0; i <= N; i++) {
        parts.push('<line class="coordinate-grid" x1="' + PX(i) + '" y1="' + PY(0) + '" x2="' + PX(i) + '" y2="' + PY(N) + '"/>');
        parts.push('<line class="coordinate-grid" x1="' + PX(0) + '" y1="' + PY(i) + '" x2="' + PX(N) + '" y2="' + PY(i) + '"/>');
      }

      // axlar med pilspetsar
      var ext = S * 0.4;                            // hur langt axeln racker forbi sista rutan
      var xEnd = PX(N) + ext, yTop = PY(N) - ext;
      parts.push('<line class="coordinate-axis" x1="' + ox + '" y1="' + oy + '" x2="' + xEnd + '" y2="' + oy + '"/>');
      parts.push('<line class="coordinate-axis" x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + yTop + '"/>');
      var a = S * 0.26;
      parts.push('<path class="coordinate-arrow" d="M' + xEnd + ' ' + oy + ' L' + (xEnd - a) + ' ' + (oy - a * 0.6) + ' L' + (xEnd - a) + ' ' + (oy + a * 0.6) + ' Z"/>');
      parts.push('<path class="coordinate-arrow" d="M' + ox + ' ' + yTop + ' L' + (ox - a * 0.6) + ' ' + (yTop + a) + ' L' + (ox + a * 0.6) + ' ' + (yTop + a) + ' Z"/>');

      // axel-bokstaver (placerade dar inga siffror star)
      parts.push('<text class="coordinate-axlabel" x="' + xEnd + '" y="' + (oy - S * 0.32) + '" text-anchor="middle">x</text>');
      parts.push('<text class="coordinate-axlabel" x="' + (ox + S * 0.36) + '" y="' + (yTop + S * 0.18) + '" text-anchor="start">y</text>');

      // siffror: 0 i origo, 1..N langs varje axel
      parts.push('<text class="coordinate-num" x="' + (ox - 0.42 * S) + '" y="' + (oy + 0.5 * S) + '" text-anchor="middle" dominant-baseline="hanging">0</text>');
      for (var k = 1; k <= N; k++) {
        parts.push('<text class="coordinate-num" x="' + PX(k) + '" y="' + (oy + 0.5 * S) + '" text-anchor="middle" dominant-baseline="hanging">' + k + '</text>');
        parts.push('<text class="coordinate-num" x="' + (ox - 0.35 * S) + '" y="' + PY(k) + '" text-anchor="end" dominant-baseline="middle">' + k + '</text>');
      }

      // tappbara gitterpunkter (synlig prick + osynlig stor traffyta)
      var dotR = 0.16 * S, hitR = 0.46 * S;
      for (var ry = 0; ry <= N; ry++) {
        for (var cx = 0; cx <= N; cx++) {
          var X = PX(cx), Y = PY(ry);
          parts.push(
            '<g class="coordinate-pt" data-px="' + cx + '" data-py="' + ry + '" tabindex="0" role="button" aria-label="(' + cx + ', ' + ry + ')">' +
            '<circle class="coordinate-dot" cx="' + X + '" cy="' + Y + '" r="' + dotR + '"/>' +
            '<circle class="coordinate-hit" cx="' + X + '" cy="' + Y + '" r="' + hitR + '"/>' +
            '</g>'
          );
        }
      }

      var svg = '<svg class="coordinate-svg" viewBox="0 0 ' + vbW + ' ' + vbH + '" role="img" aria-label="Koordinatsystem, forsta kvadranten">' + parts.join("") + '</svg>';

      var wrap = U.el("div", { class: "coordinate-wrap" });
      wrap.appendChild(U.el("p", { class: "coordinate-hint", html: 'Sätt en punkt på <b>(' + tx + ', ' + ty + ')</b>' }));
      var svgWrap = U.el("div", { class: "coordinate-svgwrap", html: svg });   // innerHTML -> korrekt SVG-namespace
      wrap.appendChild(svgWrap);
      box.appendChild(wrap);

      var done = false;
      var pts = svgWrap.querySelectorAll(".coordinate-pt");

      function handle(g) {
        if (done) return;
        var cx = parseInt(g.getAttribute("data-px"), 10);
        var cy = parseInt(g.getAttribute("data-py"), 10);
        var dot = g.querySelector(".coordinate-dot");
        if (cx === tx && cy === ty) {
          done = true;
          dot.classList.remove("wrong");
          dot.classList.add("right");
          for (var j = 0; j < pts.length; j++) pts[j].style.pointerEvents = "none";
          api.solved();
        } else {
          api.wrong();
          dot.classList.add("wrong");
          g.classList.remove("coordinate-nudge");
          void g.getBoundingClientRect();              // tvinga reflow -> animation kan koras om
          g.classList.add("coordinate-nudge");
          clearTimeout(g._t);
          g._t = setTimeout(function () {              // markera bara kort, lat barnet forsoka igen
            dot.classList.remove("wrong");
            g.classList.remove("coordinate-nudge");
          }, 480);
        }
      }

      for (var p = 0; p < pts.length; p++) {
        (function (g) {
          g.addEventListener("click", function () { handle(g); });
          g.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); handle(g); }
          });
        })(pts[p]);
      }
    },
  };
})();
