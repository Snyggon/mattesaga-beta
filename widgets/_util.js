/* Delade hjälpfunktioner för widgets. Laddas före övriga widget-skript. */
(function () {
  window.MWUtil = {
    el: function (tag, props, kids) {
      var n = document.createElement(tag);
      if (props) for (var k in props) {
        if (k === "class") n.className = props[k];
        else if (k === "html") n.innerHTML = props[k];
        else if (k === "text") n.textContent = props[k];
        else if (k.slice(0, 2) === "on" && typeof props[k] === "function") n.addEventListener(k.slice(2), props[k]);
        else if (props[k] != null) n.setAttribute(k, props[k]);
      }
      (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
      return n;
    },
    clear: function (n) { while (n.firstChild) n.removeChild(n.firstChild); },
    shuffle: function (a) {
      a = a.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    },
    // unika svarsalternativ runt rätt svar, inom [lo, hi]
    options: function (answer, count, lo, hi) {
      var set = {}; set[answer] = true;
      var guard = 0;
      while (Object.keys(set).length < count && guard++ < 200) {
        var d = Math.floor(Math.random() * 5) - 2; // -2..2
        var v = answer + d + (Math.random() < .3 ? (Math.random() < .5 ? -3 : 3) : 0);
        if (v >= lo && v <= hi) set[v] = true;
      }
      return this.shuffle(Object.keys(set).map(Number));
    },
    // mjukt klick-ljud (WebAudio) vid t.ex. räkna-tryck; respekterar ljud på/av-inställningen
    click: function () {
      try { if (localStorage.getItem("mattesaga_mute") === "1") return; } catch (e) {}
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this._ac = this._ac || new AC(); var ac = this._ac;
        if (ac.state === "suspended") { try { ac.resume(); } catch (e) {} }
        var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(680, t);
        o.frequency.exponentialRampToValueAtTime(920, t + 0.05);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 0.13);
      } catch (e) {}
    },
  };
})();
