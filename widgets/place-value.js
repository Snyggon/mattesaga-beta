/* Positionssystem: bygg ett tal med hundratal, tiotal och ental.
   config: { target } — hundratals-kolumnen visas automatiskt när target >= 100. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  window.MathWidgets["place-value"] = {
    render: function (box, it, api) {
      var target = it.config.target;
      var showH = target >= 100;
      var state = { hundreds: 0, tens: 0, ones: 0 };

      var hWrap = U.el("div", { class: "pv-col-items" });
      var tWrap = U.el("div", { class: "pv-col-items" });
      var oWrap = U.el("div", { class: "pv-col-items" });
      var readout = U.el("div", { class: "pv-readout" });

      function rod() {
        var r = U.el("div", { class: "pv-rod" });
        for (var i = 0; i < 10; i++) r.appendChild(U.el("div", { class: "pv-seg" }));
        return r;
      }
      function flat() {
        var f = U.el("div", { class: "pv-flat" });
        for (var i = 0; i < 10; i++) f.appendChild(rod());
        return f;
      }
      function value() { return state.hundreds * 100 + state.tens * 10 + state.ones; }
      function update() {
        U.clear(hWrap); for (var a = 0; a < state.hundreds; a++) hWrap.appendChild(flat());
        U.clear(tWrap); for (var b = 0; b < state.tens; b++) tWrap.appendChild(rod());
        U.clear(oWrap); for (var c = 0; c < state.ones; c++) oWrap.appendChild(U.el("div", { class: "pv-cube" }));
        readout.textContent = "Du har byggt: " + value();
      }
      function step(which, d) {
        state[which] = Math.max(0, Math.min(9, state[which] + d));
        update();
      }
      function col(title, which, wrap) {
        return U.el("div", { class: "pv-col" }, [
          U.el("h4", { text: title }),
          U.el("div", { class: "pv-btns" }, [
            U.el("button", { class: "pv-btn", onclick: function () { step(which, 1); }, "aria-label": "Lägg till " + title }, ["＋"]),
            U.el("button", { class: "pv-btn", onclick: function () { step(which, -1); }, "aria-label": "Ta bort " + title }, ["－"]),
          ]),
          wrap,
        ]);
      }
      function check() {
        if (value() === target) api.solved();
        else { readout.classList.remove("shakeit"); void readout.offsetWidth; readout.classList.add("shakeit"); api.wrong(); }
      }

      var cols = [];
      if (showH) cols.push(col("Hundratal", "hundreds", hWrap));
      cols.push(col("Tiotal", "tens", tWrap), col("Ental", "ones", oWrap));

      box.appendChild(U.el("div", { class: "pv-target", text: "Bygg talet " + target }));
      box.appendChild(U.el("div", { class: "pv-cols" }, cols));
      box.appendChild(readout);
      box.appendChild(U.el("div", { class: "row-actions" }, [U.el("button", { class: "btn", onclick: check }, ["Klar!"])]));
      update();
    },
  };
})();
