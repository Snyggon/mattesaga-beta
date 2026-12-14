/* Läsförståelse: en fråga om den upplästa berättelsen. Välj rätt svar.
   Frågan står i header (it.prompt, läses upp). config: { options: [string], answer: number }.
   Varje alternativ har en 🔊-knapp som läser upp ALTERNATIVETS text: förinspelat klipp
   it.optionAudio[k] (index-alignat mot config.options), annars Web Speech-fallback (api.say).
   Att läsa upp alternativen avslöjar aldrig vilket som är rätt. hints (it.hints) guidar tillbaka. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};
  if (!document.getElementById("rq-style")) {
    var st = document.createElement("style"); st.id = "rq-style";
    st.textContent =
      ".rq-opts{display:flex;flex-direction:column;gap:1.4cqh;width:100%;max-width:94cqw;margin:0 auto}" +
      ".rq-row{display:flex;align-items:stretch;gap:1.4cqw;width:100%}" +
      ".rq-opt{flex:1;font-size:clamp(15px,3.1cqh,24px);font-weight:700;padding:1.5cqh 3cqw;border-radius:2cqh;" +
      "background:#fff;border:2px solid #e6dcc8;color:#3a2f22;cursor:pointer;text-align:left;line-height:1.3;transition:transform .1s}" +
      ".rq-opt:active{transform:scale(.98)}" +
      ".rq-opt.right{background:var(--good,#3fb27f);border-color:var(--good-dark,#2f8a62);color:#fff}" +
      ".rq-opt.wrong{animation:rq-shake .35s}" +
      ".rq-say{flex:0 0 auto;display:flex;align-items:center;justify-content:center;min-width:9cqh;padding:0 2.6cqw;" +
      "border-radius:2cqh;background:var(--brand2,#ffd24d);border:2px solid #e6c34a;color:#5a2a00;" +
      "font-size:clamp(16px,3.2cqh,26px);cursor:pointer;transition:transform .1s;-webkit-tap-highlight-color:transparent}" +
      ".rq-say:active{transform:scale(.93)}" +
      "@keyframes rq-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}";
    document.head.appendChild(st);
  }
  window.MathWidgets["reading-question"] = {
    render: function (box, it, api) {
      api = api || {};
      var cfg = it.config || {};
      var options = Array.isArray(cfg.options) ? cfg.options : [];
      var audio = Array.isArray(it.optionAudio) ? it.optionAudio : [];
      var correct = options[cfg.answer != null ? cfg.answer : 0];
      // Para ihop text + ljud FÖRE blandning så rätt klipp följer rätt alternativ.
      var items = options.map(function (t, i) { return { text: t, audio: audio[i] || null }; });
      for (var i = items.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
      }
      // Talknapp visas BARA när ett förinspelat Sulafat-klipp finns (enhetlig röst, funkar offline
      // i appen). Web Speech används medvetet inte här (annan röst, opålitligt i iOS-WebView).
      var wrap = U.el("div", { class: "rq-opts" });
      items.forEach(function (item) {
        var opt = U.el("button", { class: "rq-opt", type: "button" }, [item.text]);
        opt.addEventListener("click", function () {
          if (item.text === correct) { opt.classList.add("right"); if (api.solved) api.solved(); }
          else { opt.classList.remove("wrong"); void opt.offsetWidth; opt.classList.add("wrong"); if (api.wrong) api.wrong(); }
        });
        var row = U.el("div", { class: "rq-row" }, [opt]);
        if (item.audio && api.play) {
          var say = U.el("button", {
            class: "rq-say", type: "button",
            "aria-label": "Läs upp alternativet", title: "Läs upp alternativet",
          }, ["🔊"]);
          say.addEventListener("click", function (e) {
            e.stopPropagation(); e.preventDefault();
            api.play(item.audio);
          });
          row.appendChild(say);
        }
        wrap.appendChild(row);
      });
      box.appendChild(wrap);
    },
  };
})();
