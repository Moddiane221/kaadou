/* Taqwim · pages d'histoires : progression, quiz, « lu », partage. */
(function () {
  var KEY = "tq_read";
  function readList() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function saveList(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }

  /* barre de progression */
  var bar = document.querySelector(".prog i");
  if (bar) {
    var tick = function () {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0) + "%";
    };
    addEventListener("scroll", tick, { passive: true }); tick();
  }

  /* quiz */
  var quiz = document.querySelector(".quiz");
  if (quiz) {
    var qs = quiz.querySelectorAll(".qz"), done = 0, good = 0;
    qs.forEach(function (q) {
      var right = +q.getAttribute("data-a"), opts = q.querySelectorAll(".opt"), answered = false;
      opts.forEach(function (o, i) {
        o.addEventListener("click", function () {
          if (answered) return; answered = true; done++;
          opts.forEach(function (x, j) { x.disabled = true; if (j === right) x.classList.add("ok"); });
          if (i === right) good++; else o.classList.add("ko");
          var e = q.querySelector(".exp"); e.hidden = false;
          if (done === qs.length) {
            var s = quiz.querySelector(".score"); s.hidden = false;
            s.textContent = "Résultat : " + good + " sur " + qs.length + (good === qs.length ? ". Excellent !" : ".");
          }
        });
      });
    });
  }

  /* marquer comme lu */
  var slug = document.body.getAttribute("data-slug"), rb = document.getElementById("readBtn");
  if (slug && rb) {
    var sync = function () {
      var on = readList().indexOf(slug) > -1;
      rb.setAttribute("aria-pressed", on); rb.textContent = on ? "✓ Lu" : "Marquer comme lu";
    };
    rb.addEventListener("click", function () {
      var l = readList(), i = l.indexOf(slug);
      if (i > -1) l.splice(i, 1); else l.push(slug);
      saveList(l); sync();
    });
    sync();
  }

  /* partage */
  var sb = document.getElementById("shareBtn");
  if (sb) {
    if (navigator.share) {
      sb.hidden = false;
      sb.addEventListener("click", function () {
        navigator.share({ title: document.title, url: location.href }).catch(function () {});
      });
    }
  }
})();
