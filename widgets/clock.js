/* Klockan: läs av en analog klocka och välj rätt tid (hel/halv/kvart).
   config: { hours: 1-12, minutes: 0|15|30|45 }. */
(function () {
  var U = window.MWUtil;
  window.MathWidgets = window.MathWidgets || {};

  function label(h, m) {
    var next = (h % 12) + 1;
    if (m === 0) return "Klockan " + h;
    if (m === 15) return "Kvart över " + h;
    if (m === 30) return "Halv " + next;
    if (m === 45) return "Kvart i " + next;
    return h + ":" + String(m).padStart(2, "0");
  }

  function clockSVG(h, m) {
    var minA = m * 6;                 // grader medurs från 12
    var hourA = (h % 12) * 30 + m * 0.5;
    function end(angle, len) {
      var r = angle * Math.PI / 180;
      return [50 + len * Math.sin(r), 50 - len * Math.cos(r)];
    }
    var ticks = "";
    for (var i = 0; i < 12; i++) {
      var a = i * 30 * Math.PI / 180;
      var x1 = 50 + 42 * Math.sin(a), y1 = 50 - 42 * Math.cos(a);
      var x2 = 50 + 46 * Math.sin(a), y2 = 50 - 46 * Math.cos(a);
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#c9a06a" stroke-width="' + (i % 3 === 0 ? 2 : 1) + '"/>';
    }
    var nums = "";                    // 1-12 (som en riktig inlärningsklocka)
    for (var n = 1; n <= 12; n++) {
      var na = n * 30 * Math.PI / 180;
      var nx = 50 + 34 * Math.sin(na);
      var ncy = 50 - 34 * Math.cos(na) + 3.8;   // manuell vertikal centrering (undvik dominant-baseline för WKWebView)
      nums += '<text x="' + nx.toFixed(1) + '" y="' + ncy.toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#2a2440" style="font-family:inherit">' + n + '</text>';
    }
    var he = end(hourA, 23), me = end(minA, 33);
    return '<svg viewBox="0 0 100 100" class="clock-svg">' +
      '<circle cx="50" cy="50" r="47" fill="#fffaf2" stroke="#e3b07a" stroke-width="3"/>' + ticks + nums +
      '<line x1="50" y1="50" x2="' + he[0].toFixed(1) + '" y2="' + he[1].toFixed(1) + '" stroke="#2a2440" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line x1="50" y1="50" x2="' + me[0].toFixed(1) + '" y2="' + me[1].toFixed(1) + '" stroke="#ff8a3d" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="50" cy="50" r="3.2" fill="#2a2440"/></svg>';
  }

  window.MathWidgets["clock"] = {
    render: function (box, it, api) {
      var h = it.config.hours, m = it.config.minutes;
      var correct = label(h, m);

      // distraktorer
      var mins = [0, 15, 30, 45];
      var cand = {};
      mins.forEach(function (mm) { cand[label(h, mm)] = true; });
      cand[label((h % 12) + 1, m)] = true;
      cand[label(((h - 2 + 12) % 12) + 1, m)] = true;
      delete cand[correct];
      var distract = U.shuffle(Object.keys(cand)).slice(0, 3);
      var opts = U.shuffle([correct].concat(distract));

      var face = U.el("div", { class: "clockface", html: clockSVG(h, m) });
      var choices = U.el("div", { class: "choices" });
      opts.forEach(function (t) {
        choices.appendChild(U.el("button", { class: "choice", onclick: function (e) {
          if (t === correct) { e.currentTarget.classList.add("right"); api.solved(); }
          else { var b = e.currentTarget; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); api.wrong(); }
        } }, [t]));
      });

      box.appendChild(face);
      box.appendChild(choices);
    },
  };
})();
