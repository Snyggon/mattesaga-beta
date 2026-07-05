/* Medelvärde (statistik): visa 2-4 tal som staplar, mata in medelvärdet med sifferknappsats.
   config: { values: [heltal, ...] }  // summan jämnt delbar med antalet -> heltalsmedel
   Svar = summa(values) / antal. Höjden på varje stapel skalas mot det största talet. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".mean-wrap{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;width:100%;}",
    ".mean-q{margin:0;font-weight:800;font-size:clamp(15px,3.3cqh,26px);color:var(--ink);",
    "background:var(--panel);padding:1.2cqh 2.6cqw;border-radius:2cqw;box-shadow:0 .6cqh 0 rgba(0,0,0,.18);text-align:center;}",
    ".mean-plot{display:flex;align-items:flex-end;justify-content:center;gap:clamp(10px,3.4cqw,30px);",
    "height:clamp(90px,30cqh,220px);border-bottom:3px solid rgba(255,255,255,.3);padding:0 1cqw;}",
    ".mean-bar{position:relative;flex:0 0 auto;width:clamp(40px,9cqh,70px);min-height:clamp(20px,4cqh,28px);",
    "border-radius:1.4cqh 1.4cqh 0 0;background:linear-gradient(180deg,#8fb3f7,var(--accent));",
    "box-shadow:0 .6cqh 0 rgba(0,0,0,.18),inset 0 .3cqh 0 rgba(255,255,255,.25);}",
    ".mean-val{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:.5cqh;",
    "color:#fff;font-weight:900;font-size:clamp(14px,3cqh,24px);text-shadow:0 2px 4px rgba(0,0,0,.45);}",
    ".mean-sum{display:flex;align-items:center;gap:2cqw;}",
    ".mean-label{color:#fff;font-weight:900;font-size:clamp(15px,3.4cqh,26px);text-shadow:0 2px 4px rgba(0,0,0,.45);}"
  ].join("");

  function injectStyle() {
    if (document.getElementById("mean-style")) return;
    var s = document.createElement("style");
    s.id = "mean-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  window.MathWidgets["mean"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};
      // Defensiv normalisering: bara ändliga heltal, annars en rimlig default.
      var values = (Array.isArray(cfg.values) ? cfg.values : [])
        .map(Number)
        .filter(function (v) { return isFinite(v); })
        .map(function (v) { return Math.round(v); });
      if (!values.length) values = [3, 5, 4];

      var sum = values.reduce(function (s, v) { return s + v; }, 0);
      var answer = sum / values.length;

      var wrap = U.el("div", { class: "mean-wrap" });
      wrap.appendChild(U.el("p", { class: "mean-q", text: "Vad är medelvärdet?" }));

      // Staplar – höjd proportionell mot värdet, skalad mot det största.
      var maxV = Math.max.apply(null, values.concat([1]));
      var plot = U.el("div", { class: "mean-plot" });
      values.forEach(function (v) {
        var bar = U.el("div", { class: "mean-bar" }, [U.el("span", { class: "mean-val", text: String(v) })]);
        var pct = maxV > 0 ? Math.max((Math.max(v, 0) / maxV) * 100, 8) : 8;
        bar.style.height = pct + "%";
        plot.appendChild(bar);
      });
      wrap.appendChild(plot);

      // Inmatning med sifferknappsats (återanvänder player.css-klasser).
      var disp = U.el("div", { class: "answer-display", text: "?" });
      var current = "", done = false;
      function setDisp() { disp.textContent = current === "" ? "?" : current; }
      function press(v) {
        if (done) return;
        if (v === "back") current = current.slice(0, -1);
        else if (current.length < 4) current += v;
        setDisp();
      }
      function check() {
        if (done || current === "") return;
        if (Number(current) === answer) { done = true; disp.classList.remove("wrong"); disp.classList.add("right"); api.solved(); }
        else {
          disp.classList.remove("wrong"); void disp.offsetWidth; disp.classList.add("wrong");
          api.wrong(); current = ""; setDisp();
        }
      }

      wrap.appendChild(U.el("div", { class: "mean-sum" }, [
        U.el("span", { class: "mean-label", text: "Medelvärde =" }),
        disp
      ]));

      var pad = U.el("div", { class: "keypad" });
      ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach(function (d) {
        pad.appendChild(U.el("button", { class: "key", onclick: function () { press(d); } }, [d]));
      });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));
      wrap.appendChild(pad);

      box.appendChild(wrap);
    }
  };
})();
