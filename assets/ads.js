/* Publicités : chargées seulement après consentement, depuis /api/ads (réglées dans /admin/). */
(function () {
  var KEY = "tq_ads_consent", bar = document.getElementById("consent"), loaded = false, client = "ca-pub-8417437223756934", scriptOn = false;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function safeUrl(u) { try { var x = new URL(u, location.href); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } }
  function render(s) {
    var el = document.getElementById("ad-" + s.id); if (!el || !s.enabled) return;
    var body = el.querySelector(".ad-body"); body.textContent = "";
    if (s.type === "image") {
      var src = safeUrl(s.image); if (!src) return;
      var img = document.createElement("img"); img.src = src; img.alt = s.alt || "Publicité"; img.loading = "lazy";
      var href = safeUrl(s.link);
      if (href) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "sponsored noopener noreferrer"; a.appendChild(img); body.appendChild(a); }
      else body.appendChild(img);
    } else if (s.type === "adsense") {
      if (!client || !/^\d{6,20}$/.test(s.adslot || "")) return;
      var ins = document.createElement("ins"); ins.className = "adsbygoogle"; ins.style.display = "block";
      ins.setAttribute("data-ad-client", client); ins.setAttribute("data-ad-slot", s.adslot);
      ins.setAttribute("data-ad-format", "auto"); ins.setAttribute("data-full-width-responsive", "true");
      body.appendChild(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    } else if (s.code) {
      var r = document.createRange(); r.selectNodeContents(body); body.appendChild(r.createContextualFragment(s.code));
    } else return;
    el.hidden = false;
  }
  function adScript() {
    if (scriptOn || document.querySelector('script[src*="adsbygoogle.js"]')) { scriptOn = true; return; }
    scriptOn = true;
    var sc = document.createElement("script"); sc.async = true; sc.crossOrigin = "anonymous";
    sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(client);
    document.head.appendChild(sc);
  }
  function load() {
    if (loaded) return; loaded = true;
    adScript(); // annonces automatiques : le script se charge dès le consentement
    fetch("/api/ads", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !Array.isArray(d.slots)) return;
        if (typeof d.client === "string" && /^ca-pub-\d{10,20}$/.test(d.client)) client = d.client;
        d.slots.forEach(render);
      }).catch(function () {});
  }
  document.getElementById("adYes").addEventListener("click", function () { set("yes"); bar.hidden = true; load(); });
  document.getElementById("adNo").addEventListener("click", function () { var was = get() === "yes"; set("no"); bar.hidden = true; if (was) location.reload(); });
  document.getElementById("adPrefs").addEventListener("click", function () { bar.hidden = false; });
  var c = get(); if (c === "yes") load(); else if (c === null) bar.hidden = false;
})();
