/* ============================================================
   Firda Galgje - uitbreiding v1  (firda-extra.js)
   ------------------------------------------------------------
   Laadt VOOR het hoofdscript in index.html en wordt daarna door
   index.html gekoppeld via FGx.init(api).
   Bevat: levels & titels, uitdagingen, prestaties, spelmodi
   (tijd / expert / eindbaas / uitdaging), winkel (mystery boxes,
   effecten, kaders, seizoensitems), profiel, ranglijst-tabs,
   vrienden & lobby, revanche, betere reconnect en
   berichtcontrole voor het online duel.
   Alle spelersgegevens van deze uitbreiding staan in a.x2
   (dus ook in je back-up).
   ============================================================ */
(function () {
  "use strict";
  if (window.FGx) return;

  var SB_URL = "https://nqdlnvbtleajgdfscacd.supabase.co";
  var SB_KEY = "sb_publishable_GDl009o-83-p9edLEb6fgw_M7C6y7E9";

  /* ---------- kleine hulpjes ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var ymd = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var today = function () { return ymd(new Date()); };
  var monday = function () { var d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var x = seed || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function pick(arr, n, seed) { var r = rng(hash(seed)), a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; }
  function sr() { try { var u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; } catch (e) { return Math.random(); } }
  function ri(a, b) { return a + Math.floor(sr() * (b - a + 1)); }
  var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function num(v, d) { v = +v; return isFinite(v) ? v : (d || 0); }
  function zfBad(t) { try { return !!(window.ZF && ZF.bad(t)); } catch (e) { return false; } }
  function zfMask(t, f) { try { return window.ZF ? ZF.mask(String(t == null ? "" : t), f || "Speler") : String(t || ""); } catch (e) { return String(t || ""); } }

  var api = null;

  /* ============================================================
     DATA
     ============================================================ */

  /* ----- nieuwe skins (de hoofdcode leest window.FGSK bij het opstarten) -----
     [id, naam, prijs, body, dark, head, acc, type]
     prijs 9050 = alleen via Mystery Box (Legendary), 50000 = alleen via Mystery Box (Mythic) */
  window.FGSK = [
    ["x2_kaas", "Kaaskop", 130, "#ffcf3a", "#b8860b", "#ffd0a0", "#fff3a0", "chef"],
    ["x2_stroop", "Stroopwafel Ster", 220, "#c98a4b", "#7a4a1d", "#f6c78a", "#ffe3a8", "cat"],
    ["x2_retro", "Retro Gamer", 300, "#2d2f6b", "#12133a", "#ffd0a0", "#ff4d8d", "robot"],
    ["x2_skutsje", "Skûtsjeschipper", 380, "#1c6dd0", "#0b2f66", "#ffd0a0", "#ffffff", "pirate"],
    ["x2_fierljep", "Fierljepper", 480, "#2f9e44", "#124b1f", "#ffd0a0", "#ffe066", "fox"],
    ["x2_kaats", "Kaatskampioen", 560, "#e8590c", "#7a2e00", "#ffd0a0", "#ffffff", "hero"],
    ["x2_nacht", "Nachtuil", 700, "#3b2a78", "#160e36", "#d9c8ff", "#ffd24a", "vamp"],
    ["x2_ijs", "Elfstedenschaatser", 900, "#8ce6ff", "#2876b9", "#ffd0a0", "#ffffff", "ice"],
    ["x2_neon", "Neon Runner", 1300, "#0b0f2a", "#000", "#b8c9da", "#00ffd0", "robot"],
    ["x2_taal", "Taalridder", 1700, "#7048e8", "#2b1a66", "#ffd0a0", "#ffe066", "knight"],
    ["b_draak", "Gouden Draak", 9050, "#ffb81f", "#8a4a00", "#ffe27a", "#ff3b2f", "horn"],
    ["b_kosmos", "Kosmos Koning", 9050, "#2a1a6e", "#0a0630", "#d0bfff", "#38f6ff", "astro"],
    ["b_fenix", "Regenboog Fenix", 9050, "#ff6fa8", "#7a2e5a", "#ffe0ee", "#ffd24a", "unicorn"],
    ["b_storm", "Stormridder", 9050, "#355c9a", "#0f2447", "#ffd0a0", "#fff23d", "knight"],
    ["b_vlam", "Eeuwige Vlam", 50000, "#ff3b2f", "#5a0a00", "#ffd0a0", "#ffe066", "horn"],
    ["b_tijd", "Tijdreiziger", 50000, "#16c2a3", "#05423a", "#d6fff6", "#ffffff", "wizard"]
  ];
  /* animatie-voorbeeld per nieuwe skin (bestaande animaties hergebruikt) */
  window.FGSK_ANIM = [["x2_kaas", "chef"], ["x2_stroop", "cat"], ["x2_retro", "robot"], ["x2_skutsje", "pirate"], ["x2_fierljep", "fox"],
    ["x2_kaats", "hero"], ["x2_nacht", "vamp"], ["x2_ijs", "ice"], ["x2_neon", "robot"], ["x2_taal", "knight"],
    ["b_draak", "dragon"], ["b_kosmos", "astro"], ["b_fenix", "unicorn"], ["b_storm", "knight"], ["b_vlam", "devil"], ["b_tijd", "wizard"]];
  var BOX_SKINS_L = ["b_draak", "b_kosmos", "b_fenix", "b_storm"], BOX_SKINS_M = ["b_vlam", "b_tijd"];

  /* ----- effecten (verschijnen bij winst, level-up en box openen) ----- */
  var FXL = {
    conf: { n: "Confetti", e: "🎉", c: ["#00e5bd", "#438cff", "#ffd24a", "#ff6fa8", "#a98bff"], p: 0, r: "Common" },
    gold: { n: "Gouden regen", e: "🪙", c: ["#ffd24a", "#ffbd50", "#fff3a0"], p: 400, r: "Rare" },
    stars: { n: "Sterrenstof", e: "⭐", c: ["#fff3a0", "#ffd24a", "#fff"], p: 550, r: "Rare" },
    hearts: { n: "Hartjesregen", e: "💖", c: ["#ff6fa8", "#ff9ec6", "#fff"], p: 500, r: "Rare" },
    fw: { n: "Vuurwerk", e: "🎆", c: ["#ff4d8d", "#ffd24a", "#00e5bd", "#438cff"], p: 900, r: "Epic" },
    bolt: { n: "Bliksemflits", e: "⚡", c: ["#fff23d", "#38f6ff", "#fff"], p: 1100, r: "Epic" },
    fire: { n: "Vuurstorm", e: "🔥", c: ["#ff5a1f", "#ffc23a", "#e0233e"], p: 1600, r: "Epic" },
    rain: { n: "Regenboogexplosie", e: "🌈", c: ["#ff4d8d", "#ffd24a", "#00e5bd", "#a477ff", "#438cff"], p: 0, r: "Legendary", box: 1 },
    snow: { n: "Sneeuwbui", e: "❄️", c: ["#d5f5ff", "#8ce6ff", "#fff"], p: 700, r: "Epic", s: [11, 0] },
    gift: { n: "Cadeautjesregen", e: "🎁", c: ["#d6232f", "#2b8a3e", "#ffd24a"], p: 800, r: "Epic", s: [11] },
    mask: { n: "Carnavalsfeest", e: "🎭", c: ["#b5179e", "#f7a21b", "#fff"], p: 650, r: "Rare", s: [1] },
    pet: { n: "Bloesemregen", e: "🌸", c: ["#ffb3d1", "#fff", "#ffd1e8"], p: 650, r: "Rare", s: [2, 3] },
    king: { n: "Oranje feest", e: "🧡", c: ["#ff8a00", "#ffd24a", "#fff"], p: 700, r: "Epic", s: [3] },
    cap: { n: "Examenhoedjes", e: "🎓", c: ["#364fc7", "#ffd24a", "#fff"], p: 700, r: "Epic", s: [4, 5] },
    sun: { n: "Zonneschijn", e: "☀️", c: ["#ffd43b", "#ff922b", "#fff3a0"], p: 650, r: "Rare", s: [5, 6, 7] },
    wave: { n: "Zeewind", e: "🌊", c: ["#38f6ff", "#438cff", "#fff"], p: 650, r: "Rare", s: [6, 7] },
    leaf: { n: "Herfstbladeren", e: "🍂", c: ["#e67700", "#c92a2a", "#ffd24a"], p: 650, r: "Rare", s: [8, 9, 10] },
    pump: { n: "Pompoenenregen", e: "🎃", c: ["#ff922b", "#2b2d42", "#ffd24a"], p: 750, r: "Epic", s: [9] },
    lant: { n: "Lampionnenstoet", e: "🏮", c: ["#e6a817", "#d6232f", "#ffd24a"], p: 700, r: "Epic", s: [10] }
  };
  /* ----- avatar-kaders ----- */
  var FRL = {
    "": { n: "Geen kader", p: 0, r: "Common" },
    blue: { n: "Blauw", p: 150, r: "Common" },
    gold: { n: "Goud", p: 450, r: "Rare" },
    neon: { n: "Neon", p: 700, r: "Epic" },
    fire: { n: "Vlammen", p: 1000, r: "Epic" },
    ice: { n: "IJs", p: 1000, r: "Epic" },
    rainbow: { n: "Regenboog", p: 0, r: "Legendary", box: 1 },
    snowf: { n: "Winterkader", p: 500, r: "Rare", s: [11, 0, 1] },
    petf: { n: "Lentekader", p: 500, r: "Rare", s: [2, 3, 4] },
    sunf: { n: "Zomerkader", p: 500, r: "Rare", s: [5, 6, 7] },
    leaff: { n: "Herfstkader", p: 500, r: "Rare", s: [8, 9, 10] }
  };
  var BADGES = ["🎓", "📚", "🦊", "🐼", "🚀", "⚡", "🔥", "🎮", "🧠", "🌟", "🍀", "🦄", "🐉", "🦅", "💎", "👑", "🏆", "🌈", "🎯", "🛡️"];
  var BADGE_FREE = ["🎓", "📚", "🦊", "🐼", "🚀", "⚡"];
  var BGS = [["#e5edf8", 0], ["#ffd9e8", 0], ["#d9f7ee", 0], ["#fff0c2", 0], ["#e2dcff", 0], ["#d6ecff", 0],
    ["#ffb3a7", 5], ["#a5f3c6", 8], ["#ffe066", 12], ["#c4a8ff", 18], ["#6fd0ff", 25], ["#2b2d42", 35]];

  /* ----- leveltitels ----- */
  var LVT = [[1, "Nieuwkomer"], [3, "Letterjager"], [5, "Woordzoeker"], [8, "Galgje-leerling"], [10, "Puzzelaar"], [15, "Woordsmid"],
    [20, "Taalridder"], [25, "Woordmeester"], [30, "Galgje-expert"], [40, "Taalkampioen"], [50, "Woordlegende"], [65, "Grootmeester"],
    [80, "Woordenheld"], [100, "Firda-icoon"]];
  var SPT = { t_boss: "Bossverslaander", t_night: "Nachtuil", t_time: "Tijdreiziger", t_dag: "Dagelijkse held", t_streak: "Onverslaanbaar",
    t_box: "Kistenkoning", t_duel: "Duelkampioen", t_fries: "Friese Held", t_gold: "Goudhaantje", t_blitz: "Bliksemschicht",
    t_expert: "Expertbeheerser", t_social: "Gezellige gamer", t_legend: "Legende" };
  var BOX_TITLES = ["t_fries", "t_gold", "t_legend"];
  function lvTitle(l) { var t = LVT[0][1]; for (var i = 0; i < LVT.length; i++) if (l >= LVT[i][0]) t = LVT[i][1]; return t; }

  /* ----- level-beloningen (naast de bestaande €50 per level en €150 elke 5 levels) ----- */
  var LVR = { 5: { box: "b" }, 10: { box: "s", frame: "blue", fx: "gold" }, 15: { box: "b" }, 20: { box: "s", frame: "gold" }, 25: { box: "s", fx: "stars" },
    30: { box: "g" }, 35: { box: "s" }, 40: { box: "g", fx: "hearts" }, 45: { box: "s" }, 50: { box: "g", frame: "neon", coins: 500 },
    60: { box: "g" }, 75: { box: "g", box2: "g", coins: 1000 }, 100: { box: "g", box2: "g", coins: 2500, frame: "fire" } };

  /* ----- dagelijkse / wekelijkse uitdagingen ----- */
  var DPOOL = [
    { id: "d_w5", t: "Win 5 woorden", k: "wins", n: 5, r: 40 },
    { id: "d_w10", t: "Win 10 woorden", k: "wins", n: 10, r: 90 },
    { id: "d_p2", t: "2 perfecte potjes (zonder fout)", k: "perfect", n: 2, r: 50 },
    { id: "d_h2", t: "Win 2 moeilijke woorden (Moeilijk/Expert)", k: "hard", n: 2, r: 70 },
    { id: "d_f3", t: "Win 3 woorden in minder dan 15 seconden", k: "fast", n: 3, r: 60 },
    { id: "d_l3", t: "Win 3 woorden van 10+ letters", k: "long", n: 3, r: 50 },
    { id: "d_c3", t: "Win in 3 verschillende categorieën", k: "cats", n: 3, r: 60 },
    { id: "d_s5", t: "Haal een winreeks van 5", k: "combo", n: 5, r: 80, max: 1 },
    { id: "d_q5", t: "Pin 5 hoofdsteden raak (Topo)", k: "quiz", n: 5, r: 40 },
    { id: "d_d1", t: "Win 1 duel", k: "duel", n: 1, r: 70 },
    { id: "d_m1", t: "Speel 1 spelmodus uit (Spelmodi)", k: "run", n: 1, r: 60 },
    { id: "d_lt", t: "Raad 40 letters", k: "letters", n: 40, r: 30 }
  ];
  var WPOOL = [
    { id: "w_w40", t: "Win 40 woorden", k: "wins", n: 40, r: 250, box: "b" },
    { id: "w_p10", t: "10 perfecte potjes", k: "perfect", n: 10, r: 250, box: "b" },
    { id: "w_h10", t: "Win 10 moeilijke woorden", k: "hard", n: 10, r: 300, box: "s" },
    { id: "w_d5", t: "Speel op 5 verschillende dagen", k: "days", n: 5, r: 300, box: "b" },
    { id: "w_b1", t: "Versla een eindbaas", k: "boss", n: 1, r: 350, box: "s" },
    { id: "w_s10", t: "Haal een winreeks van 10", k: "combo", n: 10, r: 350, box: "s", max: 1 },
    { id: "w_d3", t: "Win 3 duels", k: "duel", n: 3, r: 300, box: "b" },
    { id: "w_m5", t: "Speel 5 spelmodi uit", k: "run", n: 5, r: 300, box: "b" },
    { id: "w_q30", t: "Pin 30 hoofdsteden raak (Topo)", k: "quiz", n: 30, r: 250, box: "b" }
  ];

  /* ----- speciale prestaties (zeldzaamheid: Common/Rare/Epic/Legendary/Secret) ----- */
  var X_ACH = [
    { id: "x_dag7", n: "Uitdager", d: "Claim 7 dagelijkse uitdagingen", rar: "Common", r: 100, cur: function (x) { return x.cd | 0; }, t: 7 },
    { id: "x_dag30", n: "Dagelijkse held", d: "Claim 30 dagelijkse uitdagingen", rar: "Rare", r: 400, title: "t_dag", cur: function (x) { return x.cd | 0; }, t: 30 },
    { id: "x_week4", n: "Weekwinnaar", d: "Claim 4 wekelijkse uitdagingen", rar: "Rare", r: 300, cur: function (x) { return x.cw | 0; }, t: 4 },
    { id: "x_night", n: "Nachtuil", d: "Win een woord tussen 00:00 en 05:00", rar: "Rare", r: 150, title: "t_night", cur: function (x) { return x.night | 0; }, t: 1 },
    { id: "x_blitz", n: "Bliksemschicht", d: "Win een woord in 5 seconden of minder", rar: "Epic", r: 300, title: "t_blitz", cur: function (x) { return x.blitz | 0; }, t: 1 },
    { id: "x_long", n: "Woordkunstenaar", d: "Win foutloos met een woord van 14+ letters", rar: "Epic", r: 400, cur: function (x) { return x.longperf | 0; }, t: 1 },
    { id: "x_exp5", n: "Expertbeheerser", d: "Win 5 woorden op Expert", rar: "Rare", r: 250, title: "t_expert", cur: function (x, a) { return (a.byd && a.byd.expert) | 0; }, t: 5 },
    { id: "x_boss1", n: "Bossverslaander", d: "Versla een eindbaas", rar: "Rare", r: 300, title: "t_boss", cur: function (x) { return x.boss.kills | 0; }, t: 1 },
    { id: "x_boss5", n: "Bossjager", d: "Versla 5 eindbazen", rar: "Epic", r: 800, cur: function (x) { return x.boss.kills | 0; }, t: 5 },
    { id: "x_time20", n: "Tijdreiziger", d: "Haal 20 woorden in één Tijdmodus", rar: "Epic", r: 500, title: "t_time", cur: function (x) { return x.rec.time | 0; }, t: 20 },
    { id: "x_box10", n: "Kistenkoning", d: "Open 10 Mystery Boxes", rar: "Rare", r: 200, title: "t_box", cur: function (x) { return x.opened | 0; }, t: 10 },
    { id: "x_box50", n: "Kistenmeester", d: "Open 50 Mystery Boxes", rar: "Epic", r: 800, cur: function (x) { return x.opened | 0; }, t: 50 },
    { id: "x_duel10", n: "Duelist", d: "Win 10 online duels", rar: "Rare", r: 300, title: "t_duel", cur: function (x) { return x.duelsWon | 0; }, t: 10 },
    { id: "x_duel50", n: "Duelmeester", d: "Win 50 online duels", rar: "Epic", r: 1000, cur: function (x) { return x.duelsWon | 0; }, t: 50 },
    { id: "x_friend", n: "Gezellig", d: "Voeg 3 vrienden toe", rar: "Common", r: 100, title: "t_social", cur: function (x) { return x.friends.length; }, t: 3 },
    { id: "x_s40", n: "Onverslaanbaar", d: "Winreeks van 40", rar: "Legendary", r: 2000, title: "t_streak", cur: function (x, a) { return a.best | 0; }, t: 40 },
    { id: "x_s60", n: "Legende", d: "Winreeks van 60", rar: "Legendary", r: 4000, title: "t_legend", cur: function (x, a) { return a.best | 0; }, t: 60 },
    { id: "x_skins", n: "Schatzoeker", d: "Bezit 3 Mystery Box-skins", rar: "Legendary", r: 1500, cur: function (x, a) { return (a.owned || []).filter(function (i) { return /^b_/.test(i); }).length; }, t: 3 },
    { id: "x_sec", n: "Het Geheim", d: "Win 3 expertwoorden foutloos in één Expert-modus", rar: "Secret", r: 1000, cur: function (x) { return x.secret | 0; }, t: 1, secret: 1 }
  ];
  var RAR_C = { Common: "#8aa0bd", Rare: "#438cff", Epic: "#a477ff", Legendary: "#ffbd50", Mythic: "#ff4d8d", Secret: "#00e5bd" };
  var RAR_NL = { Common: "Gewoon", Rare: "Zeldzaam", Epic: "Episch", Legendary: "Legendarisch", Mythic: "Mythisch", Secret: "Geheim" };

  /* ----- spelmodi ----- */
  var BOSSES = [["Woordworm", "🐛"], ["Letterdraak", "🐲"], ["Schrijfspook", "👻"], ["Kladblok-kraken", "🐙"], ["Tentamen-trol", "👹"],
    ["Rooster-reus", "🗿"], ["Diploma-demon", "😈"], ["Hoofd-eindbaas", "👑"]];
  var CHAL = [
    { id: "c_perf", n: "Zonder fouten", e: "🛡️", d: "Win 3 woorden, bij 1 verloren woord ben je af", target: 3, maxLoss: 1, df: "normal", r: 120, xp: 50 },
    { id: "c_blitz", n: "Blitz", e: "⚡", d: "5 woorden in 75 seconden", target: 5, maxLoss: 0, time: 75, df: "easy", r: 110, xp: 50 },
    { id: "c_cat", n: "Categoriekampioen", e: "🎯", d: "Win 4 woorden uit één categorie (max 1 fout)", target: 4, maxLoss: 2, df: "normal", cat: 1, r: 140, xp: 60 },
    { id: "c_long", n: "Lange woorden", e: "📏", d: "Win 3 moeilijke woorden (12+ letters)", target: 3, maxLoss: 3, df: "hard", r: 160, xp: 70 },
    { id: "c_geheim", n: "Geheime categorie", e: "🕵️", d: "Win 3 expertwoorden, categorie is geheim", target: 3, maxLoss: 2, df: "expert", r: 220, xp: 90 },
    { id: "c_mara", n: "Marathon", e: "🏃", d: "Win 8 woorden, je mag 3 woorden verliezen", target: 8, maxLoss: 4, df: "normal", r: 180, xp: 80 }
  ];

  /* ============================================================
     STATE (a.x2)
     ============================================================ */
  function DEF() {
    return { v: 1, title: "", bg: "#e5edf8", badge: "", frame: "", fx: "conf", fxO: ["conf"], frames: [""], badges: BADGE_FREE.slice(), titles: [],
      boxes: { b: 0, s: 0, g: 0 }, pity: 0, opened: 0, d: { d: "", p: {}, c: [], bonus: 0 }, w: { d: "", p: {}, c: [], days: [] }, cd: 0, cw: 0,
      ach: [], night: 0, blitz: 0, longperf: 0, secret: 0, duelsWon: 0,
      rec: { fast: 0, longest: "", time: 0, boss: 0, combo: 0, expert: 0, dayCoins: 0, dayCoinsD: "" },
      boss: { lvl: 1, kills: 0 }, runCoins: { d: "", n: 0 }, chal: {}, friends: [], recent: [],
      base: { dd: "", dp: 0, wd: "", wp: 0 }, boxDay: { d: "", n: 0 }, lvl: [], stat: { runs: 0, boxes: 0 } };
  }
  function X() {
    var a = api.a;
    if (!a.x2 || typeof a.x2 !== "object" || Array.isArray(a.x2)) a.x2 = DEF();
    var x = a.x2, d = DEF(), k, kk;
    for (k in d) {
      if (x[k] == null || typeof x[k] !== typeof d[k] || Array.isArray(x[k]) !== Array.isArray(d[k])) x[k] = d[k];
      else if (d[k] && typeof d[k] === "object" && !Array.isArray(d[k])) for (kk in d[k]) if (x[k][kk] == null || typeof x[k][kk] !== typeof d[k][kk] || Array.isArray(x[k][kk]) !== Array.isArray(d[k][kk])) x[k][kk] = d[k][kk];
    }
    ["boxes"].forEach(function (n) { ["b", "s", "g"].forEach(function (t) { x[n][t] = Math.max(0, Math.min(999, num(x[n][t]))); }); });
    if (x.d.d !== today()) x.d = { d: today(), p: {}, c: [], bonus: 0 };
    if (x.w.d !== monday()) x.w = { d: monday(), p: {}, c: [], days: [] };
    if (x.w.days.indexOf(today()) < 0 && x.w.days.length < 8) { x.w.days.push(today()); x.w.p.days = x.w.days.length; }
    if (x.fxO.indexOf("conf") < 0) x.fxO.push("conf");
    if (x.frames.indexOf("") < 0) x.frames.push("");
    if (!FXL[x.fx] || x.fxO.indexOf(x.fx) < 0) x.fx = "conf";
    if (!FRL[x.frame] || x.frames.indexOf(x.frame) < 0) x.frame = "";
    if (x.boss.lvl < 1) x.boss.lvl = 1;
    return x;
  }
  function save() { try { api.De(); } catch (e) {} }

  /* ============================================================
     TOEGANG & BEHEER
     ============================================================ */
  var G = window.FGx = { ui: { shop: "boxes", lb: null, prof: 0 }, dbReady: false, sigs: {} };

  /* ----- titels / levels ----- */
  G.title = function (lv) {
    var t = "";
    try { var x = api && api.a && api.a.x2; if (x && x.title && (SPT[x.title] && (x.titles || []).indexOf(x.title) > -1)) t = SPT[x.title]; } catch (e) {}
    if (!t) { var m = /^lv(\d+)$/.exec((api && api.a && api.a.x2 && api.a.x2.title) || ""); if (m && +m[1] <= lv) t = lvTitle(+m[1]); }
    return t || lvTitle(lv);
  };
  G.xpMul = function (word, df, perfect) {
    var l = (word || "").length, m = 1;
    m += l >= 14 ? .6 : l >= 12 ? .4 : l >= 10 ? .2 : 0;
    m += df === "expert" ? .5 : df === "hard" ? .25 : 0;
    if (perfect) m += .2;
    return m;
  };
  G.api = function () { return api; };
  G.grantBox = function (t) { if (boxCap()) giveBox(t, 1, false); };
  G.avBg = function () { try { var x = api.a.x2; return (x && /^#[0-9a-f]{6}$/i.test(x.bg) && x.bg) || "#e5edf8"; } catch (e) { return "#e5edf8"; } };

  G.onLevel = function (lv) {
    try {
      var x = X(), r = LVR[lv] || (lv % 5 === 0 ? { box: "b" } : null);
      if (!r || x.lvl.indexOf(lv) > -1) return;
      x.lvl.push(lv); if (x.lvl.length > 200) x.lvl.shift();
      var out = [];
      if (r.box) { giveBox(r.box, 1, true); out.push("📦 " + BOXN[r.box]); }
      if (r.box2) { giveBox(r.box2, 1, true); out.push("📦 " + BOXN[r.box2]); }
      if (r.coins) { api.a.coins += r.coins; out.push("€" + r.coins); }
      if (r.frame && x.frames.indexOf(r.frame) < 0) { x.frames.push(r.frame); out.push("🖼️ " + FRL[r.frame].n + " kader"); }
      if (r.fx && x.fxO.indexOf(r.fx) < 0) { x.fxO.push(r.fx); out.push(FXL[r.fx].e + " " + FXL[r.fx].n); }
      var nt = LVT.filter(function (t) { return t[0] === lv; })[0];
      if (nt) out.push("🏷️ titel: " + nt[1]);
      if (out.length) setTimeout(function () { api.F("🎁 Level " + lv + ": " + out.join(" · ")); }, 900);
      fxPlay(x.fx, 40);
      save();
    } catch (e) {}
  };

  /* ============================================================
     MYSTERY BOXES
     ============================================================ */
  var BOXN = { b: "Bronzen box", s: "Zilveren box", g: "Gouden box" };
  var BOXP = { b: 150, s: 400, g: 1000 };
  var BOXC = { b: "#cd7f32", s: "#c0c8d6", g: "#ffbd50" };
  var BOXE = { b: "🟤", s: "⚪", g: "🟡" };

  function giveBox(t, n, quiet) {
    var x = X();
    x.boxes[t] = Math.min(999, x.boxes[t] + (n || 1));
    if (!quiet) api.F("📦 " + BOXN[t] + " ontvangen!");
    save();
  }
  function boxCap(t) { /* max 4 boxes per dag uit winreeksen / uitdagingen */
    var x = X(); if (x.boxDay.d !== today()) x.boxDay = { d: today(), n: 0 };
    if (x.boxDay.n >= 4) return false; x.boxDay.n++; return true;
  }
  function ownedSkin(id) { return api.a.owned.indexOf(id) > -1; }
  function dupCoins(rar) { return { Common: 40, Rare: 120, Epic: 300, Legendary: 800, Mythic: 2500 }[rar] || 50; }

  function rollBox(tier) {
    var x = X(), a = api.a, r = sr(), out;
    function coin(lo, hi) { var c = ri(lo, hi); a.coins += c; return { i: "💰", t: "€" + c + ",-", rar: "Common" }; }
    function xpr(lo, hi) { var v = ri(lo, hi); api.Zn(v); return { i: "⭐", t: v + " XP", rar: "Common" }; }
    function hint(lo, hi) { var v = ri(lo, hi); a.fh = (a.fh | 0) + v; return { i: "💡", t: v + " gratis hint" + (v > 1 ? "s" : ""), rar: "Common" }; }
    function fx(minR) {
      var ids = Object.keys(FXL).filter(function (k) { return !FXL[k].box && !FXL[k].s && FXL[k].p > 0 && (!minR || FXL[k].p >= minR); });
      var id = ids[ri(0, ids.length - 1)], f = FXL[id];
      if (x.fxO.indexOf(id) > -1) { var c = dupCoins(f.r); a.coins += c; return { i: f.e, t: f.n + " (had je al) → €" + c, rar: f.r }; }
      x.fxO.push(id); return { i: f.e, t: "Effect: " + f.n, rar: f.r };
    }
    function frame(minR) {
      var ids = Object.keys(FRL).filter(function (k) { return k && !FRL[k].box && !FRL[k].s && FRL[k].p >= (minR || 1); });
      var id = ids[ri(0, ids.length - 1)], f = FRL[id];
      if (x.frames.indexOf(id) > -1) { var c = dupCoins(f.r); a.coins += c; return { i: "🖼️", t: "Kader " + f.n + " (had je al) → €" + c, rar: f.r }; }
      x.frames.push(id); return { i: "🖼️", t: "Kader: " + f.n, rar: f.r };
    }
    function badge() {
      var l = BADGES.filter(function (b) { return x.badges.indexOf(b) < 0; });
      if (!l.length) return coin(40, 100);
      var b = l[ri(0, l.length - 1)]; x.badges.push(b); return { i: b, t: "Naambadge " + b, rar: "Rare" };
    }
    function ttl() {
      var l = BOX_TITLES.filter(function (t) { return x.titles.indexOf(t) < 0; });
      if (!l.length) return coin(200, 500);
      var t = l[ri(0, l.length - 1)]; x.titles.push(t); return { i: "🏷️", t: "Titel: " + SPT[t], rar: "Epic" };
    }
    function shopSkin(maxPrice) {
      var l = (window.FGSK || []).filter(function (s) { return s[2] < 9000 && s[2] <= maxPrice && !ownedSkin(s[0]); });
      if (!l.length) return coin(100, 250);
      var s = l[ri(0, l.length - 1)]; a.owned.push(s[0]); var rar = s[2] >= 850 ? "Epic" : s[2] >= 250 ? "Rare" : "Common";
      return { i: "🎭", t: "Skin: " + s[1], rar: rar, skin: s[0] };
    }
    function boxSkin(mythic) {
      var pool = (mythic ? BOX_SKINS_M : BOX_SKINS_L), l = pool.filter(function (i) { return !ownedSkin(i); }), rar = mythic ? "Mythic" : "Legendary";
      if (!l.length) { var c = dupCoins(rar); a.coins += c; return { i: "🪙", t: "Alle " + rar + " skins al in bezit → €" + c, rar: rar }; }
      var id = l[ri(0, l.length - 1)]; a.owned.push(id);
      var nm = (window.FGSK.filter(function (s) { return s[0] === id; })[0] || [])[1] || id;
      x.pity = 0; return { i: "✨", t: "Skin: " + nm, rar: rar, skin: id };
    }
    if (tier === "b") {
      out = r < .42 ? coin(40, 130) : r < .58 ? hint(1, 2) : r < .74 ? xpr(30, 80) : r < .84 ? badge() : r < .92 ? frame(1) : r < .98 ? fx(0) : shopSkin(250);
    } else if (tier === "s") {
      out = r < .32 ? coin(150, 420) : r < .42 ? hint(2, 4) : r < .57 ? xpr(80, 200) : r < .72 ? fx(0) : r < .84 ? frame(1) : r < .90 ? badge() : r < .95 ? ttl() : shopSkin(900);
    } else {
      x.pity++;
      if (x.pity >= 7) out = boxSkin(false);
      else out = r < .22 ? coin(400, 1200) : r < .32 ? xpr(200, 500) : r < .46 ? fx(900) : r < .58 ? frame(700) : r < .66 ? ttl() : r < .72 ? badge() : r < .78 ? shopSkin(1800) : r < .97 ? boxSkin(false) : boxSkin(true);
    }
    return out;
  }

  var ovBusy = 0;
  function openBox(tier) {
    var x = X();
    if (ovBusy || x.boxes[tier] < 1) return;
    ovBusy = 1; x.boxes[tier]--; x.opened++; x.stat.boxes++;
    var res = rollBox(tier);
    try { api.Re(); } catch (e) {}
    save(); check();
    var ov = document.createElement("div"); ov.className = "fgov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Mystery box openen");
    ov.innerHTML = '<div class="fgbx" style="--bc:' + BOXC[tier] + '"><div class="fgbox shake">📦</div><p class="fgbxt">' + BOXN[tier] + ' wordt geopend…</p></div>';
    document.body.appendChild(ov);
    try { api.U("click"); } catch (e) {}
    setTimeout(function () {
      var rc = RAR_C[res.rar] || "#8aa0bd";
      ov.innerHTML = '<div class="fgbx rev" style="--bc:' + rc + '"><div class="fgrev"><div class="fgri">' + esc(res.i) + '</div><div class="fgrr">' + (RAR_NL[res.rar] || res.rar) + '</div><div class="fgrt">' + esc(res.t) + '</div></div><div><button class="pc" id="fgOk">Mooi!</button>' + (x.boxes[tier] > 0 ? ' <button class="pb" id="fgAg">Nog een (' + x.boxes[tier] + ')</button>' : "") + '</div></div>';
      try { api.U(res.rar === "Legendary" || res.rar === "Mythic" ? "leg" : "ach"); } catch (e) {}
      if (res.rar !== "Common") { try { api.He([rc, "#fff", "#ffd24a"], res.rar === "Mythic" ? 200 : 110); } catch (e) {} }
      fxPlay(x.fx, 26);
      var close = function () { ov.remove(); ovBusy = 0; if (api) api.Q(); };
      $("fgOk").onclick = close; if ($("fgAg")) $("fgAg").onclick = function () { ov.remove(); ovBusy = 0; openBox(tier); };
      ov.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      $("fgOk").focus();
      if (api) api.Q();
    }, reduce ? 200 : 1300);
  }
  G.openBox = openBox;

  /* ============================================================
     EFFECTEN
     ============================================================ */
  function fxPlay(id, n) {
    if (reduce || !FXL[id] || id === "conf") return;
    var f = FXL[id];
    try {
      for (var i = 0; i < n; i++) {
        var d = document.createElement("div"); d.textContent = f.e; d.setAttribute("aria-hidden", "true");
        d.style.cssText = "position:fixed;z-index:9990;pointer-events:none;font-size:" + (18 + Math.random() * 22) + "px;top:-30px;left:" + (Math.random() * 100) + "%;will-change:transform,opacity";
        document.body.appendChild(d);
        var dx = (Math.random() - .5) * 140, rot = Math.random() * 720 - 360, dur = 1600 + Math.random() * 1600;
        var an = d.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(" + dx + "px," + (innerHeight + 60) + "px) rotate(" + rot + "deg)", opacity: .9 }], { duration: dur, delay: Math.random() * 300, easing: "cubic-bezier(.3,.6,.5,1)", fill: "both" });
        an.onfinish = (function (el) { return function () { el.remove(); }; })(d);
      }
      api.He(f.c, 50);
    } catch (e) {}
  }

  /* ============================================================
     PROGRESSIE, UITDAGINGEN, PRESTATIES
     ============================================================ */
  function ev(k, n) {
    try { var x = X(); n = n == null ? 1 : n; x.d.p[k] = (x.d.p[k] || 0) + n; x.w.p[k] = (x.w.p[k] || 0) + n; save(); } catch (e) {}
  }
  function evMax(k, v) { var x = X(); x.d.p[k] = Math.max(x.d.p[k] || 0, v); x.w.p[k] = Math.max(x.w.p[k] || 0, v); }
  G.ev = function (k, n) { ev(k, n); };
  function pval(sc, def) {
    if (def.k === "cats") { var c = 0; for (var k in sc.p) if (k.indexOf("cat:") === 0) c++; return c; }
    return sc.p[def.k] || 0;
  }
  function dailyList() { return pick(DPOOL, 3, "d" + today()); }
  function weeklyList() { return pick(WPOOL, 3, "w" + monday()); }

  function claimChal(scope, id) {
    var x = X(), sc = scope === "d" ? x.d : x.w, list = scope === "d" ? dailyList() : weeklyList();
    var def = list.filter(function (c) { return c.id === id; })[0];
    if (!def || sc.c.indexOf(id) > -1 || pval(sc, def) < def.n) return;
    sc.c.push(id); api.a.coins += def.r; api.Zn(scope === "d" ? 20 : 60);
    if (scope === "d") x.cd++; else x.cw++;
    api.F("🎯 +€" + def.r + ",-" + (def.box ? " + 📦" : "")); api.U("coin");
    if (def.box) giveBox(def.box, 1, false);
    if (scope === "d" && sc.c.length >= 3 && !sc.bonus) { sc.bonus = 1; giveBox("b", 1, false); api.Qe("🎉 ALLE DAGOPDRACHTEN!", "Bonus: bronzen box"); }
    check(); save(); api.Q();
  }

  function check() {
    try {
      var x = X(), a = api.a, got = 0;
      X_ACH.forEach(function (d) {
        if (x.ach.indexOf(d.id) > -1) return;
        if (d.cur(x, a) >= d.t) {
          x.ach.push(d.id); a.coins += d.r; got++;
          if (d.title && x.titles.indexOf(d.title) < 0) x.titles.push(d.title);
          api.F("🏅 " + d.n + " +€" + d.r + ",-");
          api.Qe("🏅 " + (RAR_NL[d.rar] || d.rar).toUpperCase() + "!", d.n + (d.title ? " · titel: " + SPT[d.title] : ""));
          try { api.U(d.rar === "Legendary" || d.rar === "Secret" ? "leg" : "ach"); } catch (e) {}
          if (d.rar === "Legendary" || d.rar === "Secret") { try { api.He([RAR_C[d.rar], "#fff", "#ffd24a"], 160); } catch (e) {} }
        }
      });
      if (got) save();
    } catch (e) {}
  }
  G.check = check;

  /* ---------- hook: woord gewonnen ---------- */
  G.onWin = function (i) {
    try {
      var x = X(), a = api.a, word = i.word || "", df = i.df, hrs = new Date().getHours();
      var perfect = !!i.perfect, t = i.time | 0;
      ev("wins"); if (perfect) ev("perfect");
      if (df === "hard" || df === "expert") ev("hard");
      if (t > 0 && t <= 15) ev("fast");
      if (word.length >= 10) ev("long");
      if (i.cat) { x.d.p["cat:" + i.cat] = 1; x.w.p["cat:" + i.cat] = 1; }
      evMax("combo", a.combo | 0);
      if (hrs >= 0 && hrs < 5) x.night = 1;
      if (t > 0 && t <= 5) x.blitz = 1;
      if (perfect && word.length >= 14) x.longperf = 1;
      if (t > 0 && (!x.rec.fast || t < x.rec.fast)) x.rec.fast = t;
      if (word.length > (x.rec.longest || "").length) x.rec.longest = word;
      x.rec.combo = Math.max(x.rec.combo, a.best | 0);
      if (i.coins) { if (x.rec.dayCoinsD !== today()) { x.rec.dayCoinsD = today(); x.rec.dayCoins = 0; } x.rec.dayCoins += i.coins; }
      /* winreeks-boxen */
      var sb = { 10: "b", 20: "s", 30: "g", 45: "g" }[a.combo];
      if (sb && boxCap()) { giveBox(sb, 1, false); api.F("🔥 Winreeks " + a.combo + "! Beloning: " + BOXN[sb]); }
      fxPlay(x.fx, 22);
      runWin(i);
      check(); save();
    } catch (e) { try { console.warn("FGx.onWin", e); } catch (z) {} }
  };
  G.onLose = function (i) {
    try { runLose(i); check(); save(); } catch (e) { try { console.warn("FGx.onLose", e); } catch (z) {} }
  };
  G.duelEnd = function () {
    try {
      var j = api.j, c = api.c; if (!j.on || j.myIdx < 0 || !c.s) return;
      var key = j.code + ":" + c.s.join("-") + ":" + (G.rmN | 0), x0 = X();
      if (x0.lastDuel && x0.lastDuel.k === key && Date.now() - x0.lastDuel.t < 600000) return; /* geen dubbele beloning na reconnect */
      x0.lastDuel = { k: key, t: Date.now() };
      if (c.s[j.myIdx] > c.s[1 - j.myIdx]) {
        api.a.coins += 15; api.Zn(30); api.a.duels = (api.a.duels | 0) + 1; X().duelsWon++; ev("duel");
        api.F("👑 Duel gewonnen! +€15,- en +30 XP"); try { api.He(); } catch (e) {} check(); api.Q();
      }
    } catch (e) {}
  };
  G.onDuelWin = function () { try { X().duelsWon++; ev("duel"); check(); } catch (e) {} };

  /* ============================================================
     SPELMODI-ENGINE
     ============================================================ */
  var run = null, prevSel = null, runTick = 0;
  function runBar() {
    var bar = $("fgRun"); if (!bar) return;
    if (!run) { bar.hidden = true; return; }
    var d = run.def, hearts = "";
    if (d.maxLoss) for (var i = 0; i < d.maxLoss; i++) hearts += i < d.maxLoss - run.losses ? "❤️" : "🖤";
    var prog = d.target ? run.wins + " / " + d.target + " ✅" : run.wins + " ✅";
    var tm = d.time ? "⏱️ " + Math.max(0, Math.ceil(run.left)) + "s" : "";
    var boss = d.boss ? '<div class="fgbhp"><u style="width:' + Math.max(0, (d.target - run.wins) / d.target * 100) + '%"></u></div>' : "";
    bar.hidden = false;
    bar.innerHTML = '<div class="fgr1"><b>' + d.e + " " + esc(d.n) + "</b><span>" + prog + "</span>" + (hearts ? "<span>" + hearts + "</span>" : "") + (tm ? "<span>" + tm + "</span>" : "") + '<button class="pn zsm" id="fgRq" type="button">✕ Stop</button></div>' + boss;
    $("fgRq").onclick = function () { api.L("Spelmodus stoppen?" + (d.time ? " Je behaalde woorden tellen nog mee." : " Je krijgt dan geen beloning."), function () { finish(false, true); }, "Stoppen", "Doorgaan"); };
  }
  function setSel(df, cat) {
    try {
      var d = $("df"), c = $("cat"); runSet = 1;
      d.value = df; c.value = cat || "all";
      d.dispatchEvent(new Event("change"));
    } finally { runSet = 0; }
  }
  var runSet = 0;
  function startRun(def) {
    if (run) { api.F("Er loopt al een spelmodus."); return; }
    var x = X(), a = api.a;
    prevSel = { df: $("df").value, cat: $("cat").value }; x.prev = prevSel; save();
    run = { def: def, wins: 0, losses: 0, left: def.time || 0, t0: Date.now(), idle: 0, perfWins: 0 };
    api.Ge("play");
    var cat = "all";
    if (def.cat) { var cats = Object.keys(api.ee).filter(function (k) { return api.ee[k].length >= 8; }); cat = cats[hash(today() + def.id) % cats.length]; run.catName = api.Xe[cat] || cat; }
    setSel(def.df, cat);
    if (!runTick) runTick = setInterval(tick, 250);
    ev("run", 0); x.stat.runs++;
    api.F(def.e + " " + def.n + " gestart" + (run.catName ? " · categorie: " + run.catName : "") + "!");
    runBar(); save();
  }
  function tick() {
    if (!run) return;
    if (api.page() !== "play") { run.idle += .25; if (run.idle > 20) { finish(false, true, true); return; } } else run.idle = 0;
    if (run.def.time) {
      if (!document.hidden && !$("modal").classList.contains("on")) run.left -= .25;
      if (run.left <= 0) { finish(true); return; }
    }
    runBar();
  }
  function runWin(i) {
    if (!run) return;
    run.wins++; if (i.perfect) run.perfWins++;
    if (run.def.timeBonus) run.left += run.def.timeBonus;
    if (run.def.target && run.wins >= run.def.target) { setTimeout(function () { finish(true); }, 900); return; }
    runBar(); setTimeout(function () { if (run) api.next(); }, run.def.time ? 700 : 1700);
  }
  function runLose() {
    if (!run) return;
    run.losses++;
    if (run.def.penalty) run.left -= run.def.penalty;
    if (run.def.maxLoss && run.losses >= run.def.maxLoss) { setTimeout(function () { finish(false); }, 1200); return; }
    runBar(); setTimeout(function () { if (run) api.next(); }, run.def.time ? 700 : 1700);
  }
  function runCap(n) {
    var x = X(); if (x.runCoins.d !== today()) x.runCoins = { d: today(), n: 0 };
    var left = Math.max(0, 2500 - x.runCoins.n), g = Math.min(n, left); x.runCoins.n += g; return g;
  }
  function finish(success, aborted, silent) {
    if (!run) return;
    var r = run, d = r.def, x = X(), a = api.a; run = null;
    try { api.stop(); } catch (e) {}
    var coins = 0, xp = 0, box = "", lines = [], title = success ? "🏆 Gelukt!" : (aborted ? "Gestopt" : "Helaas…");
    if (d.id === "time") {
      success = r.wins > 0; title = (aborted ? "⏹️ Gestopt: " : "⏱️ Tijd om! ") + r.wins + " woord" + (r.wins === 1 ? "" : "en");
      coins = r.wins * 12 + (r.wins >= 10 ? 60 : 0) + (r.wins >= 20 ? 150 : 0); xp = r.wins * 10;
      if (r.wins > x.rec.time) { if (r.wins > 0) lines.push("🏅 Nieuw record: " + r.wins + " woorden!"); x.rec.time = r.wins; }
    } else if (success) {
      coins = d.r; xp = d.xp || 50;
      if (d.boss) {
        x.boss.kills++; x.rec.boss = Math.max(x.rec.boss, x.boss.lvl); ev("boss");
        box = x.boss.lvl < 3 ? "b" : x.boss.lvl < 7 ? "s" : "g"; x.boss.lvl++;
        lines.push("👹 Eindbaas verslagen! Volgende baas: niveau " + x.boss.lvl);
      } else if (d.id === "expert") {
        x.rec.expert = Math.max(x.rec.expert, r.wins);
        if (r.perfWins >= 3) x.secret = 1;
        if (r.perfWins >= 5) { coins += 100; lines.push("💎 Foutloos! +€100 bonus"); }
      } else if (d.chalKey) { x.chal[d.chalKey] = 1; }
    }
    if (aborted && d.id !== "time") { coins = 0; xp = 0; }
    var g = runCap(coins); if (g < coins) lines.push("ℹ️ Daglimiet voor modusbeloningen bereikt (€2500)");
    coins = g;
    if (coins) { a.coins += coins; try { api.U("coin"); } catch (e) {} }
    if (xp && !aborted || (xp && d.id === "time")) api.Zn(xp);
    if (box && boxCap()) giveBox(box, 1, true); else box = "";
    if ((success || d.id === "time") && !aborted) ev("run");
    if (d.id === "expert") { /* geheim-prestatie telt */ }
    check(); save();
    try { api.Re(); } catch (e) {}
    if (silent) { restoreSel(); return; }
    var ov = document.createElement("div"); ov.className = "fgov";
    ov.innerHTML = '<div class="fgbx rev" style="--bc:' + (success ? "#00e5bd" : "#ff6075") + '"><div class="fgrev"><div class="fgri">' + d.e + '</div><div class="fgrt">' + esc(title) + '</div>' +
      '<p class="m">' + esc(d.n) + " · " + r.wins + " gewonnen · " + r.losses + " verloren</p>" +
      (coins ? '<p>💰 +€' + coins + ",-</p>" : "") + (xp && !aborted ? "<p>⭐ +" + xp + " XP</p>" : "") + (box ? "<p>📦 " + BOXN[box] + "</p>" : "") +
      lines.map(function (l) { return '<p class="m">' + esc(l) + "</p>"; }).join("") + '</div><div><button class="pc" id="fgOk">Sluiten</button> <button class="pb" id="fgRe">Nog een keer</button></div></div>';
    document.body.appendChild(ov);
    if (success) { try { api.He(); api.U("win"); } catch (e) {} }
    var close = function () { ov.remove(); restoreSel(); api.Q(); };
    $("fgOk").onclick = close; $("fgRe").onclick = function () { ov.remove(); restoreSel(); setTimeout(function () { startMode(d.id === "time" ? "time" : d.id === "expert" ? "expert" : d.boss ? "boss" : null, d); }, 100); };
    $("fgOk").focus();
    api.Q();
  }
  function restoreSel() {
    if (prevSel) { var p = prevSel; prevSel = null; try { delete X().prev; } catch (e) {} setSel(p.df, p.cat); }
    runBar();
  }
  function bossDef() {
    var x = X(), l = x.boss.lvl, b = BOSSES[Math.min(BOSSES.length - 1, l - 1)];
    return { id: "boss", boss: 1, n: b[0] + " (niveau " + l + ")", e: b[1], target: Math.min(10, 3 + l), maxLoss: 3, df: l % 3 === 0 ? "expert" : "hard", r: Math.min(900, 150 + 60 * l), xp: 100 + 30 * l };
  }
  var MODES = {
    time: function () { return { id: "time", n: "Tijdmodus", e: "⏱️", target: 0, maxLoss: 0, time: 120, timeBonus: 3, penalty: 8, df: "normal" }; },
    expert: function () { return { id: "expert", n: "Expertmodus", e: "🟣", target: 5, maxLoss: 2, df: "expert", r: 250, xp: 120 }; },
    boss: bossDef
  };
  function startMode(id, def) {
    if (id && MODES[id]) def = MODES[id]();
    if (def) startRun(def);
  }
  G.startMode = startMode;
  function chalList() {
    return pick(CHAL, 3, "c" + today()).map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.chalKey = today() + c.id; return o; });
  }
  G.runActive = function () { return !!run; };
  G.selChanged = function () { if (run && !runSet) { api.F("Spelmodus gestopt: instelling aangepast."); finish(false, true, true); } };

  /* ============================================================
     RENDER: SPELMODI-PAGINA
     ============================================================ */
  function sig(name, s) { if (G.sigs[name] === s) return false; G.sigs[name] = s; return true; }

  G.rMode = function () {
    var el = $("mode"); if (!el) return;
    var x = X(), a = api.a, bd = bossDef(), ch = chalList();
    var s = JSON.stringify([x.rec, x.boss, x.chal, a.dw === today(), !!run, a.level, today()]);
    if (!sig("mode", s) && el.firstChild) return;
    var bhp = bd.target;
    el.innerHTML =
      '<div class="hero md-h"><div><h2>🎯 Spelmodi</h2><p>Alle Galgje-spelmodi op één plek. Elke modus levert munten, XP en soms een Mystery Box op.</p></div><div class="ic">🎯</div></div>' +
      '<div class="fgmg">' +
      mcard("🎮", "Galgje (klassiek)", "Het bekende galgje met opbouw van moeilijkheid.", "", '<button class="pc" data-go2="play">Spelen</button>') +
      mcard("⚔️", "Galgje Duel", "Speel met z'n tweeën tegen een vriend. Met beurt-indicator, scorebord en revanche.", "", '<button class="pc" data-go2="duel">Spelen</button>') +
      mcard("⏱️", "Tijdmodus", "120 seconden. Elk goed woord +3s, elk fout woord −8s. Hoe meer woorden hoe beter.", "Record: " + (x.rec.time || 0) + " woorden", '<button class="pc" data-m="time">Start</button>') +
      mcard("🟣", "Expertmodus", "5 expertwoorden met geheime categorie. Je mag 1 woord verliezen. Foutloos = bonus.", "Beste: " + (x.rec.expert || 0) + " / 5", '<button class="pc" data-m="expert">Start</button>') +
      mcard(bd.e, "Eindbaas: " + esc(bd.n), "Versla de baas met " + bhp + " lange woorden. Je hebt 3 levens. Beloning: €" + bd.r + ", " + bd.xp + " XP en een box.", "Verslagen: " + x.boss.kills, '<button class="pc" data-m="boss">Vecht!</button>') +
      mcard("🌟", "Dagelijkse woorduitdaging", "Eén speciaal woord per dag, één poging, +€60.", a.dw === today() ? "✓ Vandaag gespeeld" : "Nog te spelen", '<button class="pg" data-m="daily"' + (a.dw === today() ? " disabled" : "") + ">Spelen</button>") +
      "</div>" +
      '<div class="panel"><h2>🎯 Uitdagingsmodus <small class="m">vandaag</small></h2><p class="m">Drie speciale opdrachten per dag, elk één keer te winnen.</p><div class="fgch">' +
      ch.map(function (c) { var done = x.chal[c.chalKey]; return '<div class="it' + (done ? " done" : "") + '"><div><strong>' + c.e + " " + esc(c.n) + '</strong><br><small class="m">' + esc(c.d) + " · €" + c.r + " + " + c.xp + ' XP</small></div><button class="' + (done ? "pn" : "pp") + '" data-c="' + c.id + '"' + (done ? " disabled" : "") + ">" + (done ? "✓ Gehaald" : "Start") + "</button></div>"; }).join("") +
      "</div></div>" +
      '<div class="panel"><h2>🏅 Jouw records</h2><div class="grid fgrec">' +
      rec("⏱️", "Tijdmodus", (x.rec.time || 0) + " woorden") + rec("🟣", "Expertmodus", (x.rec.expert || 0) + " / 5") + rec("👹", "Hoogste baas", x.rec.boss || "–") +
      rec("🔥", "Langste reeks", a.best || 0) + "</div></div>";
    el.querySelectorAll("[data-go2]").forEach(function (b) { b.onclick = function () { api.Ge(b.dataset.go2); }; });
    el.querySelectorAll("[data-m]").forEach(function (b) {
      b.onclick = function () { if (b.dataset.m === "daily") { $("bd").click(); } else startMode(b.dataset.m); };
    });
    el.querySelectorAll("[data-c]").forEach(function (b) {
      b.onclick = function () { var d = chalList().filter(function (c) { return c.id === b.dataset.c; })[0]; if (d) startRun(d); };
    });
  };
  function mcard(i, t, d, s, btn) { return '<div class="fgmc"><i>' + i + "</i><b>" + t + "</b><p>" + d + "</p><small>" + (s || "&nbsp;") + "</small>" + btn + "</div>"; }
  function rec(i, t, v) { return '<div class="card"><i class="ci">' + i + "</i><small>" + t + "</small><strong>" + esc(v) + "</strong></div>"; }

  /* ============================================================
     RENDER: PRESTATIES-UITBREIDING
     ============================================================ */
  G.rAch = function () {
    var host = $("ach"); if (!host) return;
    var wrap = $("fgAch");
    var fresh = !wrap; if (!wrap) { wrap = document.createElement("div"); wrap.id = "fgAch"; host.appendChild(wrap); }
    var x = X(), a = api.a, dl = dailyList(), wl = weeklyList();
    var s = JSON.stringify([x.d, x.w, x.ach, a.best, a.owned.length, x.opened, x.boss.kills, x.rec, x.duelsWon, x.friends.length, a.byd]);
    if (!sig("ach", s) && !fresh && wrap.firstChild) return;
    function row(scope, c) {
      var sc = scope === "d" ? x.d : x.w, v = Math.min(c.n, pval(sc, c)), got = sc.c.indexOf(c.id) > -1;
      return '<div class="it' + (got ? " done" : "") + '"><div><strong>' + esc(c.t) + '</strong><br><small class="m">' + v + " / " + c.n + " · €" + c.r + (c.box ? " + 📦" : "") + '</small><div class="bar"><div style="width:' + (v / c.n * 100) + '%"></div></div></div><button class="pg" data-cl="' + scope + ":" + c.id + '"' + (got || v < c.n ? " disabled" : "") + ">" + (got ? "✓ Geclaimd" : "Claim") + "</button></div>";
    }
    wrap.innerHTML =
      '<div class="panel"><h2>📆 Dagelijkse uitdagingen <small class="m">elke dag nieuw · ' + x.d.c.length + "/3</small></h2>" + dl.map(function (c) { return row("d", c); }).join("") + '<p class="m">Alle 3 geclaimd? Dan krijg je een bronzen Mystery Box.</p></div>' +
      '<div class="panel"><h2>🗓️ Wekelijkse uitdagingen <small class="m">nieuw elke maandag</small></h2>' + wl.map(function (c) { return row("w", c); }).join("") + "</div>" +
      '<div class="panel"><h2>💎 Speciale prestaties <small class="m">' + x.ach.length + " / " + X_ACH.length + "</small></h2>" +
      X_ACH.map(function (d) {
        var got = x.ach.indexOf(d.id) > -1, v = Math.min(d.t, d.cur(x, a)), hide = d.secret && !got, rc = RAR_C[d.rar];
        return '<div class="it fgac' + (got ? " done" : "") + '" style="--rc:' + rc + '"><div><strong>' + (got ? "🏅 " : "🔒 ") + (hide ? "???" : esc(d.n)) + ' <span class="fgrar" style="background:' + rc + '33;color:' + rc + '">' + (RAR_NL[d.rar] || d.rar) + "</span></strong><br><small class=\"m\">" + (hide ? "Geheime prestatie" : esc(d.d) + " · " + v + " / " + d.t) + '</small>' + (hide ? "" : '<div class="bar"><div style="width:' + (v / d.t * 100) + '%"></div></div>') + "</div><strong>" + (got ? "✓" : "+€" + d.r) + "</strong></div>";
      }).join("") + "</div>" +
      '<div class="panel"><h2>🔥 Winreeks-beloningen</h2><div class="cu"><span>3 op rij: gratis hint</span><span>5: €40</span><span>10: €100 + 📦 brons</span><span>15: €200</span><span>20: 📦 zilver</span><span>25: €500</span><span>30: 📦 goud</span></div><p class="m">Beloningen uit winreeksen zijn beperkt tot 4 boxes per dag.</p></div>';
    wrap.querySelectorAll("[data-cl]").forEach(function (b) { b.onclick = function () { var p = b.dataset.cl.split(":"); claimChal(p[0], p[1]); }; });
  };

  /* ============================================================
     RENDER: WINKEL-UITBREIDING
     ============================================================ */
  function seasonOk(o) { return !o.s || o.s.indexOf(new Date().getMonth()) > -1; }
  function seasonLabel(o) { var M = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"]; return (o.s || []).map(function (m) { return M[m]; }).join(", "); }
  function buy(price, name, cb) {
    api.L(name + " kopen voor €" + price + ",-?", function () { if (api.Un(price)) { cb(); api.U("buy"); api.Re(); save(); api.Q(); } }, "Kopen", "Annuleren");
  }
  G.rShop = function () {
    var host = $("shop"); if (!host) return;
    var wrap = $("fgShop");
    var fresh = !wrap; if (!wrap) { wrap = document.createElement("div"); wrap.id = "fgShop"; host.appendChild(wrap); }
    var x = X(), a = api.a, tab = G.ui.shop;
    var s = JSON.stringify([tab, x.boxes, x.fxO, x.fx, x.frames, x.frame, x.pity, a.coins >= 150, a.coins >= 400, a.coins >= 1000, Math.floor(a.coins / 100), new Date().getMonth(), x.badges.length, a.owned.length]);
    if (!sig("shop", s) && !fresh && wrap.firstChild) return;
    var tabs = [["boxes", "📦 Mystery boxes"], ["fx", "✨ Effecten"], ["frames", "🖼️ Kaders"], ["season", "🎃 Seizoen"]];
    var h = '<div class="panel fgsh"><h2>🛍️ Extra winkel</h2><div class="fgtabs">' + tabs.map(function (t) { return '<button class="' + (tab === t[0] ? "on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>";
    if (tab === "boxes") {
      h += '<p class="m">Elke box bevat een verrassing: munten, XP, hints, effecten, kaders, titels of zelfs een zeldzame skin. Gouden boxes hebben kans op Legendary en Mythic skins (na 7 gouden boxes krijg je zeker een Legendary).</p><div class="fgbxg">';
      ["b", "s", "g"].forEach(function (t) {
        h += '<div class="fgbc" style="--bc:' + BOXC[t] + '"><div class="fgbi">📦</div><b>' + BOXN[t] + '</b><small class="m">' + (t === "b" ? "Munten, hints, XP, kleine items" : t === "s" ? "Effecten, kaders, titels, skins" : "Legendary & Mythic skins!") + '</small>' +
          '<div class="fgbn">In bezit: <b>' + x.boxes[t] + "</b></div>" +
          '<button class="pg" data-buy="' + t + '"' + (a.coins < BOXP[t] ? " disabled" : "") + ">Koop & open · €" + BOXP[t] + "</button>" +
          '<button class="pc" data-open="' + t + '"' + (x.boxes[t] < 1 ? " disabled" : "") + ">Openen</button></div>";
      });
      h += "</div>" + (x.pity ? '<p class="m">Gouden boxes sinds laatste skin: ' + x.pity + " / 7</p>" : "");
    } else if (tab === "fx") {
      h += '<p class="m">Effecten spelen af bij winst, level-up en het openen van boxes. Kies je actieve effect hieronder of in je Profiel.</p><div class="fgig">';
      Object.keys(FXL).filter(function (k) { return !FXL[k].s; }).forEach(function (k) { h += itemCard("fx", k, FXL[k]); });
      h += "</div>";
    } else if (tab === "frames") {
      h += '<p class="m">Kaders komen rond je avatar in de zijbalk en je profiel.</p><div class="fgig">';
      Object.keys(FRL).filter(function (k) { return k && !FRL[k].s; }).forEach(function (k) { h += itemCard("fr", k, FRL[k]); });
      h += "</div>";
    } else {
      var mo = new Date().toLocaleDateString("nl-NL", { month: "long" });
      h += '<p class="m">Seizoensitems zijn alleen te koop in hun eigen maanden. Wat je koopt blijft altijd van jou. Nu: <b>' + mo + "</b>.</p>" +
        '<p class="m">🎟️ Daarnaast levert het Seizoenspas elke maand een exclusieve skin.</p><div class="fgig">';
      var any = 0;
      Object.keys(FXL).filter(function (k) { return FXL[k].s; }).forEach(function (k) { any++; h += itemCard("fx", k, FXL[k], 1); });
      Object.keys(FRL).filter(function (k) { return k && FRL[k].s; }).forEach(function (k) { any++; h += itemCard("fr", k, FRL[k], 1); });
      h += "</div>";
    }
    h += "</div>";
    wrap.innerHTML = h;
    wrap.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { G.ui.shop = b.dataset.t; G.sigs.shop = ""; G.rShop(); }; });
    wrap.querySelectorAll("[data-buy]").forEach(function (b) { b.onclick = function () { var t = b.dataset.buy; buy(BOXP[t], BOXN[t], function () { giveBox(t, 1, true); setTimeout(function () { openBox(t); }, 100); }); }; });
    wrap.querySelectorAll("[data-open]").forEach(function (b) { b.onclick = function () { openBox(b.dataset.open); }; });
    wrap.querySelectorAll("[data-ib]").forEach(function (b) {
      b.onclick = function () {
        var p = b.dataset.ib.split(":"), kind = p[0], id = p[1], o = kind === "fx" ? FXL[id] : FRL[id];
        buy(o.p, o.n, function () { if (kind === "fx") { x.fxO.push(id); x.fx = id; fxPlay(id, 30); } else { x.frames.push(id); x.frame = id; } api.F("✨ " + o.n + " actief!"); });
      };
    });
    wrap.querySelectorAll("[data-eq]").forEach(function (b) {
      b.onclick = function () { var p = b.dataset.eq.split(":"); if (p[0] === "fx") { x.fx = p[1]; fxPlay(p[1], 24); } else x.frame = p[1]; save(); api.U("buy"); api.Q(); };
    });
  };
  function itemCard(kind, id, o, seasonal) {
    var x = X(), a = api.a, own = kind === "fx" ? x.fxO.indexOf(id) > -1 : x.frames.indexOf(id) > -1, act = kind === "fx" ? x.fx === id : x.frame === id, rc = RAR_C[o.r] || "#8aa0bd";
    var prev = kind === "fx" ? o.e : '<span class="fgfp fgf-' + (id || "none") + '"></span>';
    var btn;
    if (act) btn = '<button class="pc" disabled>✓ Actief</button>';
    else if (own) btn = '<button class="pb" data-eq="' + kind + ":" + id + '">Activeren</button>';
    else if (o.box) btn = '<button class="pn" disabled>🔒 Mystery Box</button>';
    else if (o.s && !seasonOk(o)) btn = '<button class="pn" disabled>🔒 ' + seasonLabel(o) + "</button>";
    else btn = '<button class="' + (a.coins >= o.p ? "pg" : "pn") + '" data-ib="' + kind + ":" + id + '"' + (a.coins < o.p ? " disabled" : "") + ">€" + o.p + "</button>";
    return '<div class="fgit" style="--rc:' + rc + '"><div class="fgip">' + prev + "</div><b>" + esc(o.n) + '</b><small class="m">' + (RAR_NL[o.r] || o.r) + (o.s ? " · " + seasonLabel(o) : "") + "</small>" + btn + "</div>";
  }
  G.lock = function (e) { if (/^b_/.test(e.id)) return "🔒 Alleen uit Gouden Mystery Boxes"; return ""; };
  G.lockBtn = function (r) { return /^b_/.test(r.id) ? "Mystery Box" : ""; };

  /* ============================================================
     RENDER: PROFIEL
     ============================================================ */
  G.rProf = function () {
    var el = $("fgProf"); if (!el) return;
    var x = X(), a = api.a;
    var s = JSON.stringify([!!($("fgProf3") && $("fgProf3").firstChild), x, a.name, a.level, a.xp, a.wins, a.losses, a.best, a.perfect, a.letters, a.qc, a.skin, a.owned.length, a.ach.length, a.seen.length, a.coins, a.fast, a.top, a.total]);
    if (!sig("prof", s) && el.firstChild) return;
    var lv = a.level, need = api.need(lv), pct = Math.min(100, a.xp / need * 100);
    var total = a.total || 0, wr = total ? Math.round(a.wins / total * 100) : 0;
    var titles = [];
    LVT.forEach(function (t) { if (lv >= t[0]) titles.push(["lv" + t[0], t[1]]); });
    (x.titles || []).forEach(function (t) { if (SPT[t]) titles.push([t, SPT[t]]); });
    var curT = x.title && titles.some(function (t) { return t[0] === x.title; }) ? x.title : titles[titles.length - 1][0];
    var xAch = x.ach.length;
    var html =
      '<div class="hero prof-h"><canvas class="av fgpav" width="90" height="105" aria-label="Jouw avatar"></canvas><div class="fgpi"><h2>' + esc(x.badge ? x.badge + " " : "") + esc(a.name) + '</h2><div class="fgtl">🏷️ ' + esc(G.title(lv)) + '</div>' +
      '<div class="fglv"><b>Level ' + lv + '</b><div class="bar"><div style="width:' + pct + '%"></div></div><small>' + a.xp + " / " + need + " XP · nog " + (need - a.xp) + " tot level " + (lv + 1) + "</small></div><small class=\"m\">Profielversie 22-12</small></div></div>" +
      '<div class="panel"><h2>📊 Extra statistieken</h2><div class="grid fgst">' +
      [["🎯", "Winst%", wr + "%"], ["🔤", "Letters", a.letters], ["🌍", "Topo raak", (x.topo && x.topo.hit) | 0], ["⚔️", "Duels gewonnen", x.duelsWon], ["👹", "Bazen verslagen", x.boss.kills], ["📦", "Boxes geopend", x.opened]].map(function (c) { return '<div class="card"><i class="ci">' + c[0] + "</i><small>" + c[1] + "</small><strong>" + c[2] + "</strong></div>"; }).join("") + "</div></div>" +
      '<div class="panel"><h2>🏅 Persoonlijke records</h2><div class="grid fgst">' +
      [["⚡", "Snelste winst", a.fast ? a.fast + "s" : "–"], ["💰", "Beste potje", a.top ? "€" + a.top : "–"], ["🔥", "Langste reeks", a.best || 0], ["📏", "Langste woord", x.rec.longest ? api.Ue(x.rec.longest) : "–"], ["⏱️", "Tijdmodus", (x.rec.time || 0) + " wrd"], ["🟣", "Expertmodus", (x.rec.expert || 0) + "/5"], ["👹", "Hoogste baas", x.rec.boss || "–"], ["💵", "Munten vandaag", "€" + (x.rec.dayCoinsD === today() ? x.rec.dayCoins : 0)]].map(function (c) { return '<div class="card"><i class="ci">' + c[0] + "</i><small>" + c[1] + "</small><strong>" + esc(c[2]) + "</strong></div>"; }).join("") + "</div></div>" +
      '<div class="panel"><h2>🎨 Avatar aanpassen</h2>' +
      '<p class="m">Achtergrond</p><div class="fgsw">' + BGS.map(function (b) { var ok = lv >= b[1]; return '<button class="fgsb' + (x.bg === b[0] ? " on" : "") + '" style="background:' + b[0] + '" data-bg="' + b[0] + '"' + (ok ? "" : " disabled") + ' aria-label="Achtergrond ' + b[0] + '" title="' + (ok ? "" : "Vanaf level " + b[1]) + '">' + (ok ? "" : "🔒") + "</button>"; }).join("") + "</div>" +
      '<p class="m">Naambadge</p><div class="chips fgbd">' + ['<button data-bd="" class="' + (!x.badge ? "on" : "") + '">Geen</button>'].concat(BADGES.map(function (b) { var ok = x.badges.indexOf(b) > -1; return '<button data-bd="' + b + '" class="' + (x.badge === b ? "on" : "") + '"' + (ok ? "" : " disabled") + ">" + (ok ? b : "🔒") + "</button>"; })).join("") + "</div>" +
      '<p class="m">Kader</p><div class="chips">' + x.frames.map(function (f) { return '<button data-fr="' + f + '" class="' + (x.frame === f ? "on" : "") + '">' + esc(FRL[f].n) + "</button>"; }).join("") + "</div>" +
      '<p class="m">Winst-effect</p><div class="chips">' + x.fxO.map(function (f) { return '<button data-fx="' + f + '" class="' + (x.fx === f ? "on" : "") + '">' + FXL[f].e + " " + esc(FXL[f].n) + "</button>"; }).join("") + "</div>" +
      '<p class="m">Gekozen titel</p><div class="chips">' + titles.map(function (t) { return '<button data-ti="' + t[0] + '" class="' + (curT === t[0] ? "on" : "") + '">' + esc(t[1]) + "</button>"; }).join("") + "</div>" +
      '' +
      '<p class="m">Skin</p><select id="fgSk" aria-label="Kies je skin" style="width:100%;padding:10px;font-size:16px">' + api.le.filter(function (k) { return a.owned.indexOf(k.id) > -1; }).map(function (k) { return '<option value="' + esc(k.id) + '"' + (a.skin === k.id ? " selected" : "") + ">" + esc(k.name) + " · " + esc(k.rar) + "</option>"; }).join("") + '</select>' +
      '<p class="m">Meer skins koop je in de <a href="#" data-go3="shop">Skinwinkel</a>.</p></div>' +
      '<div class="panel"><h2>🏆 Verzamelde prestaties <small class="m">' + (a.ach.length + xAch) + " behaald</small></h2>" +
      '<div class="fgbadges">' + a.ach.map(function (id) { var d = api.ACH.filter(function (z) { return z[0] === id; })[0]; return d ? '<span class="fgbg" title="' + esc(d[2]) + '">🏅 ' + esc(d[1]) + "</span>" : ""; }).join("") + X_ACH.filter(function (d) { return x.ach.indexOf(d.id) > -1; }).map(function (d) { return '<span class="fgbg" style="border-color:' + RAR_C[d.rar] + '" title="' + esc(d.d) + '">💎 ' + esc(d.n) + "</span>"; }).join("") + "</div></div>";
    var cut = html.indexOf('<div class="panel"><h2>📊 Extra statistieken'), cA = html.indexOf('<div class="panel"><h2>🎨 Avatar aanpassen'), cB = html.indexOf('<div class="panel"><h2>🏆 Verzamelde'),
      el2 = $("fgProf2"), el3 = $("fgProf3");
    el.innerHTML = html.slice(0, cut);          /* hero bovenaan de statistieken */
    if (el2) el2.innerHTML = html.slice(cut, cA) + html.slice(cB);
    if (el3) el3.innerHTML = html.slice(cA, cB).replace("🎨 Avatar aanpassen", "🎨 Profiel &amp; avatar aanpassen");
    el = document;
    var sk = $("fgSk");
    if (sk) sk.onchange = function () { if (api.a.owned.indexOf(sk.value) > -1) { api.a.skin = sk.value; save(); api.U("ok"); api.Q(); } };
    el.querySelectorAll("[data-bg]").forEach(function (b) { b.onclick = function () { x.bg = b.dataset.bg; save(); api.U("ok"); api.Q(); }; });
    el.querySelectorAll("[data-bd]").forEach(function (b) { b.onclick = function () { x.badge = b.dataset.bd; save(); api.U("ok"); api.Q(); }; });
    el.querySelectorAll("[data-fr]").forEach(function (b) { b.onclick = function () { x.frame = b.dataset.fr; save(); api.U("ok"); api.Q(); }; });
    el.querySelectorAll("[data-fx]").forEach(function (b) { b.onclick = function () { x.fx = b.dataset.fx; save(); fxPlay(x.fx, 20); api.Q(); }; });
    el.querySelectorAll("[data-ti]").forEach(function (b) { b.onclick = function () { x.title = b.dataset.ti; save(); api.U("ok"); api.Q(); }; });
    el.querySelectorAll("[data-go3]").forEach(function (b) { b.onclick = function (e) { e.preventDefault(); api.Ge(b.dataset.go3); }; });
  };

  /* ============================================================
     RENDER: HOME-AANVULLING
     ============================================================ */
  G.rHome = function () {
    var host = $("home"); if (!host) return;
    var x = X(), dl = dailyList();
    var s = JSON.stringify([x.d, x.boxes, api.a.level]);
    var w = $("fgHome");
    if (!w) { w = document.createElement("div"); w.id = "fgHome"; w.className = "panel"; var after = $("ev") && $("ev").parentNode; if (after && after.parentNode) after.parentNode.insertBefore(w, after.nextSibling); else host.appendChild(w); }
    if (!sig("home", s) && w.firstChild) return;
    var open = x.boxes.b + x.boxes.s + x.boxes.g;
    w.innerHTML = '<h2>📆 Dagopdrachten <small class="m">' + x.d.c.length + "/3 geclaimd</small></h2>" + dl.map(function (c) { var v = Math.min(c.n, pval(x.d, c)); return '<div class="it' + (x.d.c.indexOf(c.id) > -1 ? " done" : "") + '"><div><strong>' + esc(c.t) + '</strong><div class="bar"><div style="width:' + v / c.n * 100 + '%"></div></div></div><span class="m">' + v + "/" + c.n + "</span></div>"; }).join("") +
      '<button class="pp" data-go4="ach">🎯 Alle uitdagingen</button> ' + (open ? '<button class="pg" data-go4="shop">📦 ' + open + " box" + (open > 1 ? "es" : "") + " openen</button>" : "");
    w.querySelectorAll("[data-go4]").forEach(function (b) { b.onclick = function () { if (b.dataset.go4 === "shop") G.ui.shop = "boxes"; api.Ge(b.dataset.go4); }; });
  };

  /* ============================================================
     REFRESH (elke Q())
     ============================================================ */
  G.post = function (p) {
    try {
      if (p === "shop") G.rShop(); else if (p === "ach") G.rAch(); else if (p === "home") G.rHome(); else if (p === "mode") G.rMode(); else if (p === "stats" || p === "set") G.rProf(); else if (p === "topo") { if (G.rTopo) G.rTopo(); }
    } catch (e) { try { console.warn("FGx.post", p, e); } catch (z) {} }
  };
  G.refresh = function () {
    try {
      var x = X(), a = api.a;
      document.querySelectorAll(".av").forEach(function (c) { var cl = "av" + (c.classList.contains("fgpav") ? " fgpav" : "") + (x.frame ? " fgf-" + x.frame : ""); if (c.className !== cl) c.className = cl; });
      var pn = $("pn"); if (pn && x.badge) pn.textContent = x.badge + " " + a.name;
      var open = x.boxes.b + x.boxes.s + x.boxes.g, claim = false;
      dailyList().forEach(function (c) { if (x.d.c.indexOf(c.id) < 0 && pval(x.d, c) >= c.n) claim = true; });
      weeklyList().forEach(function (c) { if (x.w.c.indexOf(c.id) < 0 && pval(x.w, c) >= c.n) claim = true; });
      document.querySelectorAll("[data-p=ach]").forEach(function (b) { if (claim) b.classList.add("nd"); });
      document.querySelectorAll("[data-p=shop]").forEach(function (b) { if (open > 0) b.classList.add("nd"); });
      lbBase();
    } catch (e) {}
  };

  /* ============================================================
     RANGLIJSTEN
     ============================================================ */
  function score() { var a = api.a; return Math.max(0, a.wins * 100 + a.best * 50 + a.level * 25 - (a.pen || 0)); }
  function lbBase() {
    var x = X(), s = score(), b = x.base;
    if (b.dd !== today()) { b.dd = today(); b.dp = s; }
    if (b.wd !== monday()) { b.wd = monday(); b.wp = s; }
    if (s < b.dp) b.dp = s; if (s < b.wp) b.wp = s;
    return { dag: Math.max(0, s - b.dp), week: Math.max(0, s - b.wp) };
  }
  G.lbx = function () {
    if (!G.dbReady) return {};
    try { var p = lbBase(), a = api.a, o = { wins: a.wins | 0, beste_reeks: a.best | 0, dag: today(), dag_punten: p.dag | 0, week: monday(), week_punten: p.week | 0 }, tb = G.dbTopo ? { topo_best: Math.min(10000, Math.max(0, ((a.x2 && a.x2.topo && a.x2.topo.bestPts) | 0))) } : {}; for (var kk in tb) o[kk] = tb[kk]; return o; } catch (e) { return {}; }
  };
  function topoBest() { var a = api.a; return Math.min(10000, Math.max(0, (a && a.x2 && a.x2.topo && a.x2.topo.bestPts) | 0)); }
  function probeTopo(cb) {
    if (!window.FX || !FX.get || G.tpBusy) return; G.tpBusy = 1;
    FX.get("leaderboard?select=topo_best&limit=1").then(function () { G.dbTopo = true; G.topoErr = ""; })
      .catch(function (e) { G.dbTopo = false; G.topoErr = String(e && e.message || e); })
      .then(function () {
        G.tpBusy = 0;
        if (G.dbTopo && topoBest() > 0 && FX.push) {
          var pr; try { pr = FX.push(); } catch (e) { pr = Promise.reject(e); }
          Promise.resolve(pr).then(function () { G.pushErr = ""; }, function (e) { G.pushErr = String(e && e.message || e); })
            .then(function () { delete lbCache.topo; G.sigs.lb = ""; if (api.page() === "lb") G.rLb(); if (cb) cb(); });
        } else if (cb) cb();
      });
  }
  G.topoSync = function () { probeTopo(function () { delete lbCache.topo; }); };
  setInterval(function () { if (!document.hidden && G.dbTopo !== true && window.FX) probeTopo(); }, 45000);
  function probeDb() {
    if (!window.FX || !FX.get) return;
    FX.get("leaderboard?select=wins,beste_reeks,dag,dag_punten,week,week_punten&limit=1").then(function () { G.dbReady = true; G.dbErr = ""; }).catch(function (e) { G.dbReady = false; G.dbErr = String(e && e.message || e); });
    probeTopo();
  }
  var LBTABS = [["dag", "📅 Vandaag"], ["week", "🗓️ Week"], ["", "🌍 Maand / Alles"], ["wins", "🏆 Overwinningen"], ["level", "⭐ Levels"], ["reeks", "🔥 Reeksen"], ["topo", "🌍 Topo"]];
  function lbQuery(t) {
    var sel = "leaderboard?select=" + (G.dbReady ? "id,naam,woorden,level,wins,beste_reeks,dag_punten,week_punten" + (G.dbTopo ? ",topo_best" : "") : "id,naam,woorden,level") + "&limit=30&";
    if (t === "dag") return sel + "dag=eq." + today() + "&order=dag_punten.desc,bijgewerkt.asc";
    if (t === "week") return sel + "week=eq." + monday() + "&order=week_punten.desc,bijgewerkt.asc";
    if (t === "topo") return sel + "topo_best=gt.0&order=topo_best.desc,bijgewerkt.asc";
    if (t === "wins") return sel + "order=wins.desc,bijgewerkt.asc";
    if (t === "reeks") return sel + "order=beste_reeks.desc,bijgewerkt.asc";
    return sel + "order=level.desc,woorden.desc";
  }
  var lbCache = {}, lbBusy = 0;
  function lbFetch(t, force) {
    var c = lbCache[t];
    if (lbBusy || (c && !force && Date.now() - c.t < 15000)) return;
    lbBusy = 1;
    var q = lbQuery(t);
    if ((t !== "level" && !G.dbReady) || (t === "topo" && !G.dbTopo)) { lbCache[t] = { t: Date.now() - 12000, err: "db", rows: [] }; lbBusy = 0; if (t === "topo") probeTopo(function () { delete lbCache.topo; G.sigs.lb = ""; if (api.page() === "lb") G.rLb(); }); return; }
    FX.get(q).then(function (rows) { lbCache[t] = { t: Date.now(), rows: rows || [] }; }).catch(function (e) { lbCache[t] = { t: Date.now(), err: String(e.message || e), rows: [] }; }).then(function () { lbBusy = 0; G.sigs.lb = ""; if (api.page() === "lb") G.rLb(); });
  }
  G.rLb = function () {
    var host = $("lbl"); if (!host) return;
    var t = G.ui.lb;
    var tabs = '<div class="fgtabs fglb">' + LBTABS.map(function (b) { return '<button data-lt="' + b[0] + '" class="' + ((t || "") === b[0] ? "on" : "") + '">' + b[1] + "</button>"; }).join("") + "</div>";
    var old = host.querySelector(".fglb");
    if (t) {
      lbFetch(t);
      var c = lbCache[t], me = FX.uid && FX.uid(), body;
      if (!c) body = '<p class="lbn">Laden…</p>';
      else if (c.err === "db" || (c.err && /column|schema|400|42703|PGRST/i.test(c.err))) body = '<p class="lbn">📴 Deze lijst werkt zodra <b>supabase_v2.sql</b> is uitgevoerd in Supabase (SQL Editor).<br><small>Melding: ' + esc((t === "topo" ? G.topoErr : G.dbErr) || c.err || "nog niet gecontroleerd") + '</small></p>';
      else if (c.err) body = '<p class="lbn">⚠️ Ranglijst niet bereikbaar.<br><small>' + esc(c.err) + "</small></p>";
      else if (!c.rows.length) body = '<p class="lbn">Nog niemand in deze lijst. Wees de eerste! 🚀' + (t === "topo" && topoBest() > 0 ? "<br><small>Jouw beste: " + topoBest().toLocaleString("nl-NL") + " punten. " + (!(FX.nm && FX.nm()) ? "Kies eerst een naam (Instellingen of Profiel) om op de lijst te komen." : G.pushErr ? "Versturen mislukt: " + esc(G.pushErr) : "Wordt verstuurd, even wachten en opnieuw openen…") + "</small>" : "") + "</p>";
      else {
        var key = { dag: "dag_punten", week: "week_punten", wins: "wins", reeks: "beste_reeks", level: "level", topo: "topo_best" }[t], lab = { dag: "punten", week: "punten", wins: "winst", reeks: "op rij", level: "level", topo: "punten" }[t], top = Math.max(1, c.rows[0][key] | 0);
        body = '<div class="lrows">' + c.rows.map(function (r, i) {
          var nm = String(r.naam || "?"), h = 0; for (var k = 0; k < nm.length; k++) h = (h * 31 + nm.charCodeAt(k)) % 360;
          var v = r[key] | 0;
          return '<div class="lrow' + (r.id === me ? " is" : "") + '"><i class="rk">' + (i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1) + '</i><span class="lav" style="--h:' + h + '">' + esc((nm.trim()[0] || "?").toUpperCase()) + '</span><div class="lnm"><b>' + esc(nm) + "</b>" + (r.id === me ? '<span class="you">Jij</span>' : "") + (t === "level" ? "" : '<div class="lmb"><u style="width:' + Math.max(2, Math.round(v / top * 100)) + '%"></u></div>') + '</div><strong class="lsc2">' + v.toLocaleString("nl-NL") + "<small>" + lab + "</small></strong></div>";
        }).join("") + "</div>";
      }
      host.innerHTML = '<h2 class="lbt">🏆 Ranglijst</h2>' + tabs + body + (t === "topo" ? '<p class="lbn">ℹ️ Beste Topo-ronde (max. 10.000 punten).</p>' : "") + (t === "dag" || t === "week" ? '<p class="lbn">ℹ️ Punten van vandaag / deze week: wat je hebt verdiend sinds het begin van de ' + (t === "dag" ? "dag" : "week") + ".</p>" : "");
    } else if (!old) {
      var h2 = host.querySelector("h2.lbt");
      var d = document.createElement("div"); d.innerHTML = tabs;
      if (h2) h2.insertAdjacentElement("afterend", d.firstChild); else host.insertBefore(d.firstChild, host.firstChild);
    }
    host.querySelectorAll(".fglb button").forEach(function (b) { b.onclick = function () { G.ui.lb = b.dataset.lt || null; G.sigs.lb = ""; if (api.page() === "lb") api.Q(); }; });
  };

  /* ============================================================
     MULTIPLAYER: berichtcontrole, revanche, beurt-indicator, reconnect
     ============================================================ */
  var ALLOWED = ["hello", "hello-ack", "full", "ping", "pong", "emo", "req", "sync", "guess", "nextround", "matchend", "quit", "kick", "rematch"];
  var bucket = { t: Date.now(), n: 40 };
  function isInt(v, lo, hi) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v && v >= lo && v <= hi; }
  function str(v, max) { return typeof v === "string" && v.length <= max; }
  G.safe = function (p) {
    try {
      if (!p || typeof p !== "object" || Array.isArray(p) || typeof p.type !== "string" || ALLOWED.indexOf(p.type) < 0) return null;
      var now = Date.now(); bucket.n = Math.min(40, bucket.n + (now - bucket.t) / 1000 * 40); bucket.t = now;
      if (bucket.n < 1) return null; bucket.n--;
      var t = p.type, j = api && api.j, c = api && api.c;
      if (p.id != null && !str(p.id, 48)) return null;
      if (p.name != null && !str(p.name, 40)) return null;
      if (p.uid != null && p.uid !== null && !str(p.uid, 64)) return null;
      if (p.to != null && !str(p.to, 48)) return null;
      if (p.ix != null && !(p.ix === 0 || p.ix === 1)) return null;
      if (t === "guess") { if (!(typeof p.letter === "string" && /^[a-z]$/.test(p.letter))) return null; }
      if (t === "emo") { if (!str(p.e, 8)) return null; }
      if ((t === "ping" || t === "pong") && p.t != null && typeof p.t !== "number") return null;
      if (t === "sync") {
        if (j && j.on && j.myIdx === p.k) return null; /* alleen de woordkiezer mag syncen; als dat ikzelf ben is het bericht vals */
        if (!(typeof p.w === "string" && /^[a-z_]{0,24}$/.test(p.w))) return null;
        if (p.g != null && !(Array.isArray(p.g) && p.g.length <= 26 && p.g.every(function (l) { return typeof l === "string" && /^[a-z]$/.test(l); }))) return null;
        if (p.fl != null && !isInt(p.fl, 0, 6)) return null;
        if (p.end != null && !isInt(p.end, 0, 2)) return null;
        if (p.t != null && !isInt(p.t, 0, 60)) return null;
        if (!(Array.isArray(p.s) && p.s.length === 2 && isInt(p.s[0], 0, 10) && isInt(p.s[1], 0, 10))) return null;
        if (p.n != null && !isInt(p.n, 0, 10)) return null;
        if (!(p.k === 0 || p.k === 1)) return null;
        if (p.h != null && !str(p.h, 60)) return null;
        if (p.msg != null && !str(p.msg, 300)) return null;
        if (p.h && zfBad(p.h)) p.h = "";
      }
      if (t === "nextround") {
        if (!(Array.isArray(p.s) && p.s.length === 2 && isInt(p.s[0], 0, 10) && isInt(p.s[1], 0, 10))) return null;
        if (!isInt(p.n, 0, 10) || !(p.k === 0 || p.k === 1)) return null;
      }
      if ((t === "sync" || t === "nextround") && Date.now() - (G.rmAt || 0) < 2500 && (p.n | 0) >= 10) return null; /* oud bericht van vlak voor de revanche */
      return p;
    } catch (e) { return null; }
  };

  /* revanche + eigen berichten; true = afgehandeld */
  G.rm = { me: 0, peer: 0 };
  G.pre = function (e) {
    if (e.type === "rematch") {
      var j = api.j, c = api.c;
      if (j.on && c.end && c.n > 9) { G.rm.peer = 1; if (G.rm.me) rmStart(); else { api.F("🔁 " + (j.peerName || "Je tegenstander") + " wil revanche!"); } }
      return true;
    }
    return false;
  };
  function rmStart() {
    G.rm = { me: 0, peer: 0 }; G.rmAt = Date.now(); G.rmN = (G.rmN | 0) + 1;
    try { api.rematch(); api.F("⚔️ Revanche gestart!"); } catch (e) {}
  }
  function rmClick() {
    var j = api.j, c = api.c;
    if (!j.on || !(c.end && c.n > 9)) return;
    G.rm.me = 1; api.on({ type: "rematch", id: j.myId });
    if (G.rm.peer) rmStart();
  }

  function turnInfo() {
    var j = api.j, c = api.c; if (!c || !c.on) return null;
    var names = [api.nameOf(0), api.nameOf(1)];
    var online = !!j.on, me = online ? j.myIdx : -1, holder = c.k, guesser = 1 - c.k;
    if (c.end && c.n > 9) {
      var s = c.s || [0, 0];
      if (online) { var w = s[me] > s[1 - me] ? "🏆 Jij hebt het duel gewonnen!" : s[me] < s[1 - me] ? "😅 " + names[1 - me] + " wint het duel" : "🤝 Gelijkspel"; return { cls: "end", t: w + " (" + s[me] + " – " + s[1 - me] + ")" }; }
      return { cls: "end", t: "🏁 Duel afgelopen: " + s[0] + " – " + s[1] };
    }
    if (c.end) return { cls: "end", t: "🏁 Ronde klaar. Volgende ronde…" };
    if (!c.w) return online ? (me === holder ? { cls: "me", t: "✍️ Jij bent aan de beurt: kies een geheim woord" } : { cls: "wait", t: "⏳ " + names[holder] + " kiest een woord…" }) : { cls: "me", t: "✍️ " + names[holder] + " kiest een woord" };
    if (online) return me === guesser ? { cls: "me", t: "🎯 Jij bent aan de beurt: raad het woord!" } : { cls: "wait", t: "👀 " + names[guesser] + " raadt jouw woord" };
    return { cls: "me", t: "🎯 " + names[guesser] + " raadt het woord" };
  }
  function mpTick() {
    try {
      var bar = $("zbar"); if (!bar) return;
      var j = api.j, c = api.c, tb = $("fgTurn");
      if (!tb) { tb = document.createElement("div"); tb.id = "fgTurn"; tb.setAttribute("role", "status"); tb.setAttribute("aria-live", "polite"); bar.insertBefore(tb, bar.firstChild); }
      var ti = turnInfo();
      if (!ti || bar.hidden) { tb.hidden = true; } else {
        tb.hidden = false; var txt = ti.t + (G.rc && j.on && !(j.subOk && Date.now() - (j.last || 0) < 12000) ? "  · 🔄 opnieuw verbinden (poging " + G.rc + ")" : "");
        if (tb.textContent !== txt) tb.textContent = txt; var cls = "fgturn " + ti.cls; if (tb.className !== cls) tb.className = cls;
      }
      var rb = $("fgRm");
      if (!rb) { rb = document.createElement("button"); rb.id = "fgRm"; rb.className = "pp zsm"; rb.type = "button"; rb.hidden = true; rb.onclick = rmClick; bar.appendChild(rb); }
      var show = j.on && c.end && c.n > 9;
      rb.hidden = !show; if (show) { var t = G.rm.peer ? "🔁 Revanche accepteren" : G.rm.me ? "⏳ Wachten op tegenstander…" : "🔁 Revanche vragen"; if (rb.textContent !== t) rb.textContent = t; rb.disabled = !!G.rm.me && !G.rm.peer; } else if (G.rm.me || G.rm.peer) { if (!j.on || !(c.end && c.n > 9)) G.rm = { me: 0, peer: 0 }; }
      /* auto-reconnect */
      var now = Date.now();
      if (j.on && j.started && j.code && j.sb) {
        var stale = (now - (j.last || now)) > 20000, ok = j.subOk && !stale;
        if (ok) G.rc = 0; else if (now - (G.rcT || 0) > 12000 && !document.hidden && navigator.onLine !== false) { G.rcT = now; G.rc = (G.rc || 0) + 1; api.reconnect(); }
      } else G.rc = 0;
    } catch (e) {}
  }

  /* ============================================================
     VRIENDEN, LOBBY & UITDAGINGEN
     ============================================================ */
  function myName() { try { return api.yn(); } catch (e) { return ""; } }
  function sbClient() {
    if (G.sb) return Promise.resolve(G.sb);
    return Promise.resolve().then(function () { return window.supabase || api.Oa(); }).then(function (lib) {
      if (!lib) return null;
      return G.sb || (G.sb = lib.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 10 } } }));
    }).catch(function () { return null; });
  }
  function myUid() { try { return FX.uid() || ""; } catch (e) { return ""; } }
  function ensureUid() { return Promise.resolve(FX.sess ? FX.sess() : 0).catch(function () {}).then(myUid); }

  function codeOk(c) { return typeof c === "string" && /^[A-Z0-9]{4,6}$/.test(c); }
  var lastInv = {};
  function inviteJoin() {
    if (G.inv || G.invBusy) return;
    G.invBusy = 1;
    Promise.all([sbClient(), ensureUid()]).then(function (r) {
      var sb = r[0], uid = r[1]; if (!sb || !uid) return;
      var ch = sb.channel("fg-inv-" + uid, { config: { broadcast: { self: false } } });
      ch.on("broadcast", { event: "inv" }, function (m) { onInvite(m && m.payload); });
      ch.subscribe(); G.inv = ch;
    }).catch(function () {}).then(function () { G.invBusy = 0; });
  }
  function onInvite(p) {
    try {
      if (!p || typeof p !== "object" || !codeOk(p.code) || !str(p.name, 40) || !str(p.from, 64)) return;
      var now = Date.now(); if (lastInv[p.from] && now - lastInv[p.from] < 30000) return; lastInv[p.from] = now;
      var x = X(), fr = x.friends.filter(function (f) { return f.u === p.from; })[0];
      if (!fr) return; /* alleen uitnodigingen van vrienden */
      if (api.j.on) return;
      showInvite(zfMask(p.name.slice(0, 16)), p.code);
    } catch (e) {}
  }
  function showInvite(name, code) {
    var old = $("fgInv"); if (old) old.remove();
    var b = document.createElement("div"); b.id = "fgInv"; b.className = "fginv"; b.setAttribute("role", "alertdialog");
    b.innerHTML = "<b>⚔️ " + esc(name) + " daagt je uit!</b><p class='m'>Kamercode " + esc(code) + '</p><div><button class="pc" id="fgInvY">Accepteren</button> <button class="pn" id="fgInvN">Negeren</button></div>';
    document.body.appendChild(b); try { api.U("ach"); navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {}
    var t = setTimeout(function () { b.remove(); }, 60000);
    $("fgInvN").onclick = function () { clearTimeout(t); b.remove(); };
    $("fgInvY").onclick = function () { clearTimeout(t); b.remove(); joinRoom(code); };
  }
  function joinRoom(code) {
    api.Ge("duel"); $("zmonline").click(); $("zroom").value = code; $("zconnect").click();
  }
  function newCode() { var c, i = 0; do { c = ""; for (i = 0; i < 5; i++) c += "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[ri(0, 31)]; } while (zfBad(c)); return c; }
  function challenge(f) {
    var now = Date.now(); if (G.lastCh && now - G.lastCh < 8000) { api.F("Even wachten voor je opnieuw uitdaagt."); return; } G.lastCh = now;
    if (api.j.on) { api.F("Je zit al in een duel."); return; }
    var code = newCode();
    api.Ge("duel"); $("zmonline").click(); $("zroom").value = code; $("zconnect").click();
    Promise.all([sbClient(), ensureUid()]).then(function (r) {
      var sb = r[0], uid = r[1]; if (!sb || !uid) { api.F("Kon de uitnodiging niet versturen (geen verbinding)."); return; }
      var ch = sb.channel("fg-inv-" + f.u, { config: { broadcast: { self: false, ack: false } } });
      ch.subscribe(function (st) {
        if (st === "SUBSCRIBED") {
          ch.send({ type: "broadcast", event: "inv", payload: { code: code, name: myName().slice(0, 16), from: uid } });
          api.F("📨 Uitdaging verstuurd naar " + f.n + ". Wacht in de kamer…");
          setTimeout(function () { try { ch.unsubscribe(); } catch (e) {} }, 2500);
        }
      });
    });
  }
  function lobbyJoin() {
    if (G.lob || G.lobBusy) return; G.lobBusy = 1;
    Promise.all([sbClient(), ensureUid()]).then(function (r) {
      var sb = r[0], uid = r[1], nm = myName(); if (!sb || !uid || !nm) return;
      var ch = sb.channel("fg-lobby", { config: { presence: { key: uid } } });
      ch.on("presence", { event: "sync" }, function () { try { G.pres = ch.presenceState(); G.sigs.lobby = ""; } catch (e) {} });
      ch.subscribe(function (st) { if (st === "SUBSCRIBED") { try { Promise.resolve(ch.track({ n: nm.slice(0, 16), u: uid, b: api.j.on ? 1 : 0 })).catch(function () {}); } catch (e) {} G.lobBusy1 = api.j.on ? 1 : 0; } });
      G.lob = ch;
    }).catch(function () {}).then(function () { G.lobBusy = 0; });
  }
  function lobbyLeave() { if (G.lob) { try { G.lob.untrack(); G.lob.unsubscribe(); } catch (e) {} G.lob = null; G.pres = {}; G.sigs.lobby = ""; } }
  function presList() {
    var out = [], p = G.pres || {};
    Object.keys(p).forEach(function (k) { var m = (p[k] || [])[0]; if (m && typeof m.n === "string" && typeof m.u === "string") out.push({ u: m.u, n: zfMask(m.n.slice(0, 16)), b: m.b ? 1 : 0 }); });
    return out;
  }
  function addFriend(u, n) {
    var x = X(); if (!u || u === myUid()) return false;
    if (x.friends.some(function (f) { return f.u === u; })) { api.F("Al in je vriendenlijst."); return false; }
    if (x.friends.length >= 30) { api.F("Je vriendenlijst is vol (30)."); return false; }
    x.friends.push({ u: String(u).slice(0, 64), n: String(n).slice(0, 16) }); save(); check(); inviteJoin(); G.sigs.lobby = ""; api.F("👥 " + n + " toegevoegd!"); return true;
  }
  function lookupFriend(name) {
    name = String(name || "").trim().replace(/\s+/g, " ");
    if (!/^[\p{L}\p{N} ._-]{2,16}$/u.test(name)) { api.F("Gebruik 2 tot 16 letters of cijfers."); return; }
    if (zfBad(name)) { api.F("Deze naam mag niet gebruikt worden."); return; }
    FX.get("leaderboard?select=id,naam&limit=2&naam=ilike." + encodeURIComponent(name.replace(/[\\%_]/g, "\\$&"))).then(function (rows) {
      if (!rows || !rows.length) { api.F("Speler '" + name + "' niet gevonden op de ranglijst."); return; }
      addFriend(rows[0].id, rows[0].naam); api.Q();
    }).catch(function () { api.F("Zoeken mislukt. Probeer het later."); });
  }
  G.noteOpponent = function () {
    try {
      var j = api.j, x = X(); if (!j.on || !j.peerUid || !j.peerName) return;
      var u = String(j.peerUid).slice(0, 64), n = j.peerName.slice(0, 16);
      x.recent = x.recent.filter(function (r) { return r.u !== u; }); x.recent.unshift({ u: u, n: n, t: Date.now() }); x.recent.length = Math.min(x.recent.length, 8); save();
    } catch (e) {}
  };
  function lobbyRender() {
    var host = $("zonline"); if (!host) return;
    var w = $("fgLobby");
    if (!w) { w = document.createElement("div"); w.id = "fgLobby"; var anchor = $("zcodecard"); host.insertBefore(w, anchor || host.lastElementChild); }
    var x = X(), pl = presList(), me = myUid();
    var s = JSON.stringify([x.friends, x.recent, pl, me, G.lobErr, !!api.j.code]);
    if (!sig("lobby", s)) return;
    var online = {}; pl.forEach(function (p) { online[p.u] = p; });
    var h = '<section class="zo-card fgl"><div class="zo-ch"><div class="zo-ic">👥</div><div><h4>Vrienden</h4><p>Daag een vriend uit, die krijgt direct een melding.</p></div></div>';
    if (x.friends.length) {
      h += '<div class="fgfl">' + x.friends.map(function (f) { var o = online[f.u]; return '<div class="it"><span><i class="fgdot ' + (o ? (o.b ? "busy" : "on") : "") + '"></i> <strong>' + esc(zfMask(f.n)) + '</strong> <small class="m">' + (o ? (o.b ? "in een duel" : "online") : "offline") + '</small></span><span><button class="pp zsm" data-ch="' + esc(f.u) + '">⚔️ Daag uit</button> <button class="pn zsm" data-rm="' + esc(f.u) + '" aria-label="Verwijder vriend">✕</button></span></div>'; }).join("") + "</div>";
    } else h += '<p class="m">Nog geen vrienden. Voeg iemand toe met de naam van de ranglijst.</p>';
    h += '<div class="zo-row"><input class="zi" id="fgFn" maxlength="16" placeholder="Naam van vriend(in)" aria-label="Naam van vriend" autocomplete="off" style="width:min(100%,200px);padding:10px;font-size:15px"><button class="pn zsm" id="fgFa">➕ Toevoegen</button></div></section>';
    var others = pl.filter(function (p) { return p.u !== me && !x.friends.some(function (f) { return f.u === p.u; }); }).slice(0, 8);
    h += '<section class="zo-card fgl"><div class="zo-ch"><div class="zo-ic">🟢</div><div><h4>Lobby</h4><p>' + (G.lob ? "Spelers die nu in de lobby zijn." : "Verbinden met de lobby…") + '</p></div></div>';
    h += others.length ? '<div class="fgfl">' + others.map(function (p) { return '<div class="it"><span><i class="fgdot ' + (p.b ? "busy" : "on") + '"></i> <strong>' + esc(p.n) + '</strong></span><span><button class="pn zsm" data-af="' + esc(p.u) + '" data-an="' + esc(p.n) + '">➕ Vriend</button></span></div>'; }).join("") + "</div>" : '<p class="m">Er is nu niemand anders in de lobby.</p>';
    var rec = x.recent.filter(function (r) { return !x.friends.some(function (f) { return f.u === r.u; }); }).slice(0, 4);
    if (rec.length) h += '<p class="m">Recente tegenstanders</p><div class="fgfl">' + rec.map(function (r) { return '<div class="it"><span><strong>' + esc(zfMask(r.n)) + '</strong></span><button class="pn zsm" data-af="' + esc(r.u) + '" data-an="' + esc(r.n) + '">➕ Vriend</button></div>'; }).join("") + "</div>";
    h += "</section>";
    w.innerHTML = h;
    w.querySelectorAll("[data-ch]").forEach(function (b) { b.onclick = function () { var f = X().friends.filter(function (z) { return z.u === b.dataset.ch; })[0]; if (f) challenge(f); }; });
    w.querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { var xx = X(); xx.friends = xx.friends.filter(function (z) { return z.u !== b.dataset.rm; }); save(); G.sigs.lobby = ""; lobbyRender(); }; });
    w.querySelectorAll("[data-af]").forEach(function (b) { b.onclick = function () { if (addFriend(b.dataset.af, b.dataset.an)) lobbyRender(); }; });
    var fa = $("fgFa"), fn = $("fgFn");
    if (fa) { fa.onclick = function () { lookupFriend(fn.value); fn.value = ""; }; fn.onkeydown = function (e) { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); fa.click(); } }; }
  }
  function lobbyTick() {
    try {
      var inDuel = api.page() === "duel", onl = $("zonline") && !$("zonline").hidden;
      if (inDuel && onl) { lobbyJoin(); lobbyRender(); } else if (G.lob) lobbyLeave();
      if (G.lob && G.lob.state === "joined") { var b = api.j.on ? 1 : 0; if (G.lobBusy1 !== b) { G.lobBusy1 = b; try { Promise.resolve(G.lob.track({ n: myName().slice(0, 16), u: myUid(), b: b })).catch(function () {}); } catch (e) {} } }
      if (api.j.on && api.j.started) G.noteOpponent();
      if (X().friends.length) inviteJoin();
    } catch (e) {}
  }

  /* ============================================================
     CSS
     ============================================================ */
  var CSS = "" +
    ".fgmg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:12px;margin-bottom:16px}" +
    ".fgmc{display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:18px;background:linear-gradient(160deg,#274a78,#1a2a4a);border:1px solid #ffffff1f;box-shadow:0 5px #0005;transition:.2s}" +
    ".fgmc:hover{transform:translateY(-3px);border-color:#00e5bd88}.fgmc i{font:34px system-ui;font-style:normal}.fgmc b{font-size:17px}.fgmc p{margin:0;color:var(--m);font-size:14px;flex:1}.fgmc small{color:var(--g);font-weight:700}" +
    ".md-h{background:linear-gradient(120deg,#5a2a7a,#2a4a8a 60%,#14606a)}.prof-h{justify-content:flex-start}" +
    "#fgRun{position:sticky;top:6px;z-index:30;margin:0 0 12px;padding:10px 14px;border-radius:16px;background:linear-gradient(120deg,#3b2a78e6,#1a4a6ae6);border:1px solid #a477ff88;backdrop-filter:blur(8px);box-shadow:0 8px 24px #0006}" +
    "#fgRun[hidden]{display:none}.fgr1{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-weight:700}.fgr1 b{flex:1;min-width:120px}.fgr1 span{background:#0b1424aa;padding:4px 10px;border-radius:99px;font-size:14px}" +
    ".fgbhp{height:10px;border-radius:99px;background:#0b1424;margin-top:8px;overflow:hidden}.fgbhp u{display:block;height:100%;background:linear-gradient(90deg,#ff6075,#ffbd50);transition:width .5s}" +
    ".fgtabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px;padding:4px;background:#0b1424;border-radius:16px;border:1px solid var(--bd,#ffffff1f)}" +
    ".fgtabs button{flex:1 1 auto;padding:10px 12px;border-radius:12px;background:transparent;color:#b5c5da;box-shadow:none;font-weight:700;white-space:nowrap}" +
    ".fgtabs button.on{background:linear-gradient(90deg,#00e5bd33,#438cff22);color:var(--c);box-shadow:inset 0 -2px var(--c)}.fglb{overflow-x:auto;flex-wrap:nowrap}" +
    ".fgbxg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px}" +
    ".fgbc{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;padding:16px;border-radius:18px;background:linear-gradient(160deg,#ffffff14,#ffffff05),#15223b;border:2px solid var(--bc);box-shadow:0 0 22px -8px var(--bc)}" +
    ".fgbi{font-size:54px;filter:drop-shadow(0 0 12px var(--bc));animation:fgfl 3s ease-in-out infinite}@keyframes fgfl{50%{transform:translateY(-6px) rotate(-4deg)}}.fgbn b{color:var(--g)}.fgbc button{width:100%}" +
    ".fgig{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:10px}" +
    ".fgit{display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;padding:12px;border-radius:16px;background:#243852;border:2px solid var(--rc);box-shadow:0 0 16px -8px var(--rc)}.fgit button{width:100%;padding:9px 4px;font-size:13px}.fgip{font-size:40px;min-height:50px;display:grid;place-items:center}" +
    ".fgfp{display:block;width:46px;height:46px;border-radius:12px;background:#e5edf8}" +
    ".fgov{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:#050a14d9;backdrop-filter:blur(6px);animation:fgin .25s}@keyframes fgin{from{opacity:0}}" +
    ".fgbx{display:flex;flex-direction:column;align-items:center;gap:16px;padding:26px;max-width:min(92vw,380px);text-align:center}.fgbox{font-size:96px;filter:drop-shadow(0 0 30px var(--bc))}.fgbox.shake{animation:fgsh .5s infinite}" +
    "@keyframes fgsh{0%,100%{transform:rotate(0)}20%{transform:rotate(-12deg) scale(1.05)}40%{transform:rotate(12deg) scale(1.1)}60%{transform:rotate(-8deg)}80%{transform:rotate(8deg)}}" +
    ".fgrev{padding:22px 26px;border-radius:22px;background:linear-gradient(160deg,#1f3150,#172640);border:2px solid var(--bc);box-shadow:0 0 60px -8px var(--bc);animation:fgpop .5s cubic-bezier(.2,1.5,.4,1)}@keyframes fgpop{from{transform:scale(.3);opacity:0}}" +
    ".fgri{font-size:64px}.fgrr{color:var(--bc);font-weight:900;letter-spacing:.14em;text-transform:uppercase;font-size:13px;margin:4px 0}.fgrt{font-size:20px;font-weight:800}" +
    ".fgrar{font-size:10px;padding:2px 8px;border-radius:99px;font-weight:800;vertical-align:2px;margin-left:4px}.fgac{border-left:4px solid var(--rc)}" +
    ".fgturn{margin:0 0 10px;padding:10px 14px;border-radius:14px;font-weight:800;text-align:center;width:100%;border:1px solid #ffffff22;background:#243852}" +
    ".fgturn.me{background:linear-gradient(90deg,#00e5bd33,#438cff33);border-color:#00e5bd;animation:fgpulse 1.6s infinite}.fgturn.wait{background:#2b3550;color:#c9d6ea}.fgturn.end{background:linear-gradient(90deg,#ffbd5033,#a477ff33);border-color:#ffbd50}" +
    "@keyframes fgpulse{50%{box-shadow:0 0 22px #00e5bd66}}#fgRm{margin:6px 0}" +
    ".fgdot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#5b657a;margin-right:4px}.fgdot.on{background:#00e5bd;box-shadow:0 0 8px #00e5bd}.fgdot.busy{background:#ffbd50}" +
    ".fgl{margin:12px 0;text-align:left}.fgfl .it{margin:6px 0}.fginv{position:fixed;z-index:10001;left:50%;top:14px;transform:translateX(-50%);width:min(92vw,360px);padding:14px 16px;border-radius:18px;background:#3a1a6a;border:2px solid #a477ff;box-shadow:0 12px 40px #000a;text-align:center;animation:fgdrop .4s cubic-bezier(.2,1.4,.4,1)}@keyframes fgdrop{from{transform:translate(-50%,-80px);opacity:0}}" +
    ".fgpav{width:90px;height:105px;border-radius:12px;flex:none;box-shadow:0 0 0 3px #00e5bd55,0 8px 20px #0005}.fgpi{flex:1;min-width:0}.fgpi h2{margin:0 0 4px}.fgtl{display:inline-block;padding:4px 12px;border-radius:99px;background:#ffffff1a;font-weight:700;margin-bottom:8px}.fglv small{color:var(--m)}" +
    ".fgst strong,.fgrec strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".fgst{grid-template-columns:repeat(4,minmax(0,1fr))}.fgrec{grid-template-columns:repeat(4,minmax(0,1fr))}" +
    ".fgsw{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}.fgsb{width:38px;height:38px;border-radius:50%;border:3px solid #ffffff33;padding:0;box-shadow:none}.fgsb.on{border-color:var(--c);box-shadow:0 0 12px var(--c)}.fgsb:disabled{opacity:.5}" +
    ".fgbadges{display:flex;gap:8px;flex-wrap:wrap}.fgbg{padding:6px 12px;border-radius:99px;background:#ffffff14;border:1px solid #ffffff33;font-size:13px;font-weight:700}" +
    ".fgf-blue{box-shadow:0 0 0 4px #438cff,0 0 18px #438cff88!important}.fgf-gold{box-shadow:0 0 0 4px #ffd24a,0 0 22px #ffbd5099!important}.fgf-neon{box-shadow:0 0 0 4px #00ffd0,0 0 26px #00ffd0aa!important}" +
    ".fgf-fire{box-shadow:0 0 0 4px #ff5a1f,0 0 26px #ffc23acc!important;animation:fgfire 1.2s infinite}@keyframes fgfire{50%{box-shadow:0 0 0 4px #ffc23a,0 0 34px #ff5a1fcc}}" +
    ".fgf-ice{box-shadow:0 0 0 4px #8ce6ff,0 0 22px #d5f5ffaa!important}.fgf-rainbow{box-shadow:0 0 0 4px #ff4d8d,0 0 26px #a477ffaa!important;animation:fgrb 3s linear infinite}@keyframes fgrb{0%{filter:hue-rotate(0)}100%{filter:hue-rotate(360deg)}}" +
    ".fgf-snowf{box-shadow:0 0 0 4px #d5f5ff,0 0 20px #8ce6ff99!important}.fgf-petf{box-shadow:0 0 0 4px #ffb3d1,0 0 20px #ffd1e899!important}.fgf-sunf{box-shadow:0 0 0 4px #ffd43b,0 0 20px #ff922b99!important}.fgf-leaff{box-shadow:0 0 0 4px #e67700,0 0 20px #c92a2a88!important}" +
    ".fgf-none{background:#e5edf8}.fgfp.fgf-blue,.fgfp.fgf-gold,.fgfp.fgf-neon,.fgfp.fgf-fire,.fgfp.fgf-ice,.fgfp.fgf-rainbow,.fgfp.fgf-snowf,.fgfp.fgf-petf,.fgfp.fgf-sunf,.fgfp.fgf-leaff{margin:2px}" +
    "#modes{grid-template-columns:repeat(3,1fr)}@media(max-width:900px){.fgst,.fgrec{grid-template-columns:repeat(2,minmax(0,1fr))}#modes{grid-template-columns:1fr 1fr}}" +
    "@media(max-width:560px){.prof-h{flex-direction:column;text-align:center}.fgtabs button{padding:9px 10px;font-size:13px}.fgrev{padding:18px}.fgov{padding:10px}}" +
    "@media(prefers-reduced-motion:reduce){.fgbox.shake,.fgbi,.fgturn.me,.fgf-fire,.fgf-rainbow{animation:none!important}}";

  /* ============================================================
     INIT (aangeroepen vanuit index.html)
     ============================================================ */
  var started = false;
  G.init = function (a) {
    if (started) return; started = true; api = a;
    try {
      var st = document.createElement("style"); st.id = "fgx-css"; st.textContent = CSS; document.head.appendChild(st);
      /* pagina-containers (alleen als index.html ze niet al bevat) */
      var main = document.querySelector("main"), quiz = $("quiz");
      ["mode"].forEach(function (id) { if (!$(id) && main) { var s = document.createElement("section"); s.className = "page"; s.id = id; main.insertBefore(s, quiz || null); } });
      var stg = $("set"); if (stg && !$("fgProf3")) { var p3 = document.createElement("div"); p3.id = "fgProf3"; stg.insertBefore(p3, stg.children[1] || null); }
      var stp = $("stats"); if (stp && !$("fgProf")) { var pf = document.createElement("div"); pf.id = "fgProf"; stp.insertBefore(pf, stp.firstChild); var p2 = document.createElement("div"); p2.id = "fgProf2"; var sc = $("sc"); stp.insertBefore(p2, sc ? sc.nextSibling : null); }
      /* spelmodus-balk bovenaan de spelpagina */
      var pl = $("play");
      if (pl && !$("fgRun")) { var rb = document.createElement("div"); rb.id = "fgRun"; rb.hidden = true; rb.setAttribute("role", "status"); pl.insertBefore(rb, pl.firstChild); }
      /* een wijziging van niveau/categorie tijdens een spelmodus stopt de modus */
      ["df", "cat"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("change", function () { G.selChanged(); }); });
      var xx = X(); if (xx.prev) { try { a.a.df = xx.prev.df; a.a.ct = xx.prev.cat; $("df").value = xx.prev.df; $("cat").value = xx.prev.cat; } catch (e) {} delete xx.prev; }
      check();
      setInterval(mpTick, 400);
      setInterval(lobbyTick, 1500);
      setTimeout(probeDb, 2500);
      setInterval(function () { if (!document.hidden && G.dbReady === false && !G.dbProbed) { G.dbProbed = 1; probeDb(); } }, 60000);
      setTimeout(function () { if (X().friends.length) inviteJoin(); }, 3500);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) { api.Q(); } });
    } catch (e) { try { console.error("FGx.init", e); } catch (z) {} }
  };
})();
