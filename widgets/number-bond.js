/* Tiokompisar / talsplittring: hitta talet som saknas (part + ? = whole).
   config: { whole, part, emoji }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["number-bond"] = {
    render: function (box, it, api) {
      var whole = it.config.whole, part = it.config.part, emoji = it.config.emoji || "🍎";
      var missing = whole - part;

      // visuell rad: whole platser, part fyllda
      var row = U.el("div", { class: "tokens nb-row" });
      for (var i = 0; i < whole; i++) {
        row.appendChild(U.el("span", { class: "token" + (i < part ? "" : " nb-empty") }, [i < part ? emoji : ""]));
      }

      // talkompis-diagram: whole / part + ?
      var bond = U.el("div", { class: "nb-bond" }, [
        U.el("div", { class: "nb-whole", text: String(whole) }),
        U.el("div", { class: "nb-parts" }, [
          U.el("div", { class: "nb-part", text: String(part) }),
          U.el("div", { class: "nb-part nb-q", text: "?" }),
        ]),
      ]);

      var opts = U.options(missing, 4, 0, whole);
      var choices = U.el("div", { class: "choices" });
      opts.forEach(function (v) {
        choices.appendChild(U.el("button", { class: "choice", onclick: function (e) {
          if (v === missing) { e.currentTarget.classList.add("right"); api.solved(); }
          else { var b = e.currentTarget; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [String(v)]));
      });

      box.appendChild(bond);
      box.appendChild(row);
      box.appendChild(choices);
    },
  };
})();
