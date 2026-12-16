// Smatte Sagor: dagens mattesaga. Katalogen är en kopia av katalog.json (titel, årskurs, kort titel för trånga rader).
const SITE = "https://snyggon.github.io/mattesaga-beta/";
const SAGOR = [   // titel, årskurs, kortnamn (från sagans mapp) för låsskärmen, kort titel för trånga rader
  ["Picknick vid bäcken", 1, "Pickniken"],
  ["Storsvans lilla present", 1, "Storsvans"],
  ["Blåsiga marknadsdagen", 2, "Marknadsdagen"],
  ["Brummet på Åskberget", 2, "Brummet"],
  ["Klocktornet som stannade", 2, "Klocktornet"],
  ["Murre Mullvad och den borttappade skatten", 2, "Murre Mullvad"],
  ["Rufus, Iris och skördefestens hemlighet", 2, "Skördefesten"],
  ["Sixten och kottleken i Susselskogen", 2, "Kottleken"],
  ["Ballongfärden till Glittersjön", 3, "Ballongfärden"],
  ["Natten det regnade glimmerstenar", 3, "Glimmerstenar"],
  ["Skatten i den ihåliga eken", 3, "Skattjakten"],
  ["Slem-festivalen och det stora kaoset", 4, "Slemfestivalen"],
  ["Bubbel & Gorm och det fullständigt katastrofala monsterbageriet", 5, "Monsterbageriet", "Bubbel & Gorm och monsterbageriet"],
  ["Skrotraketen till Slem-månen", 6, "Rymdraketen"],
];
const N = SAGOR.length;

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = "#0C1325", INK = "#FFFFFF", GRAY = "#FFFFFFB3", GOLD = "#FFC83D";
const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: GOLD, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const fix = h => Spacer({ minLength: h, maxHeight: h });
const todayIndex = ctx => (((dayOf(ctx.now, ctx.timeZone) + (ctx.state.skip || 0)) % N) + N) % N;
const star = () => Icon("star", { style: "fill", font: 28, color: GOLD, accentable: true, width: 34, height: 34 });
const longest = w => Math.max(...w.split(" ").map(x => x.length));
const head = s => { const len = s[0].length, words = len <= 44 ? s[0] : s[3];   // stjärnan bredvid rubrik och titel, 74 pt hög
  return HStack({ spacing: 12, align: "top", ...LEFT }, star(), VStack({ align: "leading", spacing: 0, ...LEFT },
    t("Dagens saga · Årskurs " + s[1], 15, "regular", { color: GRAY, height: 18, ...LEFT }), fix(4), title(s, len <= 30 ? 20 : len <= 44 ? 17 : 15, 2, 52, words))); };
const title = (s, font, lines, h, words = s[0]) => t(words, font, "bold", { lineLimit: lines, height: h, maxWidth: "infinity", frameAlign: "topLeading", textAlign: "leading" });
const open = h => Link(SITE, HStack({ spacing: 6, height: h, padding: { horizontal: 16 }, background: INK, clip: "capsule" },
  Icon("book-open", { font: 17, weight: "semibold", color: GROUND }), t("Läs sagan", 15, "semibold", { color: GROUND, padding: { trailing: 4 } })));
const next = () => Button({ action: "next" }, HStack({ spacing: 6, height: 32, padding: { horizontal: 12 }, border: { color: { color: INK, opacity: 0.3 }, width: 1 }, clip: "capsule" },
  t("Nästa saga", 15, "semibold")));
const buttons = h => HStack({ spacing: 8, height: h, margin: { horizontal: -4 }, ...LEFT }, open(h), next(), Spacer());
const row = (s, h) => HStack({ spacing: 12, height: h, maxWidth: "infinity" },
  t("Åk " + s[1], 13, "semibold", { color: GOLD, width: 36, frameAlign: "leading" }),
  t(s[3] || s[0], 13, "semibold", { lineLimit: 2, textAlign: "leading", ...LEFT }));
const list = (i, h) => List({ id: "sagor", spacing: 0 },
  Header({ height: 32 }, t("Kommande sagor", 17, "semibold", { minScale: 0.8, ...LEFT })),
  Array.from({ length: N - 1 }, (_, k) => row(SAGOR[(i + 1 + k) % N], h)));
const shelf = (s, h) => Chart({ type: "bar", height: h, yAxis: false, color: GOLD, axisColor: GRAY, barRadius: 6, barWidth: 0.6, highlight: "Åk " + s[1],
  data: [1, 2, 3, 4, 5, 6].map(g => ({ x: "Åk " + g, y: SAGOR.filter(o => o[1] === g).length })) });

widget = {
  layout: 2,
  initialState: { skip: 0 },
  refreshMinutes: 720,
  actions: { next(ctx) { ctx.state.skip = ((ctx.state.skip || 0) + 1) % N; } },
  timeline(ctx) { return midnights(ctx.now); },
  leftOut: { small: ["next"] },
  render(ctx) {
    const f = ctx.family, i = todayIndex(ctx), s = SAGOR[i], len = s[0].length;
    const col = { ...root, align: "leading", spacing: 0 };
    if (f === "small") { const w = s[3] || s[0], font = longest(w) >= 12 || w.length > 30 ? 13 : longest(w) <= 10 && w.length <= 24 ? 17 : 15;
      return VStack(col, title(s, font, 4, 82, w), Spacer({ minLength: 6 }), HStack({ spacing: 8, ...LEFT }, star(), t("Årskurs " + s[1], 15, "regular", { color: GRAY }))); }
    if (f === "medium") return VStack(col, head(s), Spacer({ minLength: 8 }), buttons(36));
    if (f === "extraWide") return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 0, ...FULL }, head(s), fix(12), t("Sagor per årskurs", 15, "regular", { color: GRAY, ...LEFT }), fix(6), shelf(s, 124), Spacer({ minLength: 8 }), buttons(40)),
      VStack({ spacing: 0, ...FULL }, list(i, (ctx.height - 40 - 32) / 6)));
    if (f === "extraLarge") return VStack(col, head(s), fix(8), buttons(36), fix(12), list(i, (ctx.height - 40 - 130 - 32) / 7));
    return VStack(col, head(s), fix(8), buttons(36), fix(8), list(i, (ctx.height - 40 - 126 - 32) / 4));
  },
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("book-open", { font: 17 }), Text("Åk " + SAGOR[todayIndex(ctx)][1], { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("Dagens saga", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(SAGOR[todayIndex(ctx)][2], { font: 15, lineLimit: 1, minScale: 0.7 }),
      Text("Årskurs " + SAGOR[todayIndex(ctx)][1], { font: 15, color: "secondary", lineLimit: 1 })),
    inline: ctx => Text("Dagens saga · åk " + SAGOR[todayIndex(ctx)][1]),
  },
  extraWide: ctx => widget.render(ctx),
};
