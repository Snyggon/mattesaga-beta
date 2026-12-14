/* Mattesaga – uppspelare. 16:9-scen som skalar på iPad/iPhone/PC.
   Varje scen berättas i TVÅ steg: först HISTORIA (bild + text), sedan MATTE på egen skärm.
   Pedagogik: stegrande ledtrådar (aldrig facit först), beröm + varför, stjärnor = mastery. */
(function () {
  "use strict";
  var MW = (window.MathWidgets = window.MathWidgets || {});
  var appEl = document.getElementById("app");

  function el(tag, props, kids) {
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
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function starStr(n) { return "⭐".repeat(n) + "✩".repeat(Math.max(0, 3 - n)); }

  // ---- Uppläsning (Web Speech API) ----
  function splitSentences(t) {
    t = String(t || "").trim();
    if (!t) return [];
    var out = [], buf = "", QUOTE = /[”’"'»)\]]/, TERM = /[.!?…]/;
    for (var i = 0; i < t.length; i++) {
      buf += t[i];
      if (TERM.test(t[i])) {
        while (i + 1 < t.length && QUOTE.test(t[i + 1])) buf += t[++i];   // sluka ev. citattecken efter skiljetecken
        if (i + 1 >= t.length || /\s/.test(t[i + 1])) { out.push(buf.trim()); buf = ""; }
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out.filter(Boolean);
  }
  var TTS = (function () {
    var synth = window.speechSynthesis || null;
    var voice = null;
    function pickVoice() {
      if (!synth) return;
      var vs = synth.getVoices() || [];
      voice = vs.filter(function (v) { return /sv[-_]?se|svensk|swedish/i.test(v.lang + " " + v.name); })[0]
           || vs.filter(function (v) { return /^sv/i.test(v.lang); })[0] || null;
    }
    if (synth) { pickVoice(); try { synth.onvoiceschanged = pickVoice; } catch (e) {} }
    var muted = false;
    try { muted = localStorage.getItem("mattesaga_mute") === "1"; } catch (e) {}
    function stop() { if (synth) { try { synth.cancel(); } catch (e) {} } }
    function utter(text) {
      var u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = (voice && voice.lang) || "sv-SE";
      u.rate = 0.96; u.pitch = 1.05;
      return u;
    }
    function speakParts(parts, onPart) {
      if (!synth || muted || !parts || !parts.length) return;
      stop();
      parts.forEach(function (p, idx) {
        var u = utter(p.text);
        u.onstart = function () { if (onPart) onPart(idx); };
        if (idx === parts.length - 1) u.onend = u.onerror = function () { if (onPart) onPart(-1); };
        try { synth.speak(u); } catch (e) {}
      });
    }
    return {
      available: function () { return !!synth; },
      isMuted: function () { return muted; },
      setMuted: function (m) { muted = m; try { localStorage.setItem("mattesaga_mute", m ? "1" : "0"); } catch (e) {} if (m) stop(); },
      stop: stop,
      speak: function (t) { speakParts([{ text: t }], null); },
      speakParts: speakParts,
    };
  })();

  // ---- Berättarröst (förinspelat ljud) ----
  var Narrator = (function () {
    var audio = null;
    function stop() { if (audio) { try { audio.pause(); } catch (e) {} audio.onended = audio.ontimeupdate = null; } }
    function play(src, onTime, onEnd) {
      stop();
      if (!src || TTS.isMuted()) { if (onEnd) onEnd(); return; }
      if (!audio) audio = new Audio();
      audio.src = src; try { audio.currentTime = 0; } catch (e) {}
      audio.ontimeupdate = function () { if (onTime) onTime(audio.currentTime); };
      audio.onended = function () { if (onTime) onTime(-1); if (onEnd) onEnd(); };
      var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    return { play: play, stop: stop, duration: function () { return audio ? audio.duration || 0 : 0; } };
  })();
  function hush() { TTS.stop(); Narrator.stop(); }

  // ---- Ljudeffekt (WebAudio) – mjuk rätt-signal ----
  var SFX = (function () {
    var ctx = null;
    function ac() { if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } return ctx; }
    function tone(c, freq, t0, dur, peak) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur);
    }
    return {
      ding: function () {
        if (TTS.isMuted()) return;
        var c = ac(); if (!c) return;
        if (c.state === "suspended") { try { c.resume(); } catch (e) {} }
        var t = c.currentTime;
        tone(c, 784, t, 0.18, 0.16);          // G5
        tone(c, 1047, t + 0.10, 0.30, 0.14);  // C6 – glad liten kvint upp
      },
    };
  })();

  var STORY = null;
  var state = { i: -1, stars: {} };

  function mount(node) {
    clear(appEl);
    appEl.appendChild(el("div", { id: "stage16" }, [node]));
  }
  function img(src, cls, alt) {
    return src ? el("img", { class: cls, src: src, alt: alt || "" }) : el("div", { class: cls + " noimg" });
  }
  function interactiveScenes() { return STORY.scenes.filter(function (s) { return s.interaction; }); }
  function totalStars() { return Object.keys(state.stars).reduce(function (a, k) { return a + state.stars[k]; }, 0); }

  function topbar() {
    var dots = el("div", { id: "dots" });
    STORY.scenes.forEach(function (s, idx) {
      dots.appendChild(el("div", {
        class: "dot" + (idx < state.i ? " done" : idx === state.i ? " now" : ""),
        role: "button", tabindex: "0",
        title: "Gå till sida " + (idx + 1),
        "aria-label": "Gå till sida " + (idx + 1) + (s.title ? ": " + s.title : ""),
        onclick: function () { goStory(idx); },
        onkeydown: function (e) { if (e.key === "Enter" || e.key === " " || e.key === "Spacebar" || e.keyCode === 13 || e.keyCode === 32) { e.preventDefault(); goStory(idx); } },
      }));
    });
    var ts = totalStars();
    var mute = el("button", { id: "mute", class: TTS.isMuted() ? "off" : "", title: "Ljud på/av",
      "aria-label": "Ljud på eller av", onclick: function (e) {
        var b = e.currentTarget, m = !TTS.isMuted(); TTS.setMuted(m); Narrator.stop();
        b.textContent = m ? "🔇" : "🔊"; b.className = m ? "off" : "";
      } }, [TTS.isMuted() ? "🔇" : "🔊"]);
    // 📚 hem till biblioteket från VARJE skärm (bara i hub-läge; stjärnor
    // sparas per löst moment så inget tappas vid hemgång mitt i sagan)
    var home = (window.MattePlayer && window.MattePlayer.onHome)
      ? el("button", { id: "tb-home", title: "Till biblioteket", "aria-label": "Till biblioteket",
          onclick: function () { hush(); window.MattePlayer.onHome(); } }, ["📚"])
      : null;
    return el("div", { id: "topbar" }, [home, dots, el("div", { id: "stars", text: ts ? "⭐ " + ts : "" }), mute]);
  }

  // ---- Overlay, föräldragrind & onboarding ----
  function overlay(inner, cls) {
    var ov = el("div", { class: "overlay " + (cls || "") }, [el("div", { class: "sheet" }, [inner])]);
    var stage = document.getElementById("stage16"); if (stage) stage.appendChild(ov);
    return ov;
  }
  function parentGate() {
    var HOLD = 3000, t0 = 0, raf = 0, opened = false, ov;
    var bar = el("div", { class: "hold-bar" });
    var hold = el("button", { class: "hold-btn" }, ["Håll inne"]);
    function tick() {
      var p = Math.min(1, (Date.now() - t0) / HOLD);
      bar.style.width = (p * 100) + "%";
      if (p >= 1) { if (!opened) { opened = true; ov.remove(); parentPanel(); } return; }
      raf = requestAnimationFrame(tick);
    }
    function startHold(e) { e.preventDefault(); t0 = Date.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    function endHold() { cancelAnimationFrame(raf); if (!opened) bar.style.width = "0%"; }
    hold.addEventListener("pointerdown", startHold);
    hold.addEventListener("pointerup", endHold);
    hold.addEventListener("pointerleave", endHold);
    hold.addEventListener("pointercancel", endHold);
    ov = overlay(el("div", { class: "gate" }, [
      el("h2", { text: "Endast för vuxna" }),
      el("p", { text: "Håll knappen intryckt i tre sekunder." }),
      el("div", { class: "hold-track" }, [bar]),
      hold,
      el("button", { class: "btn ghost", onclick: function () { ov.remove(); } }, ["Avbryt"]),
    ]), "gate-ov");
  }
  function parentPanel() {
    var soundOn = !TTS.isMuted(), ov;
    var toggle = el("button", { class: "btn", onclick: function (e) {
      soundOn = !soundOn; TTS.setMuted(!soundOn); e.currentTarget.textContent = "Ljud: " + (soundOn ? "på 🔊" : "av 🔇");
    } }, ["Ljud: " + (soundOn ? "på 🔊" : "av 🔇")]);
    ov = overlay(el("div", { class: "gate" }, [
      el("h2", { text: "För föräldrar" }),
      el("p", { text: "Smatte Sagor – interaktiva sagor där barnet löser matte och tränar läsning mitt i berättelsen. Sagan läses upp högt." }),
      toggle,
      el("p", { class: "fine", text: "Version 1.0 · Smatte Utbildning AB" }),
      el("button", { class: "btn ghost", onclick: function () { ov.remove(); } }, ["Stäng"]),
    ]), "gate-ov");
  }
  function maybeOnboard() {
    var seen = false; try { seen = localStorage.getItem("mattesaga_seen") === "1"; } catch (e) {}
    if (seen) return;
    var ov = overlay(el("div", { class: "gate onboard" }, [
      el("h2", { text: "Välkommen! 👋" }),
      el("p", { text: "🔊 Sagan läses upp för dig." }),
      el("p", { text: "Hjälp djuren genom att lösa de små matteknepen i berättelsen." }),
      el("button", { class: "btn", onclick: function () { try { localStorage.setItem("mattesaga_seen", "1"); } catch (e) {} ov.remove(); } }, ["Sätt igång ▶"]),
    ]), "onboard-ov");
  }

  function boot(story) { STORY = story; state = { i: -1, stars: {} }; showCover(); }

  function showCover() {
    hush();
    var m = STORY.meta;
    mount(el("div", { class: "screen cover" }, [
      el("button", { class: "parent-btn", title: "För föräldrar", "aria-label": "För föräldrar", onclick: parentGate }, ["👪"]),
      (window.MattePlayer && window.MattePlayer.onHome) ? el("button", { class: "home-btn", title: "Till biblioteket", "aria-label": "Till biblioteket", onclick: function () { hush(); window.MattePlayer.onHome(); } }, ["📚"]) : null,
      img(m.cover && m.cover.file, "cover-img", m.title),
      el("h1", { class: "cover-title", text: m.title }),
      m.logline ? el("p", { class: "cover-logline", text: m.logline }) : null,
      el("button", { class: "btn", onclick: function () { goStory(0); } }, ["Spela ▶"]),
    ]));
    maybeOnboard();
  }

  // ---- HISTORIA-skärm ----
  function goStory(i) {
    hush();
    if (i >= STORY.scenes.length) return showEnd();
    state.i = i;
    var s = STORY.scenes[i];
    var hasMath = !!s.interaction;
    var next = el("button", { class: "btn", onclick: function () { hasMath ? goMath(i) : goStory(i + 1); } },
      [hasMath ? "Vidare ▶" : (i + 1 < STORY.scenes.length ? "Fortsätt ▶" : "Avsluta ▶")]);

    var sents = splitSentences(s.narration);
    var sentEls = sents.map(function (t) { return el("span", { class: "sent", text: t + " " }); });
    function readNarr() {
      if (s.audio && s.audio.file) {
        var marks = s.audio.marks || null, frac = null;
        if (!marks) { var tot = 0, acc = 0; frac = []; sents.forEach(function (t) { tot += t.length + 8; }); sents.forEach(function (t) { frac.push(acc / tot); acc += t.length + 8; }); }
        Narrator.play(s.audio.file, function (t) {
          if (t < 0) { sentEls.forEach(function (e) { e.classList.remove("speaking"); }); return; }
          var idx = 0, k;
          if (marks) { for (k = 0; k < marks.length; k++) { if (t >= marks[k]) idx = k; else break; } }
          else { var dur = Narrator.duration(), fr = dur ? t / dur : 0; for (k = 0; k < frac.length; k++) { if (fr >= frac[k]) idx = k; else break; } }
          sentEls.forEach(function (e, j) { e.classList.toggle("speaking", j === idx); });
        });
        return;
      }
      TTS.speakParts(sents.map(function (t) { return { text: t }; }), function (idx) {
        sentEls.forEach(function (e, j) { e.classList.toggle("speaking", j === idx); });
      });
    }
    var replay = ((s.audio && s.audio.file) || TTS.available()) ? el("button", { class: "tts-btn", title: "Läs igen",
      "aria-label": "Läs upp texten igen", onclick: readNarr }, ["🔊"]) : null;

    var text = el("div", { class: "scene-text" }, [
      el("div", { class: "scene-head" }, [s.title ? el("p", { class: "scene-title", text: s.title }) : el("span", {}), replay]),
      el("div", { class: "narration-wrap" }, [el("p", { class: "narration" }, sentEls)]),
      el("div", { class: "foot", "data-tag": "Berättelse" }, [next]),
    ]);
    var card = el("div", { class: "scene-card" }, [img(s.image && s.image.file, "scene-pic", s.image && s.image.brief), text]);
    mount(el("div", { class: "screen scene" }, [topbar(), card]));
    next.focus();
    if (!TTS.isMuted()) setTimeout(readNarr, 300);
  }

  // ---- MATTE-skärm (egen skärm) ----
  function goMath(i) {
    hush();
    var s = STORY.scenes[i];
    var it = s.interaction;

    var feedback = el("div", { class: "feedback", "aria-live": "assertive" });
    var next = el("button", { class: "btn", onclick: function () { goStory(i + 1); } },
      [i + 1 < STORY.scenes.length ? "Fortsätt ▶" : "Avsluta ▶"]);
    next.style.visibility = "hidden";

    var attempts = 0, solved = false;
    var api = {
      config: it.config,
      // Läs upp ett förinspelat klipp (t.ex. ett svarsalternativ). Respekterar mute och
      // stoppar pågående berättar-/frågeljud först.
      play: function (src) { hush(); if (src) Narrator.play(src); },
      wrong: function () {
        if (solved) return;
        var h = it.hints || [];
        feedback.className = "feedback hint";
        feedback.textContent = h[Math.min(attempts, h.length - 1)] || "Försök igen – du klarar det!";
        attempts++;
      },
      solved: function () {
        if (solved) return; solved = true;
        // Pedagogiskt lås (CLAUDE.md §4B + AGENTS.md §2): widget-fel ger 0 stjärnor, inte 3.
        // Felfritt moment = 3 stjärnor; ett enda fel = 0 för det momentet (hint-stegen finns kvar,
        // barnet får alltid lösa uppgiften klart). Var tidigare 3/2/1 — koden bröt mot låset.
        var stars = attempts === 0 ? 3 : 0;
        state.stars[s.id] = stars;
      try { var _sl = STORY.meta && STORY.meta.slug; if (_sl) localStorage.setItem("mattesaga_progress_" + _sl, JSON.stringify(state.stars)); } catch (e) {}
        feedback.className = "feedback win";
        feedback.textContent = (it.successText || "Rätt!") + "  " + starStr(stars);
        next.style.visibility = ""; next.classList.add("pop"); next.focus();
        SFX.ding();
      },
    };

    var widgetBox = el("div", { class: "widget" });
    var w = MW[it.type];
    if (w && typeof w.render === "function") {
      try { w.render(widgetBox, it, api); }
      catch (e) { console.error(e); widgetBox.appendChild(el("p", { class: "narration", text: "Kunde inte ladda momentet." })); next.style.visibility = ""; }
    } else { widgetBox.appendChild(el("p", { class: "narration", text: "(Moment saknas.)" })); next.style.visibility = ""; }

    function readAsk() { if (it.promptAudio) { Narrator.play(it.promptAudio); return; } TTS.speak(it.prompt); }
    var head = el("div", { class: "math-head" }, [
      img(s.image && s.image.file, "math-thumb", ""),
      el("p", { class: "ask", text: it.prompt }),
      (it.promptAudio || TTS.available()) ? el("button", { class: "tts-btn", title: "Läs frågan", "aria-label": "Läs upp frågan", onclick: readAsk }, ["🔊"]) : null,
    ]);
    var denseTypes = ["add-subtract", "number-line", "place-value", "groups", "fraction", "money", "symmetry", "measure", "bar-chart", "sequence", "shapes", "percent", "coordinate", "equation", "area", "mean", "volume", "sort-drag", "timing-tap"];
    var dense = denseTypes.indexOf(it.type) >= 0 ? " dense" : "";
    var body = el("div", { class: "math-body" + dense }, [widgetBox]);
    var foot = el("div", { class: "foot", "data-tag": it.type === "reading-question" ? "Läsfråga" : "Matteuppdrag" }, [feedback, next]);
    mount(el("div", { class: "screen math" }, [topbar(), head, body, foot]));
    if (!TTS.isMuted()) setTimeout(readAsk, 300);
  }

  function showEnd() {
    hush();
    var concepts = interactiveScenes().map(function (s) { return s.interaction.concept; })
      .filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var max = interactiveScenes().length * 3;
    mount(el("div", { class: "screen cover end" }, [
      el("h1", { class: "cover-title", text: "Du klarade sagan! 🎉" }),
      el("div", { class: "big-stars", text: "⭐ " + totalStars() + " / " + max }),
      el("div", { class: "recap" }, [
        el("h3", { text: "Det här tränade du på:" }),
        el("ul", {}, concepts.map(function (c) { return el("li", { text: c }); })),
      ]),
      el("button", { class: "btn", onclick: function () { boot(STORY); } }, ["Spela igen ↺"]),
      (window.MattePlayer && window.MattePlayer.onHome) ? el("button", { class: "btn ghost", onclick: function () { hush(); window.MattePlayer.onHome(); } }, ["📚 Biblioteket"]) : null,
    ]));
  }

  window.MattePlayer = { boot: boot, onHome: null, mount: mount, el: el, hush: hush };
  function start() {
    if (window.STORY) return boot(window.STORY);
    if (window.MATTESAGA_HUB) return;   // hubben styr booten via MattePlayer.boot(story)
    fetch("./story.json").then(function (r) { return r.json(); }).then(boot).catch(function () {
      appEl.innerHTML = '<div id="loading">Ingen berättelse hittades. Bygg en med pipen först.</div>';
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
