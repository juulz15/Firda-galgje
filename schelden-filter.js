/* ============================================================
   Schelden-filter voor Firda Galgje  (losse code, NL + EN)  v2
   ------------------------------------------------------------
   ZF.bad("tekst")        -> true als er een scheldwoord in staat
   ZF.mask("tekst")       -> de tekst, of "Speler" als hij niet mag
   ZF.censor("tekst")     -> scheldwoorden vervangen door ****
   ZF.add(["woord"])      -> eigen woord toevoegen (alleen als heel woord)
   ZF.add(["woord"],true) -> eigen woord toevoegen (ook midden in een woord)

   Wat doet hij automatisch in de browser?
   1. Tekstvelden: typen, plakken, autofill, telefoon-toetsenbord.
   2. Het hele scherm: elke tekst die verschijnt (naam van je
      tegenstander, ranglijst, enzovoort) wordt ge-censureerd.
   Velden overslaan: zet data-zf-skip op het veld.

   Hij herkent trucjes: k@nker, k4nker, k a n k e r, kaaanker,
   k.a.n.k.e.r, kànker, ｋａｎｋｅｒ en Russische/Griekse look-alikes.
   Let op: dit draait in de browser en is dus niet waterdicht tegen
   iemand die de pagina zelf aanpast; dat kan alleen op een server.
   ============================================================ */
(function () {
  "use strict";
  var root = typeof window !== "undefined" ? window : globalThis;
  if (root.ZF && root.ZF.version >= 2) return;

  /* 1) ALTIJD fout, ook midden in een ander woord */
  var STRONG = [
    "nigger", "nigga", "niggah", "nigguh", "nikker", "zwartjoekel", "sandnigger",
    "kutwijf", "kutzooi", "kutkind", "kutmarokk", "kuttukker", "kutjoch",
    "kutmeid", "kutvent", "kutlul", "kutdoos", "kutding", "kuthoer", "kutkanker",
    "lulhannes", "lulkoek", "lulverhaal", "lulhoer",
    "hoerenzoon", "hoerenjong", "hoerenkind", "hoerekind", "hoerenkut",
    "klootzak", "klootviool", "teringlijer", "teringzooi", "teringwijf", "teringhoer",
    "godverdomme", "godverdomd", "godverdorie", "godvergeten",
    "motherfuck", "mothafuck", "cocksucker", "dickhead", "asshole", "arsehole",
    "dumbass", "jackass", "fatass", "bullshit", "horseshit", "faggot", "pedofiel",
    "heilhitler", "siegheil", "towelhead", "wetback", "jihadist"
  ];

  /* 2) ALTIJD fout, ook bij herhaalde letters (kaaanker, fuuuck) */
  var STRONG_C = [
    "fuck", "kanker", "kenker", "godver", "klote", "tyfus", "tijfus", "pleuris",
    "cunt", "bitch", "whore", "slut", "wanker", "dildo", "pussy", "bastard",
    "neuk", "hitler", "nazi", "motherfucker", "twat", "bollocks", "jizz",
    "skank", "kutkanker", "zakkenwasser", "klootzak", "mongool"
  ];

  /* 3) Alleen fout als het HELE woord zo is (korte / dubbelzinnige woorden) */
  var EXACT = [
    "kut", "kutje", "kutjes", "kutten", "hoer", "hoertje", "hoertjes", "hoeren",
    "lul", "lullo", "lulletje", "lulletjes", "pik", "pikkie", "pikkies",
    "slet", "sletje", "sletjes", "slettenbak", "flikker", "flikkers",
    "homo", "homos", "mongool", "mongolen", "debiel", "trut", "trutje", "kak", "kakker",
    "kloten", "gvd", "gvdm", "kreng", "lijer", "lijers", "tering", "klere",
    "klerelijer", "kleerelijer", "neger", "negers", "negerin", "negertje", "negerzoen",
    "makak", "makakken", "paki", "kys", "fag", "fags", "dyke", "tranny", "shemale",
    "retard", "retarded", "cock", "cocks", "dick", "dicks", "prick", "shit", "shitty",
    "shite", "arse", "tits", "spast", "spastic", "spasticus", "downie", "fck", "fuk",
    "fuq", "fvck", "spic", "basterd", "bastaard", "kike", "chink",
    "klojo", "sukkel", "smeerlap", "rotzak", "randdebiel", "tyfuslijer", "kankerlijer"
  ];

  /* 4) Zoals 3, maar letters worden NIET samengevoegd (anders vals alarm) */
  var EXACT_RAW = ["ass", "rape", "raped", "rapist", "piss", "pissed", "cum", "kkk", "wank", "slag", "coon", "gook"];

  /* 5) Gewone woorden die toevallig lijken op een scheldwoord: altijd toegestaan */
  var ALLOW = ["negeer", "sleet", "kaak", "makaak", "godverlaten", "godverlatenheid", "slagroom", "slagen", "slager", "slaggeel"];

  var LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t",
               "@": "a", "$": "s", "!": "i", "€": "e", "+": "t", "|": "i", "¡": "i" };
  /* look-alikes: Cyrillisch / Grieks -> Latijn */
  var HOMO = { "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y",
               "х": "x", "к": "k", "і": "i", "ѕ": "s", "ј": "j", "ӏ": "l",
               "ο": "o", "α": "a", "ε": "e", "ι": "i", "κ": "k", "ν": "v",
               "ρ": "p", "τ": "t", "υ": "u", "ı": "i" };

  function collapse(s) { return s.replace(/(.)\1+/g, "$1"); }
  function c3(s) { return s.replace(/(.)\1{2,}/g, "$1$1"); }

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

  function base(s) {
    s = String(s == null ? "" : s);
    try { s = s.normalize("NFKD"); } catch (e) {}
    s = s.toLowerCase().replace(/[̀-ͯ]/g, "")
         .replace(/[​-‏⁠﻿­‪-‮]/g, "")
         .replace(/[Ͱ-ϿЀ-ӿı]/g, function (c) { return HOMO[c] || c; });
    return s;
  }

  function variants(text) {
    var s = base(text), out = [];
    var A = s.replace(/[013457@$!€+|¡]/g, function (c) { return LEET[c]; });
    var B = s.replace(/[013457@$€]/g, function (c) { return LEET[c]; });
    var D = s.replace(/1/g, "l").replace(/[03457@$!€+|¡]/g, function (c) { return LEET[c]; });
    out.push(A, B, D);
    /* k.a.nker / ka_nker / ka*nker -> kanker */
    out.push(A.replace(/([a-z])[._\-*'"`~^,]+(?=[a-z])/g, "$1"));
    return out;
  }

  function tokens(s) { return s.split(/[^a-z]+/).filter(Boolean); }

  function bad(text) {
    var vs = variants(text), k, i, t, single;
    for (k = 0; k < vs.length; k++) {
      t = tokens(vs[k]);
      for (i = 0; i < t.length; i++) if (tokBad(t[i])) return true;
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

  var ZF = { bad: bad, mask: mask, censor: censor, add: add, version: 2 };
  root.ZF = ZF;
  if (typeof module !== "undefined" && module.exports) module.exports = ZF;
  if (typeof document === "undefined") return;

  /* ================= 1. tekstvelden ================= */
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
    toastEl.textContent = "🚫 Dit woord mag niet gebruikt worden";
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

  function watched(el) {
    if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return false;
    if (el.tagName === "INPUT") {
      var ty = (el.type || "text").toLowerCase();
      if (ty !== "text" && ty !== "search" && ty !== "") return false;
    }
    if ((el.id && SKIP[el.id]) || (el.hasAttribute && el.hasAttribute("data-zf-skip"))) return false;
    return true;
  }

  function fix(el) {
    if (bad(el.value)) {
      el.value = el.__zfOk || "";
      try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      toast(); shake(el);
      return true;
    }
    el.__zfOk = el.value;
    return false;
  }

  var compT = new WeakMap ? new WeakMap() : null;

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!watched(el)) return;
    if (el.__zfBusy) return;
    if (e.isComposing) {
      /* telefoon-toetsenbord: even wachten zodat het typen niet kapot gaat */
      clearTimeout(el.__zfT);
      el.__zfT = setTimeout(function () { el.__zfBusy = 1; try { fix(el); } finally { el.__zfBusy = 0; } }, 300);
      return;
    }
    el.__zfBusy = 1;
    try { fix(el); } finally { el.__zfBusy = 0; }
  }, true);

  /* plakken: scheldwoord komt er niet eens in */
  document.addEventListener("paste", function (e) {
    var el = e.target;
    if (!watched(el)) return;
    var t = "";
    try { t = (e.clipboardData || window.clipboardData).getData("text") || ""; } catch (x) {}
    if (t && bad(t)) { e.preventDefault(); e.stopImmediatePropagation(); toast(); shake(el); }
  }, true);

  /* vangnet: autofill, opgeslagen waarden, losse events */
  function recheck(e) {
    var el = e.target;
    if (!watched(el) || el.__zfBusy) return;
    el.__zfBusy = 1; try { fix(el); } finally { el.__zfBusy = 0; }
  }
  document.addEventListener("change", recheck, true);
  document.addEventListener("focusout", recheck, true);
  document.addEventListener("compositionend", recheck, true);
  document.addEventListener("keyup", recheck, true);
  document.addEventListener("click", function (e) {
    var els = document.querySelectorAll("input[type=text],input:not([type]),input[type=search],textarea");
    for (var i = 0; i < els.length; i++) if (watched(els[i]) && els[i].value) { els[i].__zfBusy = 1; try { fix(els[i]); } finally { els[i].__zfBusy = 0; } }
  }, true);

  /* ================= 2. alle tekst op het scherm ================= */
  var SKIPTAG = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1 };
  var busy = false;

  function cleanText(n) {
    var v = n.nodeValue;
    if (!v || v.length < 3) return;
    var p = n.parentNode;
    if (p && SKIPTAG[p.tagName]) return;
    if (bad(v)) { busy = true; try { n.nodeValue = censor(v); } finally { busy = false; } }
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { cleanText(node); return; }
    if (node.nodeType !== 1 || SKIPTAG[node.tagName]) return;
    var w = document.createTreeWalker(node, 4, null, false), n;
    while ((n = w.nextNode())) cleanText(n);
  }
  function start() {
    if (!document.body || start.done) return;
    start.done = 1;
    walk(document.body);
    new MutationObserver(function (list) {
      if (busy) return;
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "characterData") cleanText(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
