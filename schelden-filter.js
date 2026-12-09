/* ============================================================
   Schelden-filter voor Firda Galgje  (losse code, NL + EN)
   ------------------------------------------------------------
   Werkt zonder de rest van de game. Opties om te gebruiken:

     ZF.bad("tekst")        -> true als er een scheldwoord in staat
     ZF.mask("tekst")       -> de tekst, of "Speler" als hij niet mag
     ZF.censor("tekst")     -> scheldwoorden vervangen door ****
     ZF.add(["woord"])      -> eigen woorden toevoegen (hele woorden)
     ZF.add(["woord"],true) -> eigen woorden toevoegen (ook midden in een woord)

   In een browser blokkeert hij ook automatisch alle tekstvelden:
   typ of plak je een scheldwoord, dan verdwijnt het weer en
   krijg je een melding. Voor velden die je wilt overslaan:
   zet data-zf-skip op het veld.

   Hij herkent ook trucjes zoals k@nker, k4nker, f u c k, fuuuck.
   Let op: dit filter draait in de browser. Iemand die de pagina
   zelf aanpast kan hem omzeilen; echt waterdicht kan alleen op
   de server.
   ============================================================ */
(function () {
  "use strict";
  var root = typeof window !== "undefined" ? window : globalThis;
  if (root.ZF) return;

  /* 1) ALTIJD fout, ook midden in een ander woord (3+ dezelfde letters -> 2) */
  var STRONG = [
    "nigger", "nigga", "niggah", "nigguh", "nikker", "zwartjoekel",
    "kutwijf", "kutzooi", "kutkind", "kutmarokk", "kuttukker", "kutjoch",
    "kutmeid", "kutvent", "kutlul", "kutdoos", "kutding", "kuthoer",
    "lulhannes", "lulkoek", "lulverhaal",
    "hoerenzoon", "hoerenjong", "hoerenkind", "hoerekind",
    "klootzak", "klootviool",
    "teringlijer", "teringzooi", "teringwijf", "teringhoer",
    "godverdomme", "godverdomd", "godverdorie",
    "motherfuck", "mothafuck", "cocksucker", "dickhead", "asshole", "arsehole",
    "bullshit", "horseshit", "faggot", "pedofiel", "heilhitler", "siegheil"
  ];

  /* 2) ALTIJD fout, ook als letters worden herhaald (kaaanker, fuuuck) */
  var STRONG_C = [
    "fuck", "kanker", "kenker", "godver", "klote", "tyfus", "tijfus", "pleuris",
    "cunt", "bitch", "whore", "slut", "wanker", "dildo", "pussy", "bastard",
    "neuk", "hitler", "nazi", "motherfucker"
  ];

  /* 3) Alleen fout als het HELE woord zo is (korte / dubbelzinnige woorden) */
  var EXACT = [
    "kut", "kutje", "kutjes", "kutten", "hoer", "hoertje", "hoertjes", "hoeren",
    "lul", "lullo", "lulletje", "lulletjes", "pik", "pikkie", "pikkies",
    "slet", "sletje", "sletjes", "slettenbak", "flikker", "flikkers",
    "homo", "homos", "mongool", "debiel", "trut", "trutje", "kak", "kakker",
    "kloten", "gvd", "gvdm", "kreng", "lijer", "lijers", "tering", "klere",
    "klerelijer", "kleerelijer", "neger", "negers", "negerin", "negertje",
    "makak", "makakken", "paki", "kys", "fag", "fags", "dyke", "tranny",
    "shemale", "retard", "retarded", "cock", "cocks", "dick", "dicks",
    "shit", "shitty", "shite", "arse", "tits", "spast", "spastic",
    "spasticus", "downie", "fck", "fuk", "fuq", "fvck", "spic", "basterd"
  ];

  /* 4) Zoals 3, maar letters worden NIET samengevoegd (anders vals alarm) */
  var EXACT_RAW = ["ass", "rape", "raped", "rapist", "piss", "pissed", "cum", "kkk"];

  /* 5) Gewone woorden die toevallig lijken op een scheldwoord: altijd toegestaan */
  var ALLOW = [
    "negeer", "sleet", "kaak", "makaak", "godverlaten", "godverlatenheid"
  ];

  var LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t",
               "@": "a", "$": "s", "!": "i", "€": "e", "+": "t", "|": "i", "¡": "i" };

  function collapse(s) { return s.replace(/(.)\1+/g, "$1"); }      /* kaaanker -> kanker */
  function c3(s) { return s.replace(/(.)\1{2,}/g, "$1$1"); }       /* niggger -> nigger */

  var SC = STRONG_C.map(collapse), EX = {}, EXR = {}, AL = {};
  EXACT.forEach(function (w) { EX[collapse(w)] = 1; });
  EXACT_RAW.forEach(function (w) { EXR[w] = 1; });
  ALLOW.forEach(function (w) { AL[w] = 1; });

  function tokBad(t) {
    if (!t || AL[t]) return false;
    var a = c3(t), b = collapse(t), i;
    if (AL[a]) return false;
    if (EX[b] || EXR[a] || EXR[t]) return true;
    for (i = 0; i < STRONG.length; i++) if (a.indexOf(STRONG[i]) > -1) return true;
    for (i = 0; i < SC.length; i++) if (b.indexOf(SC[i]) > -1) return true;
    return false;
  }

  function variants(s) {
    s = String(s == null ? "" : s).toLowerCase();
    try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {}
    return [
      s.replace(/[013457@$!€+|¡]/g, function (c) { return LEET[c]; }),
      s.replace(/[013457@$€]/g, function (c) { return LEET[c]; })
    ];
  }

  function tokens(s) { return s.split(/[^a-z]+/).filter(Boolean); }

  function bad(text) {
    var vs = variants(text), k, i, t, single;
    for (k = 0; k < vs.length; k++) {
      t = tokens(vs[k]);
      for (i = 0; i < t.length; i++) if (tokBad(t[i])) return true;
      /* "k a n k e r": veel losse letters achter elkaar samenvoegen */
      single = t.filter(function (x) { return x.length === 1; }).length;
      if (t.length >= 3 && single >= 3 && single * 2 >= t.length && tokBad(t.join(""))) return true;
    }
    return false;
  }

  function mask(text, fallback) { return bad(text) ? (fallback || "Speler") : text; }

  function censor(text) {
    return String(text == null ? "" : text).replace(/\S+/g, function (w) {
      return bad(w) ? new Array(w.length + 1).join("*") : w;
    });
  }

  function add(list, anywhere) {
    (list || []).forEach(function (w) {
      w = String(w).toLowerCase().trim();
      if (!w) return;
      if (anywhere) { STRONG.push(w); } else { EX[collapse(w)] = 1; }
    });
  }

  var ZF = { bad: bad, mask: mask, censor: censor, add: add, version: 1 };
  root.ZF = ZF;
  if (typeof module !== "undefined" && module.exports) module.exports = ZF;

  /* ---------- Automatisch alle tekstvelden in de pagina beveiligen ---------- */
  if (typeof document === "undefined") return;

  var SKIP = { adp: 1, im: 1, fxbc: 1, dq: 1, fl: 1, fxbfi: 1, vol: 1 };
  var toastEl = null, toastT = 0;

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "zf-toast";
      toastEl.setAttribute("role", "alert");
      toastEl.style.cssText =
        "position:fixed;left:50%;top:16px;transform:translate(-50%,-24px);opacity:0;" +
        "z-index:2147483647;padding:12px 18px;border-radius:14px;background:#3a1420;color:#fff;" +
        "border:1.5px solid #ff6075;box-shadow:0 10px 30px #000a;font:700 15px system-ui,sans-serif;" +
        "transition:opacity .25s,transform .25s;pointer-events:none;max-width:90vw;text-align:center";
      (document.body || document.documentElement).appendChild(toastEl);
    }
    toastEl.textContent = msg;
    void toastEl.offsetWidth;
    toastEl.style.opacity = "1";
    toastEl.style.transform = "translate(-50%,0)";
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      toastEl.style.opacity = "0";
      toastEl.style.transform = "translate(-50%,-24px)";
    }, 2200);
  }

  function shake(el) {
    try {
      el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" },
                  { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 280 });
    } catch (e) {}
  }

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
    if (el.tagName === "INPUT") {
      var ty = (el.type || "text").toLowerCase();
      if (ty !== "text" && ty !== "search" && ty !== "") return;
    }
    if ((el.id && SKIP[el.id]) || el.hasAttribute("data-zf-skip")) return;
    if (bad(el.value)) {
      el.value = el.__zfOk || "";
      toast("🚫 Dit woord mag niet gebruikt worden");
      shake(el);
    } else {
      el.__zfOk = el.value;
    }
  }, true);
})();
