/* Mönster: vad kommer härnäst i följden? (tal- eller geometriska mönster)
   config: { items:[synliga steg], answer, options }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function isEmoji(s) { return /\p{Extended_Pictographic}/u.test(s); }

  window.MathWidgets["pattern"] = {
    render: function (box, it, api) {
      var items = it.config.items || [];
      var answer = String(it.config.answer);
      var options = it.config.options || [];
      var emojiMode = items.some(isEmoji);

      var seq = U.el("div", { class: "pat-seq" });
      items.forEach(function (x) { seq.appendChild(U.el("div", { class: "pat-chip" + (emojiMode ? " emoji" : "") }, [String(x)])); });
      seq.appendChild(U.el("div", { class: "pat-chip pat-q", text: "?" }));

      var choices = U.el("div", { class: "choices" });
      options.forEach(function (v) {
        choices.appendChild(U.el("button", { class: "choice" + (emojiMode && isEmoji(String(v)) ? " emoji" : ""), onclick: function (e) {
          if (String(v) === answer) { e.currentTarget.classList.add("right"); api.solved(); }
          else { var b = e.currentTarget; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [String(v)]));
      });

      box.appendChild(seq);
      box.appendChild(choices);
    },
  };
})();
