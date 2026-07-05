/* Balansvåg: flytta äpplen mellan korgarna tills de väger lika (left === right).
   config: { total, left, right }. Tryck på ett äpple för att flytta det till andra korgen. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["balance"] = {
    render: function (box, it, api) {
      var cfg = it.config;
      var state = { left: cfg.left, right: cfg.right };
      var emoji = cfg.emoji || "🍎";

      var beam = U.el("div", { class: "beam" });
      var leftBasket = U.el("div", { class: "basket" });
      var rightBasket = U.el("div", { class: "basket" });
      var baskets = U.el("div", { class: "baskets" }, [leftBasket, rightBasket]);
      var scale = U.el("div", { class: "scale" }, [U.el("div", { class: "beam-wrap" }, [beam]), baskets]);

      var klar = U.el("button", { class: "btn", onclick: check }, ["Klar!"]);

      function move(side) {
        if (side === "left" && state.left > 0) { state.left--; state.right++; }
        else if (side === "right" && state.right > 0) { state.right--; state.left++; }
        update();
      }

      function fillBasket(node, side, count, label) {
        U.clear(node);
        node.appendChild(U.el("h4", { text: label }));
        var toks = U.el("div", { class: "tokens" });
        for (var i = 0; i < count; i++) {
          toks.appendChild(U.el("button", {
            class: "token tappable", "aria-label": "Flytta ett äpple", onclick: function () { move(side); },
          }, [emoji]));
        }
        node.appendChild(toks);
        node.appendChild(U.el("div", { class: "count", text: String(count) }));
      }

      function update() {
        fillBasket(leftBasket, "left", state.left, "Vänster korg");
        fillBasket(rightBasket, "right", state.right, "Höger korg");
        var diff = state.right - state.left;           // höger tyngre -> höger ner
        var deg = Math.max(-12, Math.min(12, diff * 4));
        beam.style.transform = "rotate(" + deg + "deg)";
        leftBasket.style.transform = "translateY(" + (-deg) + "px)";
        rightBasket.style.transform = "translateY(" + (deg) + "px)";
      }

      function check() {
        if (state.left === state.right) {
          beam.style.transform = "rotate(0deg)";
          api.solved();
        } else {
          api.wrong();
          scale.classList.remove("pop"); void scale.offsetWidth; scale.classList.add("pop");
        }
      }

      box.appendChild(scale);
      box.appendChild(U.el("div", { class: "row-actions" }, [klar]));
      update();
    },
  };
})();
