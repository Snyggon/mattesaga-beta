/* Tallinje-hopp: starta på "from", hoppa "jump" steg åt rätt håll, tryck där du landar.
   config: { from, jump, op:"+"|"-", min, max }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["number-line"] = {
    render: function (box, it, api) {
      var cfg = it.config;
      var from = cfg.from, jump = cfg.jump, op = cfg.op === "-" ? "-" : "+";
      var min = cfg.min, max = cfg.max;
      var answer = op === "+" ? from + jump : from - jump;

      var caption = U.el("p", { class: "ask", style: "font-size:1rem;color:var(--muted)",
        text: "Starta på " + from + " och hoppa " + jump + " steg " + (op === "+" ? "framåt ➡" : "bakåt ⬅") });

      var track = U.el("div", { class: "numline-track" });
      for (var v = min; v <= max; v++) {
        (function (val) {
          var cls = "tick" + (val === from ? " start" : "");
          var btn = U.el("button", { "aria-label": "Tal " + val, onclick: function (e) {
            if (val === answer) { e.target.parentNode.classList.add("right"); api.solved(); }
            else { var t = e.target.parentNode; t.classList.remove("wrong"); void t.offsetWidth; t.classList.add("wrong"); api.wrong(); }
          } }, [String(val)]);
          var tick = U.el("div", { class: cls }, [btn, U.el("div", { class: "bar" }), U.el("div", { class: "lbl", text: "" })]);
          track.appendChild(tick);
        })(v);
      }

      box.appendChild(caption);
      box.appendChild(U.el("div", { class: "numline" }, [track]));
    },
  };
})();
