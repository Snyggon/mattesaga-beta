/* Programmering (stegvisa instruktioner): styr raven till malet med ett pilprogram.
   config: { cols (4-6), rows (4-6), start:[r,c], goal:[r,c], walls:[[r,c],...] }.
   Bygg en pil-ko med artarna, tryck "Kor!" sa stegar raven ett steg i taget.
   Utanfor rutnatet eller in i en vagg -> wrong + aterstall. Pa malet -> solved. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var CSS = [
    ".sequence-help{color:#fff;font-weight:800;font-size:clamp(14px,3.2cqh,24px);text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.25);margin:0}",
    ".sequence-main{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:3cqw;width:100%}",
    ".sequence-grid{--cell:clamp(34px,8.4cqh,58px);position:relative;display:grid;grid-template-columns:repeat(var(--cols),var(--cell));grid-template-rows:repeat(var(--rows),var(--cell));background:#e9dfc8;border:.7cqh solid #e9dfc8;border-radius:1.6cqh;box-shadow:var(--shadow);overflow:hidden;flex:0 0 auto}",
    ".sequence-cell{width:var(--cell);height:var(--cell);box-sizing:border-box;border:1px solid rgba(42,36,64,.14);display:grid;place-items:center;font-size:clamp(18px,5cqh,38px);line-height:1;user-select:none}",
    ".sequence-wall{background:#2a2440;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.06) 0 6px,transparent 6px 12px);border-color:#1a1530}",
    ".sequence-goal{background:rgba(63,178,127,.22)}",
    ".sequence-fox{position:absolute;z-index:2;pointer-events:none;width:var(--cell);height:var(--cell);left:calc(var(--fc,0)*var(--cell));top:calc(var(--fr,0)*var(--cell));display:grid;place-items:center;font-size:clamp(20px,5.6cqh,44px);line-height:1;transition:left .22s ease,top .22s ease}",
    ".sequence-side{display:flex;flex-direction:column;align-items:center;gap:1.4cqh}",
    ".sequence-queue-wrap{background:var(--panel);border-radius:1.4cqh;box-shadow:var(--shadow);padding:.8cqh 1.4cqw;width:min(46cqw,360px);box-sizing:border-box}",
    ".sequence-queue-label{font-size:clamp(10px,2.2cqh,16px);font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:.5cqh;text-align:center}",
    ".sequence-queue{display:flex;flex-wrap:wrap;gap:.6cqh;justify-content:center;align-items:center;min-height:clamp(26px,5.4cqh,40px)}",
    ".sequence-empty{color:var(--muted);font-size:clamp(11px,2.4cqh,17px);font-weight:600}",
    ".sequence-chip{min-width:clamp(20px,4.4cqh,32px);height:clamp(20px,4.4cqh,32px);display:grid;place-items:center;background:var(--brand2);color:#5a2a00;font-weight:900;font-size:clamp(13px,3cqh,22px);border-radius:.8cqh;box-shadow:0 .3cqh 0 var(--brand);padding:0 .3em;transition:transform .12s}",
    ".sequence-chip.sequence-active{background:var(--good);color:#fff;box-shadow:0 .3cqh 0 var(--good-dark);transform:translateY(-.3cqh) scale(1.1)}",
    ".sequence-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:.7cqh}",
    ".sequence-pad-cell{width:clamp(40px,8.4cqh,58px);height:clamp(40px,8.4cqh,58px)}",
    ".sequence-pad-mid{display:grid;place-items:center;font-size:clamp(16px,3.6cqh,26px);opacity:.45}",
    ".sequence-arrow{width:clamp(40px,8.4cqh,58px);height:clamp(40px,8.4cqh,58px);font-size:clamp(18px,4.4cqh,32px);font-weight:900;color:var(--ink);background:#fff;border:2px solid #e6dcc8;border-radius:1.2cqh;box-shadow:0 .5cqh 0 #e6dcc8;transition:transform .08s,box-shadow .08s,filter .12s}",
    ".sequence-arrow:active:not(:disabled){transform:translateY(.4cqh);box-shadow:0 .1cqh 0 #e6dcc8}",
    ".sequence-arrow:disabled{filter:grayscale(.4) opacity(.55);cursor:default}",
    ".sequence-secondary{background:#fff;color:var(--ink);box-shadow:0 .5cqh 0 #e6dcc8}",
    ".sequence-secondary:active:not(:disabled){transform:translateY(.4cqh);box-shadow:0 .1cqh 0 #e6dcc8}",
    ".sequence-bump{animation:sequence-shake .4s}",
    ".sequence-win{animation:sequence-pop .55s ease}",
    "@keyframes sequence-shake{0%,100%{transform:translateX(0) rotate(0)}20%{transform:translateX(-5px) rotate(-7deg)}60%{transform:translateX(5px) rotate(7deg)}}",
    "@keyframes sequence-pop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}"
  ].join("\n");

  function ensureStyle() {
    if (document.getElementById("sequence-style")) return;
    var s = document.createElement("style");
    s.id = "sequence-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function clampInt(v, lo, hi, def) {
    v = parseInt(v, 10);
    if (isNaN(v)) return def;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function cellOf(arr, rows, cols, defR, defC) {
    var r = defR, c = defC;
    if (arr && arr.length >= 2) {
      var pr = parseInt(arr[0], 10), pc = parseInt(arr[1], 10);
      if (!isNaN(pr) && pr >= 0 && pr < rows) r = pr;
      if (!isNaN(pc) && pc >= 0 && pc < cols) c = pc;
    }
    return { r: r, c: c };
  }

  var MOVES = {
    up:    { dr: -1, dc: 0, sym: "\u2191", label: "Upp" },
    down:  { dr: 1, dc: 0, sym: "\u2193", label: "Ner" },
    left:  { dr: 0, dc: -1, sym: "\u2190", label: "V\u00e4nster" },
    right: { dr: 0, dc: 1, sym: "\u2192", label: "H\u00f6ger" }
  };

  window.MathWidgets["sequence"] = {
    render: function (box, it, api) {
      ensureStyle();
      var cfg = (it && it.config) || {};
      var cols = clampInt(cfg.cols, 4, 6, 5);
      var rows = clampInt(cfg.rows, 4, 6, 5);
      var start = cellOf(cfg.start, rows, cols, 0, 0);
      var goal = cellOf(cfg.goal, rows, cols, rows - 1, cols - 1);

      var wallSet = {};
      (cfg.walls || []).forEach(function (w) {
        if (!w || w.length < 2) return;
        var r = parseInt(w[0], 10), c = parseInt(w[1], 10);
        if (isNaN(r) || isNaN(c) || r < 0 || r >= rows || c < 0 || c >= cols) return;
        if (r === start.r && c === start.c) return;   // aldrig en vagg pa start
        if (r === goal.r && c === goal.c) return;      // aldrig en vagg pa mal
        wallSet[r + "," + c] = true;
      });
      function isWall(r, c) { return wallSet[r + "," + c] === true; }

      var grid = U.el("div", { class: "sequence-grid" });
      grid.style.setProperty("--cols", cols);
      grid.style.setProperty("--rows", rows);
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cls = "sequence-cell";
          var kids = [];
          if (isWall(r, c)) cls += " sequence-wall";
          if (r === goal.r && c === goal.c) { cls += " sequence-goal"; kids = ["\ud83c\udfaf"]; }
          grid.appendChild(U.el("div", { class: cls }, kids));
        }
      }
      var fox = U.el("div", { class: "sequence-fox" }, ["\ud83e\udd8a"]);
      grid.appendChild(fox);

      var pos = { r: start.r, c: start.c };
      function placeFox() {
        fox.style.setProperty("--fr", pos.r);
        fox.style.setProperty("--fc", pos.c);
      }
      placeFox();

      var program = [];
      var running = false, solved = false, timer = null;

      var queue = U.el("div", { class: "sequence-queue" });
      function renderQueue(activeIdx) {
        U.clear(queue);
        if (program.length === 0) {
          queue.appendChild(U.el("span", { class: "sequence-empty", text: "Tryck p\u00e5 pilarna f\u00f6r att bygga ett program" }));
          return;
        }
        program.forEach(function (mv, i) {
          var ccls = "sequence-chip" + (activeIdx === i ? " sequence-active" : "");
          queue.appendChild(U.el("span", { class: ccls, text: mv.sym }));
        });
      }

      function bump(node) {
        node.classList.remove("sequence-bump");
        void node.offsetWidth;
        node.classList.add("sequence-bump");
      }

      function setControls(on) {
        runBtn.disabled = !on;
        clearBtn.disabled = !on;
        var arrows = pad.querySelectorAll(".sequence-arrow");
        for (var i = 0; i < arrows.length; i++) arrows[i].disabled = !on;
      }

      function addMove(key) {
        if (running || solved) return;
        if (program.length >= 50) { bump(queue); return; }
        var m = MOVES[key];
        program.push({ dr: m.dr, dc: m.dc, sym: m.sym });
        renderQueue(-1);
      }

      function clearProgram() {
        if (running || solved) return;
        program = [];
        renderQueue(-1);
      }

      function fail() {
        api.wrong();
        timer = setTimeout(function () {
          fox.classList.remove("sequence-bump");
          pos.r = start.r; pos.c = start.c;
          placeFox();
          renderQueue(-1);
          running = false;
          setControls(true);
        }, 480);
      }

      function finish() {
        renderQueue(-1);
        if (pos.r === goal.r && pos.c === goal.c) {
          solved = true;
          fox.classList.add("sequence-win");
          setControls(false);
          api.solved();
        } else {
          fail();
        }
      }

      function run() {
        if (running || solved) return;
        if (program.length === 0) { bump(queue); return; }
        running = true;
        setControls(false);
        var i = 0;
        function stepOnce() {
          if (i >= program.length) { finish(); return; }
          renderQueue(i);
          var mv = program[i];
          var nr = pos.r + mv.dr, nc = pos.c + mv.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || isWall(nr, nc)) {
            bump(fox);
            fail();
            return;
          }
          pos.r = nr; pos.c = nc;
          placeFox();
          i++;
          timer = setTimeout(stepOnce, 250);
        }
        timer = setTimeout(stepOnce, 250);
      }

      function arrowBtn(key) {
        var m = MOVES[key];
        return U.el("button", {
          class: "sequence-arrow sequence-arrow-" + key,
          "aria-label": m.label,
          onclick: function () { addMove(key); }
        }, [m.sym]);
      }
      var pad = U.el("div", { class: "sequence-pad" }, [
        U.el("span", { class: "sequence-pad-cell" }), arrowBtn("up"), U.el("span", { class: "sequence-pad-cell" }),
        arrowBtn("left"), U.el("span", { class: "sequence-pad-cell sequence-pad-mid" }, ["\ud83e\udd8a"]), arrowBtn("right"),
        U.el("span", { class: "sequence-pad-cell" }), arrowBtn("down"), U.el("span", { class: "sequence-pad-cell" })
      ]);

      var runBtn = U.el("button", { class: "btn", onclick: run }, ["K\u00f6r!"]);
      var clearBtn = U.el("button", { class: "btn sequence-secondary", onclick: clearProgram }, ["Rensa"]);
      var actions = U.el("div", { class: "row-actions" }, [runBtn, clearBtn]);

      var side = U.el("div", { class: "sequence-side" }, [
        U.el("div", { class: "sequence-queue-wrap" }, [
          U.el("div", { class: "sequence-queue-label", text: "Ditt program" }),
          queue
        ]),
        pad,
        actions
      ]);

      box.appendChild(U.el("p", { class: "sequence-help", text: "Programmera r\u00e4ven \ud83e\udd8a till m\u00e5let \ud83c\udfaf" }));
      box.appendChild(U.el("div", { class: "sequence-main" }, [grid, side]));
      renderQueue(-1);
    }
  };
})();
