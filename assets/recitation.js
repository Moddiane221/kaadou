/* Taqwim : récitation du Coran en continu (mute, volume, sourate, récitateur). */
(function () {
  "use strict";
  var SURAHS = "Al-Fatiha|Al-Baqara|Al-'Imran|An-Nisa'|Al-Ma'ida|Al-An'am|Al-A'raf|Al-Anfal|At-Tawba|Yunus|Hud|Yusuf|Ar-Ra'd|Ibrahim|Al-Hijr|An-Nahl|Al-Isra'|Al-Kahf|Maryam|Ta-Ha|Al-Anbiya'|Al-Hajj|Al-Mu'minun|An-Nur|Al-Furqan|Ash-Shu'ara'|An-Naml|Al-Qasas|Al-'Ankabut|Ar-Rum|Luqman|As-Sajda|Al-Ahzab|Saba'|Fatir|Ya-Sin|As-Saffat|Sad|Az-Zumar|Ghafir|Fussilat|Ash-Shura|Az-Zukhruf|Ad-Dukhan|Al-Jathiya|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf|Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi'a|Al-Hadid|Al-Mujadila|Al-Hashr|Al-Mumtahana|As-Saff|Al-Jumu'a|Al-Munafiqun|At-Taghabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqa|Al-Ma'arij|Nuh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyama|Al-Insan|Al-Mursalat|An-Naba'|An-Nazi'at|'Abasa|At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Inshiqaq|Al-Buruj|At-Tariq|Al-A'la|Al-Ghashiya|Al-Fajr|Al-Balad|Ash-Shams|Al-Layl|Ad-Duha|Ash-Sharh|At-Tin|Al-'Alaq|Al-Qadr|Al-Bayyina|Az-Zalzala|Al-'Adiyat|Al-Qari'a|At-Takathur|Al-'Asr|Al-Humaza|Al-Fil|Quraysh|Al-Ma'un|Al-Kawthar|Al-Kafirun|An-Nasr|Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas".split("|");
  var RECITERS = [
    { id: "afasy", name: "Mishary Alafasy", a: "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/", b: "https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/" },
    { id: "sudais", name: "Abderrahmane As-Sudais", a: "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/", b: "https://cdn.islamic.network/quran/audio-surah/128/ar.abdurrahmaansudais/" },
    { id: "maher", name: "Maher Al-Muaiqly", a: "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/", b: "https://cdn.islamic.network/quran/audio-surah/128/ar.mahermuaiqly/" },
    { id: "husary", name: "Mahmoud Khalil Al-Husary", a: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/", b: "https://cdn.islamic.network/quran/audio-surah/128/ar.husary/" },
    { id: "minshawi", name: "Muhammad Siddiq Al-Minshawi", a: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/", b: "https://cdn.islamic.network/quran/audio-surah/128/ar.minshawi/" }
  ];
  var KEY = "tq_rec";
  var st = { r: 0, s: 1, v: 0.6, m: false, p: false, t: 0, open: false };
  try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); for (var k in o) if (k in st) st[k] = o[k]; } catch (e) {}
  st.open = false;
  if (!(st.r >= 0 && st.r < RECITERS.length)) st.r = 0;
  if (!(st.s >= 1 && st.s <= 114)) st.s = 1;
  if (!(st.v >= 0 && st.v <= 1)) st.v = 0.6;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  var pad = function (n) { return ("00" + n).slice(-3); };

  var css = document.createElement("style");
  css.textContent =
    "body{padding-top:48px!important}.prog{top:48px!important}" +
    ".rc{position:fixed;top:0;left:0;right:0;z-index:60;height:48px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#D3DEDC);font:500 14px/1.35 Figtree,system-ui,sans-serif;color:var(--ink,#12292E);display:flex;justify-content:flex-end;align-items:center;padding:0 8px;padding-top:env(safe-area-inset-top)}" +
    ".rc *{box-sizing:border-box}" +
    ".rc-bar{display:flex;align-items:center;gap:6px;max-width:100%}" +
    ".rc button{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent;min-width:40px;min-height:40px;border-radius:999px;display:inline-grid;place-items:center;padding:0 8px}" +
    ".rc button:hover{background:rgba(11,110,115,.1)}" +
    ".rc button:focus-visible,.rc select:focus-visible,.rc input:focus-visible{outline:2px solid var(--accent,#0B6E73);outline-offset:2px}" +
    ".rc .rc-play{background:var(--accent,#0B6E73);color:var(--accent-ink,#fff)}" +
    ".rc .rc-play:hover{background:var(--accent,#0B6E73);filter:brightness(1.1)}" +
    ".rc .rc-lbl{padding:0 8px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:48vw;font-weight:600;font-size:13px}" +
    ".rc-panel{position:absolute;top:100%;right:8px;margin-top:6px;background:var(--surface,#fff);border:1px solid var(--line,#D3DEDC);border-radius:18px;padding:14px;width:min(340px,calc(100vw - 24px));box-shadow:0 10px 30px rgba(0,0,0,.2)}" +
    ".rc-panel[hidden]{display:none}" +
    ".rc-panel h2{font-size:1rem;margin:0 0 10px;font-family:'Reem Kufi',Figtree,system-ui,sans-serif}" +
    ".rc-panel label{display:block;font-size:.78rem;font-weight:600;color:var(--muted,#51696D);margin:10px 0 4px}" +
    ".rc-panel select{width:100%;min-height:42px;border:1px solid var(--line,#D3DEDC);border-radius:10px;background:var(--bg,#EDF2F1);color:inherit;font:inherit;padding:0 8px}" +
    ".rc-row{display:flex;align-items:center;gap:8px}" +
    ".rc-row input[type=range]{flex:1;accent-color:var(--accent,#0B6E73);min-height:32px}" +
    ".rc-ctl{display:flex;justify-content:center;gap:10px;margin:6px 0}" +
    ".rc-ctl button{border:1px solid var(--line,#D3DEDC);min-width:48px;min-height:44px}" +
    ".rc-msg{font-size:.8rem;color:var(--muted,#51696D);margin:10px 0 0}" +
    ".rc-msg.err{color:#B3261E}" +
    ".rc-hint{animation:rcp 1.6s ease-in-out infinite}" +
    "@keyframes rcp{50%{box-shadow:0 0 0 6px rgba(11,110,115,.28)}}" +
    "@media (prefers-reduced-motion:reduce){.rc-hint{animation:none}}";
  document.head.appendChild(css);

  var root = document.createElement("div");
  root.className = "rc";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Récitation du Coran");
  root.innerHTML =
    '<div class="rc-panel" id="rcPanel" hidden>' +
    '<h2>Récitation du Coran</h2>' +
    '<div class="rc-ctl"><button type="button" id="rcPrev" aria-label="Sourate précédente">⏮</button><button type="button" class="rc-play" id="rcPlay2" aria-label="Lecture">▶</button><button type="button" id="rcNext" aria-label="Sourate suivante">⏭</button></div>' +
    '<label for="rcVol">Volume</label><div class="rc-row"><button type="button" id="rcMute2" aria-label="Couper le son" aria-pressed="false">🔊</button><input id="rcVol" type="range" min="0" max="100" step="1" aria-label="Volume de la récitation"></div>' +
    '<label for="rcSurah">Sourate</label><select id="rcSurah"></select>' +
    '<label for="rcRec">Récitateur</label><select id="rcRec"></select>' +
    '<p class="rc-msg" id="rcMsg">Lecture continue : les sourates s\'enchaînent, de la 1 à la 114, puis on recommence.</p>' +
    '</div>' +
    '<div class="rc-bar"><button type="button" id="rcOpen" aria-expanded="false" aria-controls="rcPanel" aria-label="Ouvrir le lecteur de récitation">🎧</button><span class="rc-lbl" id="rcLbl">Récitation</span>' +
    '<button type="button" class="rc-play" id="rcPlay" aria-label="Lecture">▶</button><button type="button" id="rcMute" aria-label="Couper le son" aria-pressed="false">🔊</button></div>';
  document.body.appendChild(root);
  var $ = function (id) { return root.querySelector("#" + id); };

  var sel = $("rcSurah"), rec = $("rcRec");
  SURAHS.forEach(function (n, i) { var o = document.createElement("option"); o.value = i + 1; o.textContent = (i + 1) + ". " + n; sel.appendChild(o); });
  RECITERS.forEach(function (r, i) { var o = document.createElement("option"); o.value = i; o.textContent = r.name; rec.appendChild(o); });

  var audio = new Audio();
  audio.preload = "none";
  var useB = false, resumeAt = st.t || 0, want = false;

  function url() { var r = RECITERS[st.r]; return (useB ? r.b : r.a) + (useB ? st.s : pad(st.s)) + ".mp3"; }
  function setMsg(t, err) { var m = $("rcMsg"); m.textContent = t; m.className = "rc-msg" + (err ? " err" : ""); }
  function ui() {
    var playing = !audio.paused && !audio.ended;
    [$("rcPlay"), $("rcPlay2")].forEach(function (b) { b.textContent = playing ? "⏸" : "▶"; b.setAttribute("aria-label", playing ? "Pause" : "Lecture"); });
    var muted = st.m || st.v === 0;
    [$("rcMute"), $("rcMute2")].forEach(function (b) { b.textContent = muted ? "🔇" : "🔊"; b.setAttribute("aria-pressed", String(muted)); b.setAttribute("aria-label", muted ? "Réactiver le son" : "Couper le son"); });
    $("rcLbl").textContent = "Sourate " + st.s + " · " + SURAHS[st.s - 1];
    sel.value = st.s; rec.value = st.r; $("rcVol").value = Math.round(st.v * 100);
    audio.volume = st.v; audio.muted = st.m;
    $("rcOpen").setAttribute("aria-expanded", String(st.open)); $("rcPanel").hidden = !st.open;
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: "Sourate " + SURAHS[st.s - 1], artist: RECITERS[st.r].name, album: "Taqwim" }); } catch (e) {}
    }
  }
  function load(keepTime) {
    useB = false; audio.src = url();
    if (!keepTime) resumeAt = 0;
  }
  function play() {
    if (!audio.src) load(true);
    want = true;
    var p = audio.play();
    if (p && p.then) p.then(function () { st.p = true; save(); root.querySelector(".rc-bar").classList.remove("rc-hint"); setMsg("Lecture continue : les sourates s'enchaînent, de la 1 à la 114, puis on recommence."); ui(); })
      .catch(function (e) { if (e && e.name === "NotAllowedError") { root.querySelector(".rc-bar").classList.add("rc-hint"); setMsg("Touchez ▶ pour reprendre la récitation."); } else if (!want || audio.error) { /* repli géré par l'événement error */ } else { setMsg("Lecture impossible pour le moment.", true); } ui(); });
  }
  function pause() { want = false; audio.pause(); st.p = false; save(); ui(); }
  function toggle() { if (audio.paused) play(); else pause(); }
  function go(n, auto) {
    st.s = ((n - 1 + 114) % 114) + 1; st.t = 0; save(); load(false); ui();
    if (auto || st.p) play();
  }

  audio.addEventListener("loadedmetadata", function () { if (resumeAt > 0 && resumeAt < audio.duration - 2) { try { audio.currentTime = resumeAt; } catch (e) {} } resumeAt = 0; });
  audio.addEventListener("ended", function () { go(st.s + 1, true); });
  audio.addEventListener("play", ui); audio.addEventListener("pause", ui);
  audio.addEventListener("error", function () {
    if (!useB) { useB = true; audio.src = url(); if (want || st.p) play(); return; }
    want = false; st.p = false; save(); setMsg("Audio indisponible (connexion ?). Réessayez ou changez de récitateur.", true); ui();
  });
  var tick = 0;
  audio.addEventListener("timeupdate", function () { var n = Date.now(); if (n - tick > 3000) { tick = n; st.t = Math.floor(audio.currentTime); save(); } });
  addEventListener("pagehide", function () { st.t = Math.floor(audio.currentTime || 0); save(); });

  $("rcPlay").onclick = $("rcPlay2").onclick = toggle;
  $("rcPrev").onclick = function () { go(st.s - 1, true); };
  $("rcNext").onclick = function () { go(st.s + 1, true); };
  $("rcMute").onclick = $("rcMute2").onclick = function () { if (st.v === 0) st.v = 0.6; st.m = !st.m; save(); ui(); };
  $("rcVol").oninput = function () { st.v = this.value / 100; if (st.v > 0) st.m = false; save(); ui(); };
  sel.onchange = function () { go(+sel.value, true); };
  rec.onchange = function () { st.r = +rec.value; st.t = 0; save(); load(false); ui(); play(); };
  $("rcOpen").onclick = function () { st.open = !st.open; save(); ui(); };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && st.open) { st.open = false; save(); ui(); $("rcOpen").focus(); } });
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", play); navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("previoustrack", function () { go(st.s - 1, true); });
      navigator.mediaSession.setActionHandler("nexttrack", function () { go(st.s + 1, true); });
    } catch (e) {}
  }

  ui();
  if (st.p) { load(true); play(); }
})();
