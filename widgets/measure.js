/* Mata langd: las av hur langt foremalet ar, tryck pa siffran vid dess slut.
   config: { length, max (<=15), emoji }. CSS self-injectas (guardad style#measure-style). */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".measure-cap{margin:0;color:#fff;font-weight:800;text-align:center;opacity:.95;",
    "  font-size:clamp(14px,3.2cqh,24px);}",
    ".measure-scroll{width:100%;max-width:94cqw;overflow-x:auto;overflow-y:hidden;",
    "  padding:1.2cqh 1cqw 1.6cqh;}",
    ".measure-track{--mu:clamp(38px,6.2cqh,56px);width:max-content;margin:0 auto;}",
    ".measure-lane{position:relative;width:100%;height:clamp(46px,10cqh,86px);}",
    ".measure-object{position:absolute;top:0;box-sizing:border-box;",
    "  height:clamp(22px,4.8cqh,42px);display:flex;align-items:center;overflow:visible;",
    "  background:linear-gradient(180deg,var(--brand2),var(--brand));",
    "  border:2px solid #d9701f;border-radius:.9cqh;box-shadow:var(--shadow);",
    "  transition:filter .2s,transform .2s;}",
    ".measure-object.done{filter:saturate(1.1) brightness(1.05);}",
    ".measure-emoji{font-size:clamp(16px,3.6cqh,30px);line-height:1;margin-left:.18em;",
    "  filter:drop-shadow(0 1px 1px rgba(0,0,0,.3));user-select:none;}",
    ".measure-guide{position:absolute;top:0;bottom:0;width:0;",
    "  border-left:2px dashed rgba(255,255,255,.55);transform:translateX(-1px);",
    "  pointer-events:none;}",
    ".measure-tip{position:absolute;bottom:0;transform:translateX(-50%);",
    "  color:var(--brand2);font-weight:900;line-height:1;pointer-events:none;",
    "  font-size:clamp(12px,2.8cqh,22px);text-shadow:0 1px 2px rgba(0,0,0,.4);}",
    ".measure-ruler{display:flex;width:100%;}",
    ".measure-cell{flex:0 0 var(--mu);width:var(--mu);display:flex;flex-direction:column;",
    "  align-items:center;gap:.6cqh;}",
    ".measure-stick{width:2px;height:clamp(10px,2.4cqh,20px);background:rgba(255,255,255,.8);}",
    ".measure-num{width:calc(var(--mu) - 6px);min-width:34px;min-height:40px;",
    "  font-size:clamp(14px,3cqh,24px);font-weight:800;color:var(--ink);background:#fff;",
    "  border:2px solid #e6dcc8;border-radius:1cqh;box-shadow:0 .5cqh 0 #e6dcc8;",
    "  transition:transform .08s,box-shadow .08s,background .15s,border-color .15s;}",
    ".measure-num:active{transform:translateY(.3cqh);box-shadow:0 .1cqh 0 #e6dcc8;}",
    ".measure-num.wrong{animation:shake .35s;border-color:var(--bad);background:#ffe3da;}",
    ".measure-num.right{border-color:var(--good);background:var(--good);color:#fff;",
    "  box-shadow:0 .5cqh 0 var(--good-dark);}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("measure-style")) return;
    var s = document.createElement("style");
    s.id = "measure-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  window.MathWidgets["measure"] = {
    render: function (box, it, api) {
      injectStyle();

      var cfg = (it && it.config) || {};

      var length = parseInt(cfg.length, 10);
      if (!isFinite(length) || length < 0) length = 3;
      var max = parseInt(cfg.max, 10);
      if (!isFinite(max)) max = length + 2;
      max = Math.max(1, Math.min(15, max));
      if (length > max) length = max;
      var emoji = (cfg.emoji != null && cfg.emoji !== "") ? cfg.emoji : "\uD83D\uDCCF"; // default ruler emoji

      var solved = false;

      var caption = U.el("p", { class: "measure-cap",
        text: "Hur l\u00e5ngt \u00e4r f\u00f6rem\u00e5let? Tryck p\u00e5 siffran d\u00e4r det slutar." });

      // Foremalet: en stapel fran 0 till length, ovanfor linjalen.
      var obj = U.el("div", {
        class: "measure-object",
        style: "left:calc(var(--mu) * .5);width:calc(var(--mu) * " + length + ");"
      }, [U.el("span", { class: "measure-emoji", text: emoji })]);

      var endAt = "calc(var(--mu) * " + (length + 0.5) + ")";
      var guide = U.el("div", { class: "measure-guide", style: "left:" + endAt + ";" });
      var tip = U.el("div", { class: "measure-tip", style: "left:" + endAt + ";", text: "\u25BE" });

      var lane = U.el("div", { class: "measure-lane" }, [obj, guide, tip]);

      // Linjalen: enhetsstreck och en tappbar sifferknapp vid varje heltal 0..max.
      var ruler = U.el("div", { class: "measure-ruler" });
      for (var i = 0; i <= max; i++) {
        (function (n) {
          var btn = U.el("button", {
            class: "measure-num", "aria-label": "Tal " + n,
            onclick: function (e) {
              if (solved) return;
              var b = e.currentTarget;
              if (n === length) {
                solved = true;
                b.classList.add("right");
                obj.classList.add("done");
                api.solved();
              } else {
                b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
                api.wrong();
              }
            }
          }, [String(n)]);
          ruler.appendChild(U.el("div", { class: "measure-cell" },
            [U.el("div", { class: "measure-stick" }), btn]));
        })(i);
      }

      var track = U.el("div", { class: "measure-track" }, [lane, ruler]);
      box.appendChild(caption);
      box.appendChild(U.el("div", { class: "measure-scroll" }, [track]));
    }
  };
})();
