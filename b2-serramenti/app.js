// Bottone della fascia: mostra o nasconde le note a matita della bozza.
(function () {
  var btn = document.getElementById("note");
  if (!btn) return;
  var chiave = "b2-senza-note";
  function aggiorna(senza) {
    document.body.classList.toggle("senza-note", senza);
    btn.textContent = senza ? "Mostra le note della bozza" : "Nascondi le note della bozza";
    btn.setAttribute("aria-pressed", senza ? "true" : "false");
  }
  var senza = false;
  try { senza = localStorage.getItem(chiave) === "1"; } catch (e) {}
  aggiorna(senza);
  btn.addEventListener("click", function () {
    senza = !senza;
    try { localStorage.setItem(chiave, senza ? "1" : "0"); } catch (e) {}
    aggiorna(senza);
  });
})();

// Scheda di richiesta: prepara l'email con i dati scritti, da inviare dal programma di posta.
(function () {
  var f = document.getElementById("scheda");
  if (!f) return;
  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var d = new FormData(f);
    var cosa = d.getAll("cosa").join(", ") || "non indicato";
    var testo = [
      "Richiesta di sopralluogo",
      "",
      "Nome: " + (d.get("nome") || ""),
      "Comune: " + (d.get("comune") || ""),
      "Telefono: " + (d.get("telefono") || ""),
      "Email: " + (d.get("email") || ""),
      "Quanti serramenti: " + (d.get("quanti") || ""),
      "Cosa vorrei cambiare: " + cosa,
      "",
      "Note: " + (d.get("note") || "")
    ].join("\n");
    location.href = "mailto:info@b2trento.it?subject=" +
      encodeURIComponent("Richiesta di sopralluogo - " + (d.get("comune") || "")) +
      "&body=" + encodeURIComponent(testo);
  });
})();

// Animazioni allo scorrimento: solo sotto la piega e solo se il movimento e' permesso.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var obs = new IntersectionObserver(function (voci) {
    var n = 0;
    voci.forEach(function (v) {
      if (!v.isIntersecting) return;
      v.target.style.setProperty("--ritardo", (n++ * 140) + "ms");
      v.target.classList.remove("attesa");
      v.target.classList.add("visto");
      obs.unobserve(v.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".distinta tbody tr, .da-compilare > div, .foto-vuota").forEach(function (el) {
    if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
    if (!el.classList.contains("foto-vuota")) el.classList.add("traccia");
    el.classList.add("attesa");
    obs.observe(el);
  });

  var m = document.querySelector(".metodo");
  if (!m) return;
  var fasi = m.querySelectorAll("li"), giro = 0;
  m.classList.add("quota-tempo");
  function misura() {
    giro = 0;
    var r = m.getBoundingClientRect();
    var a = Math.max(0, Math.min(1, (innerHeight * 0.5 - r.top) / r.height));
    m.style.setProperty("--avanti", a.toFixed(3));
    fasi.forEach(function (li) {
      li.classList.toggle("toccato", li.getBoundingClientRect().top + 26 <= r.top + a * r.height);
    });
  }
  misura();
  addEventListener("scroll", function () { if (!giro) giro = requestAnimationFrame(misura); }, { passive: true });
  addEventListener("resize", misura);
})();

// «Cosa montiamo»: sul computer la tavola a destra mostra il disegno della voce che si sta
// leggendo e lo ridisegna; sul telefono ogni disegno si traccia quando arriva.
(function () {
  var c = document.querySelector(".catalogo");
  if (!c) return;
  var voci = Array.prototype.slice.call(c.querySelectorAll(".voce"));
  var foglio = c.querySelector(".foglio-tav"), n = c.querySelector(".cartiglio-tav .n"), t = c.querySelector(".cartiglio-tav .t");
  var largo = matchMedia("(min-width: 900px)");
  var fermo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var attiva = -1, giro = 0;

  function disegna(svg) {
    if (fermo) return;
    Array.prototype.forEach.call(svg.querySelectorAll("*"), function (el, k) { el.style.setProperty("--k", k); });
    svg.classList.remove("disegna"); void svg.getBoundingClientRect(); svg.classList.add("disegna");
  }
  function mostra(i) {
    if (i === attiva) return;
    attiva = i;
    voci.forEach(function (v, j) { v.classList.toggle("attiva", j === i); });
    var orig = voci[i].querySelector(".tav"), svg = orig.cloneNode(true);
    svg.removeAttribute("role"); svg.removeAttribute("aria-label");
    foglio.replaceChildren(svg);
    n.textContent = "Tav. " + (i + 1);
    t.textContent = orig.getAttribute("aria-label").replace("Disegno: ", "");
    disegna(svg);
  }
  function scegli() {
    giro = 0;
    if (!largo.matches) return;
    var mezzo = innerHeight * 0.45, meglio = 0, dist = Infinity;
    voci.forEach(function (v, j) {
      var r = v.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mezzo);
      if (d < dist) { dist = d; meglio = j; }
    });
    mostra(meglio);
  }

  c.classList.add("con-tavola");
  voci.forEach(function (v, j) { v.addEventListener("mouseenter", function () { if (largo.matches) mostra(j); }); });
  scegli();
  if (attiva < 0) mostra(0);
  addEventListener("scroll", function () { if (!giro) giro = requestAnimationFrame(scegli); }, { passive: true });
  addEventListener("resize", scegli);

  if (fermo || !("IntersectionObserver" in window)) return;
  var obs = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting && !largo.matches) { disegna(e.target); obs.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -15% 0px" });
  voci.forEach(function (v) { var s = v.querySelector(".tav"); if (s.getBoundingClientRect().top > innerHeight) obs.observe(s); });
})();

// La frase dei titolari: le parole si accendono una dopo l'altra quando arriva.
(function () {
  var q = document.querySelector(".citazione blockquote p");
  if (!q || !("IntersectionObserver" in window)) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (q.getBoundingClientRect().top < innerHeight) return;
  var fig = q.closest(".citazione");
  q.innerHTML = q.textContent.split(" ").map(function (w, k) {
    return '<span class="p" style="--k:' + k + '">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
  }).join(" ");
  fig.classList.add("attesa");
  var obs = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    fig.classList.remove("attesa"); fig.classList.add("visto"); obs.disconnect();
  }, { rootMargin: "0px 0px -20% 0px" });
  obs.observe(q);
})();

// Recensioni: una alla volta, avanzano da sole ogni 7 secondi (spunto da Dolomita).
// Si fermano col mouse sopra, col fuoco della tastiera dentro, col tasto «Ferma»,
// fuori dallo schermo e con il movimento ridotto. Senza JS si vedono tutte.
(function () {
  var g = document.querySelector(".giostra");
  if (!g) return;
  var rec = g.querySelectorAll(".recensione"), n = rec.length;
  if (n < 2) return;
  var ora = g.querySelector(".ora"), pausa = g.querySelector(".pausa"), barra = g.querySelector(".avanzamento span");
  var ridotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GIRO = 7000, i = 0, timer = null, fermata = ridotto, sopra = false, visibile = false;
  g.classList.add("viva");
  g.style.setProperty("--giro", GIRO / 1000 + "s");
  function mostra(k) {
    i = (k + n) % n;
    rec.forEach(function (r, j) { r.classList.toggle("corrente", j === i); r.setAttribute("aria-hidden", j === i ? "false" : "true"); });
    ora.textContent = i + 1;
    riparti();
  }
  function riparti() {
    clearTimeout(timer);
    var gira = !fermata && !sopra && visibile && !document.hidden;
    g.classList.toggle("ferma", !gira);
    // riavvia la quota rossa
    g.classList.remove("gira"); void barra.offsetWidth;
    if (!fermata) g.classList.add("gira");
    if (gira) timer = setTimeout(function () { mostra(i + 1); }, GIRO);
  }
  g.querySelector(".prec").addEventListener("click", function () { mostra(i - 1); });
  g.querySelector(".succ").addEventListener("click", function () { mostra(i + 1); });
  pausa.addEventListener("click", function () {
    fermata = !fermata;
    pausa.setAttribute("aria-pressed", fermata ? "true" : "false");
    pausa.textContent = fermata ? "Riparti" : "Ferma";
    riparti();
  });
  if (ridotto) { pausa.setAttribute("aria-pressed", "true"); pausa.textContent = "Riparti"; }
  g.addEventListener("mouseenter", function () { sopra = true; clearTimeout(timer); g.classList.add("ferma"); });
  g.addEventListener("mouseleave", function () { sopra = false; riparti(); });
  g.addEventListener("focusin", function () { sopra = true; clearTimeout(timer); g.classList.add("ferma"); });
  g.addEventListener("focusout", function (e) { if (!g.contains(e.relatedTarget)) { sopra = false; riparti(); } });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visibile = es[0].isIntersecting; riparti(); }, { threshold: 0.4 }).observe(g);
  } else { visibile = true; }
  document.addEventListener("visibilitychange", riparti);
  mostra(0);
})();
