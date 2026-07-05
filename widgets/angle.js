/* Vinklar: klassificera en vinkel som spetsig, rät eller trubbig.
   config: { degrees: heltal 10-170 }.
   Ritar EN vinkel med tva stralar fran en gemensam punkt (inline-SVG); en stral
   vagrat at hoger, den andra roterad `degrees` grader moturs uppat. En liten bage
   markerar vinkeln vid spetsen. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  // Self-injecting CSS: laggs i document.head en gang (drop-in widget).
  if (!document.getElementById("angle-style")) {
    var st = document.createElement("style");
    st.id = "angle-style";
    st.textContent = [
      ".angle-stage{display:flex;justify-content:center;align-items:center;width:100%;margin-bottom:clamp(10px,2.6cqh,20px);}",
      ".angle-card{background:#fff;border-radius:clamp(16px,3.6cqh,30px);padding:clamp(10px,2.6cqh,22px);box-shadow:0 6px 0 rgba(0,0,0,0.18);}",
      ".angle-svg{display:block;width:clamp(180px,46cqh,340px);height:auto;}",
      ".angle-q{text-align:center;max-width:92%;margin:0 auto clamp(12px,2.8cqh,22px);padding:clamp(10px,2.4cqh,18px) clamp(14px,3cqh,24px);background:#fff;border-radius:clamp(14px,3.2cqh,26px);color:var(--ink);font-size:clamp(16px,3.4cqh,28px);font-weight:800;line-height:1.3;}",
      ".angle-choices{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,2cqh,16px);width:100%;}"
    ].join("");
    document.head.appendChild(st);
  }

  // Bygger inline-SVG-markup for en vinkel pa `deg` grader.
  function angleSVG(deg) {
    var vx = 120, vy = 130, L = 95, r = 30;        // spets, strallangd, bagradie
    var rad = deg * Math.PI / 180;
    // Stral 1: vagrat at hoger.
    var x1 = vx + L, y1 = vy;
    // Stral 2: roterad `deg` grader moturs => uppat (negativ y i SVG).
    var x2 = vx + L * Math.cos(rad), y2 = vy - L * Math.sin(rad);
    // Bagens andpunkter pa respektive stral, nara spetsen.
    var ax1 = vx + r, ay1 = vy;
    var ax2 = vx + r * Math.cos(rad), ay2 = vy - r * Math.sin(rad);
    function f(n) { return Math.round(n * 100) / 100; }
    // Mindre bage (deg < 180) som foljer vinkelns inre; sweep-flag 0 gar uppat.
    var arc = "M " + f(ax1) + " " + f(ay1) + " A " + r + " " + r + " 0 0 0 " + f(ax2) + " " + f(ay2);
    return [
      '<svg viewBox="0 0 240 160" class="angle-svg" aria-hidden="true">',
      '<path d="' + arc + '" fill="none" stroke="#ff8a3d" stroke-width="6"/>',
      '<line x1="' + vx + '" y1="' + vy + '" x2="' + f(x1) + '" y2="' + f(y1) + '" stroke="#5b8def" stroke-width="8" stroke-linecap="round"/>',
      '<line x1="' + vx + '" y1="' + vy + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="#5b8def" stroke-width="8" stroke-linecap="round"/>',
      '<circle cx="' + vx + '" cy="' + vy + '" r="7" fill="#2a2440"/>',
      '</svg>'
    ].join("");
  }

  window.MathWidgets["angle"] = {
    render: function (box, it, api) {
      var cfg = (it && it.config) || {};
      var deg = parseInt(cfg.degrees, 10);
      if (isNaN(deg)) deg = 45;          // rimlig default vid saknat/ogiltigt falt
      if (deg < 10) deg = 10;
      if (deg > 170) deg = 170;

      // Ratt klassificering: rat = exakt 90.
      var answer = deg < 90 ? "Spetsig" : (deg === 90 ? "Rät" : "Trubbig");

      // Vinkelritning pa ljus platta (morka/farglagda stral syns mot vitt).
      var stage = U.el("div", { class: "angle-stage" }, [
        U.el("div", { class: "angle-card", html: angleSVG(deg) })
      ]);
      box.appendChild(stage);

      // Fraga pa ljus platta.
      box.appendChild(U.el("div", { class: "angle-q" }, ["Vilken sorts vinkel är det?"]));

      // Tre svarsknappar.
      var labels = ["Spetsig", "Rät", "Trubbig"];
      var choices = U.el("div", { class: "angle-choices" });
      var done = false;
      labels.forEach(function (label) {
        choices.appendChild(U.el("button", {
          class: "choice",
          onclick: function (e) {
            if (done) return;
            var b = e.currentTarget;
            if (label === answer) {
              done = true;
              b.classList.remove("wrong");
              b.classList.add("right");
              api.solved();
            } else {
              b.classList.remove("wrong");
              void b.offsetWidth;        // reflow -> skak-animationen kan koras om
              b.classList.add("wrong");
              api.wrong();
            }
          }
        }, [label]));
      });
      box.appendChild(choices);
    }
  };
})();
