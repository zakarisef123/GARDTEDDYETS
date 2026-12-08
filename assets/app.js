/* Teddy-ets — scripts du site */
(function () {
  "use strict";

  /* En-tête : ombre au défilement */
  var topbar = document.querySelector(".topbar");
  function onScroll() { if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Menu mobile (tiroir) */
  var toggle = document.getElementById("nav-toggle");
  var drawer = document.getElementById("drawer");
  var drawerClose = document.getElementById("drawer-close");
  function openDrawer() {
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-open");
    toggle.setAttribute("aria-expanded", "true");
    if (drawerClose) drawerClose.focus();
  }
  function closeDrawer() {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  if (toggle && drawer) {
    toggle.addEventListener("click", openDrawer);
    drawerClose && drawerClose.addEventListener("click", closeDrawer);
    drawer.addEventListener("click", function (e) { if (e.target === drawer) closeDrawer(); });
    drawer.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeDrawer); });
  }

  /* Fenêtre « Demander un devis » */
  var modal = document.getElementById("devis-modal");
  var modalClose = document.getElementById("devis-close");
  var label = document.getElementById("devis-service-label");
  var input = document.getElementById("devis-service-input");
  var lastFocus = null;
  function openModal(service) {
    if (!modal) return;
    lastFocus = document.activeElement;
    label.textContent = service;
    input.value = service;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var first = document.getElementById("d-prenom");
    if (first) first.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll(".js-quote").forEach(function (btn) {
    btn.addEventListener("click", function () { openModal(btn.getAttribute("data-service") || "Intervention"); });
  });
  modalClose && modalClose.addEventListener("click", closeModal);
  modal && modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (modal && modal.classList.contains("open")) closeModal();
    if (drawer && drawer.classList.contains("open")) closeDrawer();
  });

  /* Consentement (Consent Mode v2) */
  var KEY = "pue_consent_v1";
  var GTM_ID = "GTM-53CVPFZZ"; /* Google Tag Manager Teddy-ets (conversions Google Ads appel + formulaire) */
  var bar = document.getElementById("consent-bar");
  function push() { window.dataLayer = window.dataLayer || []; window.dataLayer.push(arguments); }
  function loadGTM() {
    if (window.__gtmLoaded) return; window.__gtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var j = document.createElement("script"); j.async = true;
    j.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(j);
  }
  function apply(c) {
    push("consent", "update", {
      ad_storage: c.ads ? "granted" : "denied",
      ad_user_data: c.ads ? "granted" : "denied",
      ad_personalization: c.ads ? "granted" : "denied",
      analytics_storage: c.analytics ? "granted" : "denied"
    });
  }
  function stored() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} apply(c); bar.classList.remove("open"); }
  if (bar) {
    var s = stored();
    if (s) { apply(s); } else { bar.classList.add("open"); }
    document.getElementById("consent-yes").addEventListener("click", function () { save({ analytics: true, ads: true }); });
    document.getElementById("consent-no").addEventListener("click", function () { save({ analytics: false, ads: false }); });
    var reopen = document.getElementById("consent-open");
    reopen && reopen.addEventListener("click", function (e) { e.preventDefault(); bar.classList.add("open"); });
  }
  /* GTM chargé pour tous les visiteurs (Consent Mode v2 avancé) : tant que le visiteur n'a pas accepté,
     le consentement reste "denied" (défini dans le <head>) et Google Ads n'envoie que des signaux sans cookie. */
  loadGTM();

  /* Mesure Google Ads (via GTM) : clic sur un numéro et demande envoyée (page /merci/) */
  function gtmEvent(name, data) {
    window.dataLayer = window.dataLayer || [];
    var e = { event: name, page_path: location.pathname };
    for (var k in data) e[k] = data[k];
    window.dataLayer.push(e);
  }
  document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener("click", function () { gtmEvent("clic_appel", { lien: a.getAttribute("href") }); });
  });
  if (/^\/merci\/?$/.test(location.pathname)) gtmEvent("envoi_formulaire", { emplacement: "merci" });

  /* Identifiant de clic Google Ads (gclid / gbraid / wbraid) joint aux demandes, pour pouvoir
     les importer ensuite dans Google Ads. Lu dans l'adresse de la page ; conservé d'une page à
     l'autre (90 jours) uniquement si le visiteur a accepté les cookies publicitaires. */
  var GCLID_KEY = "pue_gclid_v1";
  function clickId() {
    var m = location.search.match(/[?&](gclid|gbraid|wbraid)=([^&#]+)/);
    if (m) {
      var v = decodeURIComponent(m[2]);
      var c = stored();
      if (c && c.ads) { try { localStorage.setItem(GCLID_KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {} }
      return v;
    }
    try {
      var g = JSON.parse(localStorage.getItem(GCLID_KEY));
      if (g && g.v && Date.now() - g.t < 90 * 864e5) return g.v;
    } catch (e) {}
    var ck = document.cookie.match(/(?:^|; )_gcl_aw=GCL\.\d+\.([^;]+)/);
    return ck ? decodeURIComponent(ck[1]) : "";
  }
  var cid = clickId();
  if (cid) document.querySelectorAll('input[name="gclid"]').forEach(function (i) { i.value = cid; });

  /* Formulaires Netlify Forms : envoi classique, puis page /merci/ */
  document.querySelectorAll('form[data-netlify]').forEach(function (form) {
    form.addEventListener("submit", function () {
      var b = form.querySelector('button[type="submit"]');
      if (b) { b.disabled = true; b.textContent = "Envoi en cours..."; }
    });
  });

  /* Visionneuse photos des chantiers */
  var zooms = document.querySelectorAll("[data-lightbox]");
  if (zooms.length && typeof HTMLDialogElement === "function") {
    var d = document.createElement("dialog");
    d.className = "viewer";
    d.innerHTML = '<button type="button" class="viewer-close" aria-label="Fermer">&times;</button><img alt=""><p></p>';
    document.body.appendChild(d);
    var img = d.querySelector("img"), cap = d.querySelector("p");
    d.querySelector(".viewer-close").addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    zooms.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        img.src = a.getAttribute("href");
        img.alt = a.getAttribute("data-caption") || "";
        cap.textContent = a.getAttribute("data-caption") || "";
        d.showModal();
      });
    });
  }
})();
