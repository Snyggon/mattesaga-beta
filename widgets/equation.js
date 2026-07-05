/* Obekant tal / enkel ekvation med sifferknappsats.
   config: { a:heltal, b:heltal, op:"+"|"-" }
   Visar "x op a = b". Svar x: op "+" -> b - a ; op "-" -> b + a (antas >= 0).
   Barnet matar in x via knappsats; ✓ jämför. Avslöjar aldrig x i text. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  if (!document.getElementById("equation-style")) {
    var st = document.createElement("style");
    st.id = "equation-style";
    st.textContent = [
      ".equation-eq{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;",
      "gap:clamp(8px,2.4cqw,22px);width:100%;margin-bottom:.4cqh;}",
      /* a, op, = och b ligger bart pa mork bakgrund -> ljus text */
      ".equation-term{color:#fff;font-weight:900;line-height:1;",
      "font-size:clamp(22px,6cqh,52px);text-shadow:0 2px 4px rgba(0,0,0,.45);}",
      /* x-rutan ar en vit platta (answer-display) -> mork text via player.css */
      ".equation-x{font-size:clamp(22px,6cqh,48px);min-width:clamp(48px,12cqh,90px);",
      "min-height:clamp(40px,9cqh,70px);display:inline-flex;align-items:center;justify-content:center;}",
      ".equation-x.placeholder{color:var(--muted);font-style:italic;}",
      ".equation-x.right{border-color:var(--good);color:var(--good);",
      "box-shadow:0 0 0 .5cqh rgba(63,178,127,.35);}",
      ".equation-x.wrong{animation:shake .35s;border-color:var(--bad);color:var(--bad);}"
    ].join("");
    document.head.appendChild(st);
  }

  window.MathWidgets["equation"] = {
    render: function (box, it, api) {
      var c = (it && it.config) || {};
      var op = c.op === "-" ? "-" : "+";
      var a = Number.isInteger(c.a) ? c.a : 3;
      var b = Number.isInteger(c.b) ? c.b : 8;
      var answer = op === "+" ? b - a : b + a;

      function fmt(n) { return String(n).replace(".", ","); } // svensk decimalkomma

      var xbox = U.el("div", { class: "answer-display equation-x placeholder", text: "x" });
      var eq = U.el("div", { class: "equation-eq" }, [
        xbox,
        U.el("span", { class: "equation-term", text: op }),
        U.el("span", { class: "equation-term", text: fmt(a) }),
        U.el("span", { class: "equation-term", text: "=" }),
        U.el("span", { class: "equation-term", text: fmt(b) })
      ]);

      var current = "";
      var done = false;
      function setDisp() {
        if (current === "") { xbox.textContent = "x"; xbox.classList.add("placeholder"); }
        else { xbox.textContent = fmt(parseInt(current, 10)); xbox.classList.remove("placeholder"); }
      }
      function press(v) {
        if (done) return;
        xbox.classList.remove("wrong");
        if (v === "back") current = current.slice(0, -1);
        else if (current.length < 4) current += v;
        setDisp();
      }
      function check() {
        if (done || current === "") return;
        if (parseInt(current, 10) === answer) {
          done = true;
          xbox.classList.remove("placeholder", "wrong");
          xbox.classList.add("right");
          api.solved();
        } else {
          xbox.classList.remove("wrong"); void xbox.offsetWidth; xbox.classList.add("wrong");
          api.wrong();
          current = ""; setDisp();
        }
      }

      var pad = U.el("div", { class: "keypad" });
      ["1","2","3","4","5","6","7","8","9"].forEach(function (d) {
        pad.appendChild(U.el("button", { class: "key", onclick: function () { press(d); } }, [d]));
      });
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("back"); }, "aria-label": "Sudda" }, ["⌫"]));
      pad.appendChild(U.el("button", { class: "key", onclick: function () { press("0"); } }, ["0"]));
      pad.appendChild(U.el("button", { class: "key go", onclick: check, "aria-label": "Klar" }, ["✓"]));

      box.appendChild(eq);
      box.appendChild(pad);
    }
  };
})();
