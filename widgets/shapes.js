/* Former: kanna igen geometriska former (2D och 3D).
   config: { target: "kvadrat", options: ["cirkel","kvadrat","triangel"] }.
   Varje option ritas som en synlig form (SVG) med formens namn under. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  var uid = 0;

  // Self-injecting CSS: laggs i document.head en gang (drop-in widget).
  (function injectStyle() {
    if (document.getElementById("shapes-style")) return;
    var css =
      ".shapes-choices { align-items: stretch; }" +
      ".shapes-choice { flex-direction: column; align-items: center; gap: .7cqh;" +
      " min-width: clamp(64px, 16cqh, 130px); padding: 1cqh 1.2cqh .8cqh; }" +
      ".shapes-stage { display: flex; align-items: center; justify-content: center;" +
      " width: 100%; pointer-events: none; }" +
      ".shapes-svg { width: clamp(48px, 11cqh, 100px); height: clamp(48px, 11cqh, 100px);" +
      " display: block; filter: drop-shadow(0 .4cqh .6cqh rgba(0,0,0,.18)); }" +
      ".shapes-name { font-size: clamp(13px, 2.8cqh, 22px); font-weight: 800; color: var(--ink);" +
      " line-height: 1; text-align: center; }";
    var s = document.createElement("style");
    s.id = "shapes-style";
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  })();

  // Returnerar SVG-markup for en formnamn, eller null om okand.
  function shapeSVG(name) {
    var id = "shp-grad-" + (uid++); // unikt id, anvands av klot-gradienten
    var head = '<svg viewBox="0 0 100 100" class="shapes-svg" width="78" height="78" aria-hidden="true">';
    var foot = '</svg>';
    var body = null;

    switch (name) {
      // ----- 2D -----
      case "cirkel":
        body = '<circle cx="50" cy="50" r="38" fill="#5b8def" stroke="#39579e" stroke-width="3"/>';
        break;
      case "kvadrat":
        body = '<rect x="13" y="13" width="74" height="74" rx="5" fill="#ff8a3d" stroke="#c2611c" stroke-width="3"/>';
        break;
      case "triangel":
        body = '<polygon points="50,12 89,87 11,87" fill="#3fb27f" stroke="#2c7d59" stroke-width="3" stroke-linejoin="round"/>';
        break;
      case "rektangel":
        body = '<rect x="9" y="29" width="82" height="42" rx="5" fill="#ffd24d" stroke="#c79516" stroke-width="3"/>';
        break;

      // ----- 3D -----
      case "klot":
        body =
          '<defs><radialGradient id="' + id + '" cx="38%" cy="33%" r="72%">' +
          '<stop offset="0%" stop-color="#cfe0ff"/>' +
          '<stop offset="50%" stop-color="#5b8def"/>' +
          '<stop offset="100%" stop-color="#2c4a92"/></radialGradient></defs>' +
          '<circle cx="50" cy="50" r="38" fill="url(#' + id + ')" stroke="#2c4a92" stroke-width="2"/>' +
          '<ellipse cx="37" cy="33" rx="12" ry="7.5" fill="#ffffff" opacity="0.5"/>';
        break;
      case "kub":
        body =
          '<polygon points="50,17 82,33 50,49 18,33" fill="#ffd24d" stroke="#b07f12" stroke-width="2" stroke-linejoin="round"/>' +
          '<polygon points="18,33 50,49 50,85 18,69" fill="#ff8a3d" stroke="#b07f12" stroke-width="2" stroke-linejoin="round"/>' +
          '<polygon points="50,49 82,33 82,69 50,85" fill="#d96e22" stroke="#b07f12" stroke-width="2" stroke-linejoin="round"/>';
        break;
      case "cylinder":
        body =
          '<ellipse cx="50" cy="76" rx="23" ry="8" fill="#2c4a92"/>' +
          '<rect x="27" y="24" width="46" height="52" fill="#5b8def"/>' +
          '<line x1="27" y1="24" x2="27" y2="76" stroke="#2c4a92" stroke-width="2"/>' +
          '<line x1="73" y1="24" x2="73" y2="76" stroke="#2c4a92" stroke-width="2"/>' +
          '<ellipse cx="50" cy="24" rx="23" ry="8" fill="#9cc0ff" stroke="#2c4a92" stroke-width="2"/>';
        break;
      case "ratblock":
      case "rätblock":
        body =
          '<polygon points="24,40 64,40 84,26 44,26" fill="#ffd24d" stroke="#b07f12" stroke-width="2" stroke-linejoin="round"/>' +
          '<polygon points="64,40 84,26 84,70 64,84" fill="#d96e22" stroke="#b07f12" stroke-width="2" stroke-linejoin="round"/>' +
          '<rect x="24" y="40" width="40" height="44" fill="#ff8a3d" stroke="#b07f12" stroke-width="2"/>';
        break;
      case "kon":
        body =
          '<ellipse cx="50" cy="75" rx="30" ry="9" fill="#c2611c"/>' +
          '<path d="M50 15 L80 75 A30 9 0 0 1 20 75 Z" fill="#ff8a3d" stroke="#c2611c" stroke-width="2" stroke-linejoin="round"/>';
        break;

      default:
        body = null;
    }

    if (body === null) {
      // Defensiv reserv for okand form: streckad ruta med fragetecken.
      body =
        '<rect x="14" y="14" width="72" height="72" rx="10" fill="#fff6e9" stroke="#ff8a3d" stroke-width="3" stroke-dasharray="6 5"/>' +
        '<text x="50" y="64" text-anchor="middle" font-size="44" font-weight="900" fill="#ff8a3d">?</text>';
    }

    return head + body + foot;
  }

  window.MathWidgets["shapes"] = {
    render: function (box, it, api) {
      var cfg = it.config || {};
      var target = cfg.target;
      var options = (cfg.options && cfg.options.length) ? cfg.options.slice() : (target != null ? [target] : []);
      // Sakerstall att ratt form alltid finns med bland alternativen.
      if (target != null && options.indexOf(target) === -1) options.push(target);

      var opts = U.shuffle(options);

      var choices = U.el("div", { class: "choices shapes-choices" });
      opts.forEach(function (name) {
        var stage = U.el("div", { class: "shapes-stage", html: shapeSVG(name) });
        var label = U.el("div", { class: "shapes-name" }, [String(name)]);
        var btn = U.el("button", { class: "choice shapes-choice", onclick: function (e) {
          var b = e.currentTarget;
          if (name === target) { b.classList.add("right"); api.solved(); }
          else { b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [stage, label]);
        choices.appendChild(btn);
      });

      box.appendChild(choices);
    },
  };
})();
