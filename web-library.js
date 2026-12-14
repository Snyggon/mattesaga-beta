/* Fetch-baserad bokhylla för webbspelaren (skolor + förhandsgranskning).
   Läser katalog.json, ritar hyllan (samma library.css som appen), hämtar vald sagas story.json och bootar motorn.
   Access-styrning (skol-licens/prenumeration) ligger utanför – på smatte.se/WordPress-nivån resp. i appen. */
(function () {
  var P = window.MattePlayer; if (!P) return;
  var el = P.el;
  var app = document.getElementById("app");
  var CATALOG = null;
  var state = { grade: "alla" };

  if (!document.getElementById("weblib-style")) {
    var st = document.createElement("style"); st.id = "weblib-style";
    st.textContent = ".lib-tag.nytt{left:.8cqh;right:auto;background:#ff5d8f;color:#fff}"
      + ".lib-secthead{width:100%;text-align:center;font-weight:800;color:#ffd86b;font-size:clamp(13px,3cqh,22px);margin:.6cqh 0 -.6cqh}";
    document.head.appendChild(st);
  }

  function gradeLabel(g){ g=String(g==null?"":g); return (g==="fk"||g==="0")?"Förskoleklass":"Årskurs "+g; }
  function isNew(d){ if(!d) return false; var t=Date.parse(d); return isFinite(t) && (Date.now()-t) < 8*864e5; }
  function chip(label, active, on){ return el("button",{class:"lib-chip"+(active?" on":""),onclick:on},[label]); }

  async function openSaga(entry){
    P.hush && P.hush();
    P.mount(el("div",{class:"screen cover"},[el("h1",{class:"cover-title",text:"Laddar…"})]));
    try {
      var story = await (await fetch(entry.story, {cache:"no-cache"})).json();
      var pre = function(p){ return (p && !/^(https?:|data:|\/)/.test(p)) ? entry.base + p : p; };
      if (story.meta && story.meta.cover) story.meta.cover.file = pre(story.meta.cover.file);
      (story.scenes||[]).forEach(function(s){
        if (s.image) s.image.file = pre(s.image.file);
        if (s.audio) s.audio.file = pre(s.audio.file);
        if (s.interaction && s.interaction.promptAudio) s.interaction.promptAudio = pre(s.interaction.promptAudio);
        if (s.interaction && Array.isArray(s.interaction.optionAudio)) s.interaction.optionAudio = s.interaction.optionAudio.map(pre);
      });
      P.onHome = render;
      P.boot(story);
    } catch(e){
      P.mount(el("div",{class:"screen cover"},[el("h1",{class:"cover-title",text:"Kunde inte ladda sagan"}),
        el("p",{class:"cover-logline",text:String(e.message||e)}), el("button",{class:"btn",onclick:render},["Tillbaka"])]));
    }
  }

  function card(entry){
    var cov = el("div",{class:"lib-cover",style:"background-image:url('"+entry.cover+"')"});
    var kids = [cov, el("div",{class:"lib-tag "+(entry.free?"free":"premium"),text:entry.free?"Gratis":"Premium"})];
    if (isNew(entry.tillagd)) kids.push(el("div",{class:"lib-tag nytt",text:"NYTT"}));
    return el("button",{class:"lib-card",onclick:function(){ openSaga(entry); }},[
      el("div",{class:"lib-cover-wrap"}, kids),
      el("div",{class:"lib-title",text:entry.title}), el("div",{class:"lib-grade",text:gradeLabel(entry.grade)}),
    ]);
  }

  function render(){
    P.onHome = render;
    var sagor = (CATALOG.sagor||[]);
    var grades=[]; sagor.forEach(function(m){ if(grades.indexOf(String(m.grade))<0) grades.push(String(m.grade)); });
    grades.sort(function(a,b){ return (a==="fk"?-1:+a)-(b==="fk"?-1:+b); });
    var visible = sagor.filter(function(m){ return state.grade==="alla"||String(m.grade)===String(state.grade); });
    var chips = [chip("Alla åldrar", state.grade==="alla", function(){ state.grade="alla"; render(); })]
      .concat(grades.map(function(g){ return chip(gradeLabel(g), String(state.grade)===String(g), function(){ state.grade=g; render(); }); }));
    var nya = sagor.filter(function(m){ return isNew(m.tillagd); });
    var head = el("div",{class:"lib-head"},[ el("h1",{class:"lib-brand",text:"Smatte Sagor"}),
      el("p",{class:"lib-sub",text:"Sagor som lär – uppläst, interaktiv. "+sagor.length+" sagor."}) ]);
    var parts = [head, el("div",{class:"lib-filters"}, chips)];
    // "Nytt"-raden bara när NÅGRA (ej alla) är nya – annars redundant vid första publicering
    if (nya.length && nya.length < sagor.length && state.grade==="alla")
      parts.push(el("div",{class:"lib-secthead",text:"✨ Nytt den här veckan"}), el("div",{class:"lib-grid"}, nya.map(card)));
    parts.push(el("div",{class:"lib-grid"}, visible.length?visible.map(card):[el("p",{class:"lib-empty",text:"Inga sagor här än."})]));
    P.mount(el("div",{class:"screen library"}, parts));
  }

  (async function(){
    try { CATALOG = await (await fetch("katalog.json",{cache:"no-cache"})).json(); render(); }
    catch(e){ app.innerHTML = '<div style="color:#fff;padding:2rem;font-family:sans-serif">Kunde inte läsa katalogen. Servera web/ via http (inte file://).</div>'; }
  })();
})();
