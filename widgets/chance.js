(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  if (!document.getElementById("chance-style")) {
    var st = document.createElement("style");
    st.id = "chance-style";
    st.textContent = [
      ".chance-jar{display:flex;justify-content:center;align-items:center;margin-bottom:clamp(10px,2.4cqh,20px);}",
      ".chance-bag{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:clamp(4px,1.2cqh,10px);max-width:92%;padding:clamp(12px,3cqh,26px);background:#fff;border:clamp(3px,0.8cqh,6px) solid var(--brand2);border-radius:clamp(18px,4cqh,34px);box-shadow:0 6px 0 rgba(0,0,0,0.18);}",
      ".chance-item{font-size:clamp(22px,5cqh,44px);line-height:1;}",
      ".chance-empty{font-size:clamp(16px,3.4cqh,26px);color:var(--muted);font-weight:700;}",
      ".chance-q{text-align:center;max-width:92%;padding:clamp(10px,2.4cqh,18px) clamp(14px,3cqh,24px);margin-bottom:clamp(12px,2.8cqh,22px);background:#fff;border-radius:clamp(14px,3.2cqh,26px);color:var(--ink);font-size:clamp(16px,3.4cqh,28px);font-weight:800;line-height:1.3;}",
      ".chance-draw{font-size:clamp(20px,4.4cqh,36px);vertical-align:middle;}",
      ".chance-choices{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,2cqh,16px);width:100%;}"
    ].join("");
    document.head.appendChild(st);
  }
  window.MathWidgets["chance"] = {
    render: function (box, it, api) {
      var cfg = (it && it.config) || {};
      var items = Array.isArray(cfg.items) ? cfg.items : [];
      var draw = cfg.draw || (items[0] && items[0].emoji) || "";

      // Berakna totalt antal och antal av det sokta foremalet
      var total = 0;
      var d = 0;
      items.forEach(function (item) {
        var n = (item && typeof item.n === "number") ? item.n : 0;
        if (n < 0) n = 0;
        total += n;
        if (item && item.emoji === draw) d += n;
      });

      var answer;
      if (d === 0) answer = "Omöjligt";
      else if (d === total) answer = "Säkert";
      else answer = "Möjligt";

      // Bygg en blandad lista med alla foremal i pasen
      var pool = [];
      items.forEach(function (item) {
        var n = (item && typeof item.n === "number") ? item.n : 0;
        if (n < 0) n = 0;
        var em = (item && item.emoji) || "";
        for (var i = 0; i < n; i++) pool.push(em);
      });
      pool = U.shuffle(pool);

      // Pase/burk med innehallet
      var jar = U.el("div", { class: "chance-jar" });
      var bag = U.el("div", { class: "chance-bag" });
      if (pool.length === 0) {
        bag.appendChild(U.el("span", { class: "chance-empty" }, ["(tom)"]));
      } else {
        pool.forEach(function (em) {
          bag.appendChild(U.el("span", { class: "chance-item" }, [em]));
        });
      }
      jar.appendChild(bag);
      box.appendChild(jar);

      // Fraga pa ljus platta
      var q = U.el("div", { class: "chance-q" }, [
        "Hur troligt är det att du drar ",
        U.el("span", { class: "chance-draw" }, [draw || "?"]),
        "?"
      ]);
      box.appendChild(q);

      // Svarsalternativ
      var labels = ["Säkert", "Möjligt", "Omöjligt"];
      var choices = U.el("div", { class: "chance-choices" });
      labels.forEach(function (label) {
        choices.appendChild(U.el("button", {
          class: "choice",
          onclick: function (e) {
            var b = e.currentTarget;
            if (label === answer) {
              b.classList.remove("wrong");
              b.classList.add("right");
              api.solved();
            } else {
              b.classList.remove("wrong");
              void b.offsetWidth;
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
