/* Räkna pengar i kronor: bygg ett belopp med mynt och sedlar.
   config: { amount: heltal kr (<=100) }. Valörer: 1, 2, 5, 10, 20, 50 kr.
   Self-injecting CSS -> drop-in, ingen separat .css-fil behövs. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var DENOMS = [1, 2, 5, 10, 20, 50];

  var CSS = [
    /* måltext pa ljus platta */
    ".money-goal{background:var(--panel,#fffaf2);color:var(--ink,#2a2440);font-weight:800;",
    "font-size:clamp(16px,3.6cqh,28px);padding:1.1cqh 3cqw;border-radius:2cqw;",
    "box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,.3));text-align:center;}",
    /* lopande summa i ljus text */
    ".money-sum{color:#fff;font-weight:800;font-size:clamp(15px,3.2cqh,24px);min-height:1.3em;}",
    ".money-sum.money-shakeit{animation:money-shake .35s;color:var(--brand2,#ffd24d);}",
    /* betalningsbricka */
    ".money-tray{display:flex;flex-wrap:wrap;gap:1cqh;justify-content:center;align-items:center;",
    "width:min(82cqw,760px);min-height:clamp(58px,13cqh,120px);padding:1.2cqh 1.6cqw;border-radius:2cqw;",
    "background:rgba(255,255,255,.10);border:2px dashed rgba(255,255,255,.45);transition:border-color .15s,background .15s;}",
    ".money-tray.ok{border-color:var(--good,#3fb27f);border-style:solid;background:rgba(63,178,127,.18);}",
    ".money-tray.bad{animation:money-shake .35s;border-color:var(--bad,#e0683f);}",
    ".money-empty{color:rgba(255,255,255,.82);font-size:clamp(13px,2.8cqh,20px);}",
    /* valorrad */
    ".money-rack{width:100%;display:flex;justify-content:center;}",
    ".money-coins{display:flex;flex-wrap:wrap;gap:1.4cqh;justify-content:center;align-items:center;}",
    /* gemensam mynt/sedel-yta */
    ".money-add,.money-piece{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;",
    "border:none;font-family:inherit;color:var(--ink,#2a2440);-webkit-tap-highlight-color:transparent;",
    "transition:transform .08s,filter .1s;}",
    ".money-add:active,.money-piece:active{transform:translateY(.4cqh) scale(.97);}",
    ".money-add:hover{filter:brightness(1.06);}",
    ".money-face{display:inline-flex;align-items:baseline;gap:.1em;line-height:1;}",
    ".money-val{font-weight:900;font-size:clamp(16px,3.6cqh,30px);}",
    ".money-unit{font-weight:800;font-size:clamp(10px,2cqh,16px);}",
    /* runda mynt 1,2,5,10 */
    ".money-coin{width:clamp(48px,9cqh,88px);height:clamp(48px,9cqh,88px);border-radius:50%;",
    "box-shadow:0 .6cqh 0 rgba(0,0,0,.28),inset 0 0 0 .5cqh rgba(255,255,255,.4);}",
    ".money-coin.m1,.money-coin.m2{background:radial-gradient(circle at 36% 30%,#f6dc97,#c89a3a);}",
    ".money-coin.m5,.money-coin.m10{background:radial-gradient(circle at 36% 30%,#ffeab0,#d6a528);}",
    /* sedlar 20,50 */
    ".money-note{width:clamp(74px,14cqh,132px);height:clamp(46px,8.4cqh,82px);border-radius:1.2cqh;",
    "border:2px solid rgba(255,255,255,.6);box-shadow:0 .6cqh 0 rgba(0,0,0,.28);}",
    ".money-note.m20{background:linear-gradient(135deg,#a6dabb,#4fae7e);color:#103326;}",
    ".money-note.m50{background:linear-gradient(135deg,#f3b08a,#de7a4a);color:#3a1c0c;}",
    /* brickans pengar: mindre + ta-bort-markor */
    ".money-tray .money-piece{position:relative;}",
    ".money-tray .money-coin{width:clamp(42px,7.6cqh,74px);height:clamp(42px,7.6cqh,74px);}",
    ".money-tray .money-note{width:clamp(62px,12cqh,112px);height:clamp(40px,7.2cqh,68px);}",
    ".money-tray .money-piece::after{content:\"\\2715\";position:absolute;top:-.7cqh;right:-.7cqh;",
    "width:2.8cqh;height:2.8cqh;min-width:17px;min-height:17px;border-radius:50%;",
    "background:var(--bad,#e0683f);color:#fff;display:grid;place-items:center;",
    "font-size:clamp(10px,1.8cqh,14px);font-weight:900;box-shadow:0 .2cqh 0 rgba(0,0,0,.3);}",
    /* sekundar borja-om-knapp */
    ".money-reset{background:#fff;color:var(--ink,#2a2440);font-weight:800;border:2px solid #e6dcc8;",
    "border-radius:999px;font-size:clamp(13px,3cqh,22px);padding:.55em 1.2em;box-shadow:0 .5cqh 0 #e6dcc8;",
    "cursor:pointer;font-family:inherit;transition:transform .08s,box-shadow .08s;}",
    ".money-reset:active{transform:translateY(.3cqh);box-shadow:0 .1cqh 0 #e6dcc8;}",
    "@keyframes money-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}",
  ].join("");

  function injectStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("money-style")) return;
    var s = document.createElement("style");
    s.id = "money-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  injectStyle();

  window.MathWidgets["money"] = {
    render: function (box, it, api) {
      injectStyle();
      var cfg = (it && it.config) || {};
      var amount = (typeof cfg.amount === "number" && cfg.amount > 0) ? Math.round(cfg.amount) : 10;

      var paid = []; // valda valörer i den ordning de lagts till

      var goal = U.el("div", { class: "money-goal", text: "Betala " + amount + " kr" });
      var tray = U.el("div", { class: "money-tray" });
      var sumLine = U.el("div", { class: "money-sum" });
      var coins = U.el("div", { class: "money-coins" });

      function total() {
        var s = 0;
        for (var i = 0; i < paid.length; i++) s += paid[i];
        return s;
      }

      function kindClass(v) { return v >= 20 ? "money-note" : "money-coin"; }

      function face(v) {
        return U.el("span", { class: "money-face" }, [
          U.el("span", { class: "money-val", text: String(v) }),
          U.el("span", { class: "money-unit", text: "kr" }),
        ]);
      }

      function renderTray() {
        U.clear(tray);
        if (!paid.length) {
          tray.appendChild(U.el("span", { class: "money-empty", text: "Tryck på mynten nedan för att betala" }));
          return;
        }
        paid.forEach(function (v, idx) {
          tray.appendChild(U.el("button", {
            class: "money-piece " + kindClass(v) + " m" + v,
            type: "button",
            "aria-label": "Ta bort " + v + " kr",
            title: "Ta bort",
            onclick: function () { paid.splice(idx, 1); refresh(); },
          }, [face(v)]));
        });
      }

      function refresh() {
        tray.classList.remove("ok");
        renderTray();
        sumLine.textContent = "Summa: " + total() + " kr";
      }

      DENOMS.forEach(function (v) {
        coins.appendChild(U.el("button", {
          class: "money-add " + kindClass(v) + " m" + v,
          type: "button",
          "aria-label": "Lägg till " + v + " kr",
          onclick: function () {
            tray.classList.remove("bad");
            paid.push(v);
            refresh();
          },
        }, [face(v)]));
      });

      function check() {
        if (total() === amount) {
          tray.classList.add("ok");
          api.solved();
        } else {
          sumLine.classList.remove("money-shakeit"); void sumLine.offsetWidth; sumLine.classList.add("money-shakeit");
          tray.classList.remove("bad"); void tray.offsetWidth; tray.classList.add("bad");
          api.wrong();
        }
      }

      function reset() {
        paid = [];
        tray.classList.remove("ok", "bad");
        refresh();
      }

      box.appendChild(goal);
      box.appendChild(tray);
      box.appendChild(sumLine);
      box.appendChild(U.el("div", { class: "money-rack" }, [coins]));
      box.appendChild(U.el("div", { class: "row-actions" }, [
        U.el("button", { class: "money-reset", type: "button", onclick: reset }, ["Börja om"]),
        U.el("button", { class: "btn", type: "button", onclick: check }, ["Klar!"]),
      ]));

      refresh();
    },
  };
})();
