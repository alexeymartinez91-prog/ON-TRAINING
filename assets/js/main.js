/* ON TRAINING — interacción principal */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var db = window.supabase && window.OT_SUPABASE_URL && window.OT_SUPABASE_KEY
    ? window.supabase.createClient(window.OT_SUPABASE_URL, window.OT_SUPABASE_KEY) : null;

  /* ---------- Toast ---------- */
  var toastEl = $("#toast"), toastTimer = null;
  window.otToast = function (msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 3400);
  };

  /* ---------- Header + parallax ---------- */
  var header = $("#header"), heroBg = $("#heroBg");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function onScroll() {
    header.classList.toggle("scrolled", window.scrollY > 24);
    if (heroBg && !reduceMotion && window.scrollY < window.innerHeight * 1.2) {
      heroBg.style.transform = "translateY(" + window.scrollY * 0.22 + "px)";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  var burger = $("#burger"), mobileNav = $("#mobileNav");
  burger.addEventListener("click", function () {
    var open = mobileNav.classList.toggle("open");
    burger.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  $$("a", mobileNav).forEach(function (a) {
    a.addEventListener("click", function () {
      mobileNav.classList.remove("open");
      burger.classList.remove("open");
      document.body.classList.remove("menu-open");
      burger.setAttribute("aria-expanded", "false");
    });
  });

  /* ---------- Nav activa ---------- */
  var sections = ["oscar", "asesoria", "planes", "metodologia", "faq", "contacto"];
  var navLinks = $$(".nav a");
  if ("IntersectionObserver" in window) {
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id); });
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (id) { var el = document.getElementById(id); if (el) navObs.observe(el); });
  }

  /* ---------- Reveal al hacer scroll ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); revObs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { revObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Marquee: duplicar contenido para bucle continuo ---------- */
  var track = $("#marqueeTrack");
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- Chips (selección única por grupo) ---------- */
  window.otChips = {};
  $$("[data-chips]").forEach(function (group) {
    var key = group.getAttribute("data-chips");
    $$(".chip", group).forEach(function (chip) {
      chip.addEventListener("click", function () {
        var was = chip.classList.contains("sel");
        $$(".chip", group).forEach(function (c) { c.classList.remove("sel"); });
        if (!was) { chip.classList.add("sel"); window.otChips[key] = chip.textContent.trim(); }
        else { delete window.otChips[key]; }
      });
    });
  });

  /* ---------- Planes ---------- */
  var planCards = $$(".plan-card");
  var selectedText = $("#selectedText");
  var planSelect = $("#fPlan");
  window.otSelectedPlan = "";
  function fmt(n) { return n.toFixed(2).replace(".", ","); }
  function selectPlan(card, scroll) {
    planCards.forEach(function (c) { c.classList.remove("selected"); });
    card.classList.add("selected");
    var name = card.getAttribute("data-plan");
    var price = parseFloat(card.getAttribute("data-price"));
    var months = parseInt(card.getAttribute("data-months"), 10);
    window.otSelectedPlan = name + " — " + price + " €";
    selectedText.innerHTML = "Has elegido el plan de <b>" + name + "</b>: <b>" + price + " €</b> en total (" + fmt(price / months) + " €/mes). Completa tu solicitud y Óscar te confirma los siguientes pasos.";
    if (planSelect) planSelect.value = window.otSelectedPlan;
    if (scroll) document.getElementById("contacto").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }
  planCards.forEach(function (card) {
    $(".plan-btn", card).addEventListener("click", function () { selectPlan(card, true); });
  });

  /* ---------- Calculadora 1RM (Epley) ---------- */
  $("#rmBtn").addEventListener("click", function () {
    var peso = parseFloat($("#rmPeso").value), reps = parseInt($("#rmReps").value, 10);
    var out = $("#rmResult");
    if (!peso || !reps || peso <= 0 || reps < 1) { window.otToast("Introduce un peso y unas repeticiones válidas."); return; }
    var rm = reps === 1 ? peso : peso * (1 + reps / 30);
    out.innerHTML = "<b class='big'>" + fmt(rm) + " kg</b><p>Tu 1RM estimado. Cargas orientativas según intensidad:</p>" +
      "<div class='grid3'><div><b>" + fmt(rm * 0.9) + " kg</b><span>90% · fuerza</span></div>" +
      "<div><b>" + fmt(rm * 0.8) + " kg</b><span>80% · hipertrofia</span></div>" +
      "<div><b>" + fmt(rm * 0.65) + " kg</b><span>65% · técnica</span></div></div>";
    out.classList.add("show");
  });

  /* ---------- Calculadora calorías (Mifflin-St Jeor) ---------- */
  $("#calBtn").addEventListener("click", function () {
    var sexo = $("#calSexo").value, edad = parseFloat($("#calEdad").value),
      peso = parseFloat($("#calPeso").value), altura = parseFloat($("#calAltura").value),
      act = parseFloat($("#calActividad").value), obj = parseFloat($("#calObjetivo").value);
    var out = $("#calResult");
    if (!edad || !peso || !altura) { window.otToast("Completa edad, peso y altura para calcular."); return; }
    var bmr = sexo === "h" ? 10 * peso + 6.25 * altura - 5 * edad + 5 : 10 * peso + 6.25 * altura - 5 * edad - 161;
    var tdee = bmr * act, target = Math.round(tdee + obj);
    var proteina = Math.round(peso * 2), grasa = Math.round(target * 0.25 / 9);
    var carbos = Math.max(0, Math.round((target - proteina * 4 - grasa * 9) / 4));
    out.innerHTML = "<b class='big'>" + target.toLocaleString("es-ES") + " kcal</b><p>Objetivo diario estimado (mantenimiento: " + Math.round(tdee).toLocaleString("es-ES") + " kcal).</p>" +
      "<div class='grid3'><div><b>" + proteina + " g</b><span>Proteína</span></div>" +
      "<div><b>" + carbos + " g</b><span>Carbohidratos</span></div>" +
      "<div><b>" + grasa + " g</b><span>Grasas</span></div></div>";
    out.classList.add("show");
  });

  /* ---------- FAQ acordeón ---------- */
  $$(".faq-item").forEach(function (item) {
    var q = $(".faq-q", item), a = $(".faq-a", item);
    q.addEventListener("click", function () {
      var open = item.classList.contains("open");
      $$(".faq-item.open").forEach(function (o) { o.classList.remove("open"); $(".faq-a", o).style.maxHeight = "0px"; $(".faq-q", o).setAttribute("aria-expanded", "false"); });
      if (!open) { item.classList.add("open"); a.style.maxHeight = a.scrollHeight + "px"; q.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ---------- Formulario de solicitud ---------- */
  var steps = $$(".form-step"), progress = $$(".form-progress i");
  var current = 1, formError = $("#formError");
  var nav = $("#formNav"), prevBtn = $("#prevBtn"), nextBtn = $("#nextBtn");
  var requestData = null;

  function showStep(n) {
    current = n;
    steps.forEach(function (s) { s.classList.toggle("active", parseInt(s.getAttribute("data-step"), 10) === n); });
    progress.forEach(function (p, i) { p.classList.toggle("done", i < Math.min(n, 3)); });
    prevBtn.style.display = n > 1 && n < 4 ? "" : "none";
    nextBtn.textContent = n === 3 ? "Enviar solicitud" : "Continuar";
    nav.style.display = n === 4 ? "none" : "flex";
    formError.classList.remove("show");
  }
  function err(msg) { formError.textContent = msg; formError.classList.add("show"); }
  function val(id) { return document.getElementById(id).value.trim(); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

  function collect() {
    return {
      nombre: val("fNombre"),
      instagram: val("fInstagram"),
      email: val("fEmail").toLowerCase(),
      objetivo: window.otChips.objetivo || "",
      plan: planSelect.value,
      nivel: window.otChips.nivel || "",
      material: window.otChips.material || "",
      mensaje: val("fMensaje")
    };
  }
  function validateStep(n) {
    var d = collect();
    if (n === 1) {
      if (!d.nombre) return "Escribe tu nombre para poder dirigirnos a ti.";
      if (!d.instagram && !d.email) return "Deja tu Instagram o tu email para que Óscar pueda responderte.";
      if (d.email && !validEmail(d.email)) return "El email no parece válido, revísalo.";
      if (!d.objetivo) return "Elige tu objetivo principal.";
    }
    if (n === 2) {
      if (!d.plan) return "Elige un plan (puedes pedir solo información).";
    }
    if (n === 3) {
      if (!$("#fConsent").checked) return "Marca la casilla de aceptación para preparar tu solicitud.";
    }
    return "";
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c];
    });
  }
  function renderSummary() {
    var d = collect();
    var rows = [["Nombre", d.nombre], ["Instagram", d.instagram || "—"], ["Email", d.email || "—"],
      ["Objetivo", d.objetivo], ["Plan", d.plan], ["Nivel", d.nivel || "—"], ["Material", d.material || "—"]];
    $("#summaryBox").innerHTML = "<dl>" + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + escapeHtml(r[1]) + "</dd>"; }).join("") + "</dl>" +
      (d.mensaje ? "<p style='margin:12px 0 0;color:var(--muted)'>“" + escapeHtml(d.mensaje) + "”</p>" : "");
  }
  function makeCode() {
    var s = "";
    for (var i = 0; i < 6; i++) s += Math.floor(Math.random() * 10);
    return "OT-" + s;
  }
  function summaryText(d, code) {
    return "Hola Óscar, quiero información sobre la asesoría ON TRAINING.\n" +
      "Código de solicitud: " + code + "\nNombre: " + d.nombre +
      (d.instagram ? "\nInstagram: " + d.instagram : "") +
      (d.email ? "\nEmail: " + d.email : "") +
      "\nObjetivo: " + d.objetivo + "\nPlan: " + d.plan +
      (d.nivel ? "\nNivel: " + d.nivel : "") +
      (d.material ? "\nMaterial: " + d.material : "") +
      (d.mensaje ? "\nMi caso: " + d.mensaje : "");
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }
  window.otCopy = copyText;

  nextBtn.addEventListener("click", async function () {
    var problem = validateStep(current);
    if (problem) { err(problem); return; }
    if (current === 2) renderSummary();
    if (current === 3) {
      if (!db) { err("No se pudo conectar con el sistema de solicitudes. Inténtalo de nuevo más tarde."); return; }
      var d = collect();
      var code = makeCode();
      nextBtn.disabled = true;
      nextBtn.textContent = "Enviando…";
      formError.classList.remove("show");
      try {
        var saved = await db.from("consultation_requests").insert({
          request_code: code,
          full_name: d.nombre,
          email: d.email || null,
          instagram: d.instagram || null,
          goal: d.objetivo,
          experience: d.nivel || null,
          training_material: d.material || null,
          service_name_snapshot: d.plan,
          message: d.mensaje || null,
          privacy_consent: true,
          status: "new"
        });
        if (saved.error) throw saved.error;
        requestData = { data: d, code: code, fecha: new Date().toISOString() };
        $("#successCode").textContent = code;
        showStep(4);
        window.otToast("Solicitud enviada y guardada correctamente.");
      } catch (e) {
        err("No se pudo guardar tu solicitud. Comprueba tu conexión e inténtalo de nuevo. " + (e && e.message ? e.message : ""));
        nextBtn.disabled = false;
        nextBtn.textContent = "Reintentar envío";
      }
      return;
    }
    showStep(current + 1);
  });
  prevBtn.addEventListener("click", function () { if (current > 1) showStep(current - 1); });
  $("#copySummaryBtn").addEventListener("click", function () {
    if (!requestData) return;
    copyText(summaryText(requestData.data, requestData.code)).then(function () { window.otToast("Resumen copiado de nuevo."); });
  });
  showStep(1);

  /* ---------- Modal privacidad / legal ---------- */
  var modalBack = $("#modalBack"), modalTitle = $("#modalTitle"), modalBody = $("#modalBody");
  function openModal(title, html) { modalTitle.textContent = title; modalBody.innerHTML = html; modalBack.classList.add("open"); }
  function closeModal() { modalBack.classList.remove("open"); }
  $("#modalClose").addEventListener("click", closeModal);
  modalBack.addEventListener("click", function (e) { if (e.target === modalBack) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  $("#privacyBtn").addEventListener("click", function () {
    openModal("Privacidad", "<p>El formulario de solicitud envía los datos a la base de datos de ON TRAINING (Supabase) para que Óscar pueda gestionar y responder tu consulta.</p><ul>" +
      "<li>Se guardan tu nombre, los datos de contacto que facilites, tu objetivo, el plan que te interesa y la información adicional que escribas.</li>" +
      "<li>La solicitud solo es visible desde el panel administrativo autorizado de ON TRAINING.</li>" +
      "<li>Tu área de clientes guarda algunos registros de progreso en este dispositivo, según las funciones que utilices.</li>" +
      "<li>Enviar una solicitud no te obliga a contratar ningún servicio.</li></ul>" +
      "<p>Para solicitar acceso, rectificación o eliminación de los datos de tu consulta, contacta con Óscar en @oscar89_fit.</p>");
  });
  $("#legalBtn").addEventListener("click", function () {
    openModal("Aviso legal", "<p>ON TRAINING es la marca de asesoramiento deportivo online de Óscar (@oscar89_fit).</p>" +
      "<p>Los precios mostrados son los oficiales del servicio: 1 mes 70 €, 3 meses 180 €, 6 meses 350 € y 12 meses 500 €, con pago por transferencia bancaria o efectivo.</p>" +
      "<p>El contenido de esta web es informativo. Las calculadoras ofrecen estimaciones generales y no sustituyen el consejo de un profesional sanitario. La asesoría no garantiza resultados concretos: dependen de la constancia y circunstancias de cada persona.</p>" +
      "<p>Las fotografías de esta web son imágenes de ambiente deportivo; la identidad visual ON TRAINING pertenece a su titular.</p>");
  });
})();
