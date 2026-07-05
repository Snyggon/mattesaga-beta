/* Stapeldiagram: tryck pa den hogsta stapeln (mode "most") eller den lagsta (mode "least").
   config: { data: [{ label, value, emoji }], mode: "most" | "least" }.
   Hojden ar proportionell mot value och skalas sa hogsta stapeln fyller ytan. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".bar-chart{display:flex;flex-direction:column;align-items:center;gap:1.2cqh;width:100%;}",
    ".bar-chart-plot{display:flex;align-items:flex-end;justify-content:center;gap:clamp(10px,3.2cqw,30px);",
    "height:clamp(120px,40cqh,300px);padding:0 1cqw;border-bottom:3px solid rgba(255,255,255,.3);overflow:visible;}",
    ".bar-chart-bar{position:relative;flex:0 0 auto;width:clamp(40px,10cqh,76px);min-height:clamp(18px,3.6cqh,26px);",
    "border:none;padding:0;border-radius:1.4cqh 1.4cqh 0 0;background:linear-gradient(180deg,#8fb3f7,var(--accent));",
    "box-shadow:0 .6cqh 0 rgba(0,0,0,.18),inset 0 .3cqh 0 rgba(255,255,255,.25);cursor:pointer;",
    "transition:transform .08s,filter .15s;}",
    ".bar-chart-bar:hover{filter:brightness(1.06);}",
    ".bar-chart-bar:active{transform:translateY(.4cqh) scale(.99);}",
    ".bar-chart-bar.right{background:linear-gradient(180deg,#7fe0b4,var(--good));",
    "box-shadow:0 0 0 .5cqh rgba(63,178,127,.35),0 .6cqh 0 var(--good-dark);}",
    ".bar-chart-bar.wrong{animation:shake .35s;outline:.5cqh solid var(--bad);outline-offset:0;}",
    ".bar-chart-val{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:.5cqh;",
    "color:#fff;font-weight:900;font-size:clamp(13px,3cqh,24px);text-shadow:0 2px 4px rgba(0,0,0,.45);pointer-events:none;}",
    ".bar-chart-caps{display:flex;justify-content:center;gap:clamp(10px,3.2cqw,30px);padding:0 1cqw;}",
    ".bar-chart-cap{width:clamp(40px,10cqh,76px);display:flex;flex-direction:column;align-items:center;gap:.3cqh;",
    "color:#fff;text-align:center;}",
    ".bar-chart-emoji{font-size:clamp(18px,4.4cqh,36px);line-height:1;}",
    ".bar-chart-label{font-size:clamp(11px,2.4cqh,18px);font-weight:700;opacity:.92;word-break:break-word;line-height:1.15;}",
    ".bar-chart-empty{color:#fff;opacity:.8;font-weight:700;}"
  ].join("");

  function injectStyle() {
    if (document.getElementById("bar-chart-style")) return;
    var s = document.createElement("style");
    s.id = "bar-chart-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  window.MathWidgets["bar-chart"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};
      var data = Array.isArray(cfg.data) ? cfg.data : [];
      var mode = cfg.mode === "least" ? "least" : "most";

      // Normalisera raderna defensivt sa inget kraschar pa saknade falt.
      var rows = data.map(function (d) {
        d = d || {};
        var v = Number(d.value);
        if (!isFinite(v)) v = 0;
        return {
          label: d.label != null ? String(d.label) : "",
          value: v,
          emoji: d.emoji != null ? String(d.emoji) : ""
        };
      });

      var chart = U.el("div", { class: "bar-chart" });

      if (!rows.length) {
        chart.appendChild(U.el("div", { class: "bar-chart-empty", text: "Inga data" }));
        box.appendChild(chart);
        return;
      }

      var values = rows.map(function (r) { return r.value; });
      var maxV = Math.max.apply(null, values);
      var minV = Math.min.apply(null, values);
      // Accepterar alla staplar med extremvardet -> hanterar oavgjorda (flera lika hoga).
      var targetV = mode === "least" ? minV : maxV;
      var denom = maxV > 0 ? maxV : 1; // skala mot hogsta stapeln
      var done = false;

      var plot = U.el("div", { class: "bar-chart-plot" });
      var caps = U.el("div", { class: "bar-chart-caps" });

      rows.forEach(function (r) {
        var pct = Math.round((r.value / denom) * 88); // hogsta ~88% (plats for siffran ovanfor)
        if (r.value > 0 && pct < 4) pct = 4;           // hall sma staplar synliga

        var val = U.el("span", { class: "bar-chart-val", text: String(r.value) });
        var bar = U.el("button", {
          class: "bar-chart-bar",
          type: "button",
          "aria-label": (r.label || "stapel") + ", " + r.value,
          onclick: function (e) {
            if (done) return;
            var b = e.currentTarget;
            if (r.value === targetV) {
              done = true;
              b.classList.add("right");
              api.solved();
            } else {
              b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
              api.wrong();
            }
          }
        }, [val]);
        bar.style.height = pct + "%";
        plot.appendChild(bar);

        caps.appendChild(U.el("div", { class: "bar-chart-cap" }, [
          r.emoji ? U.el("span", { class: "bar-chart-emoji", text: r.emoji }) : null,
          U.el("span", { class: "bar-chart-label", text: r.label })
        ]));
      });

      chart.appendChild(plot);
      chart.appendChild(caps);
      box.appendChild(chart);
    }
  };
})();
