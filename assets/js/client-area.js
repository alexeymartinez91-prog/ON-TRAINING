/* ON TRAINING — área de clientes (panel local en el dispositivo) */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var LS_KEY = "ot_clients";
  var session = null; // {code, client}

  function loadAll() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveAll(all) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) {
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function daysBetween(a, b) {
    var ms = new Date(b + "T00:00:00") - new Date(a + "T00:00:00");
    return Math.max(0, Math.round(ms / 86400000) + 1);
  }
  function planMonths(plan) {
    if (plan.indexOf("12") === 0) return 12;
    if (plan.indexOf("6") === 0) return 6;
    if (plan.indexOf("3") === 0) return 3;
    return 1;
  }
  function endDate(start, months) {
    var d = new Date(start + "T00:00:00");
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  var loginBox = $("#clientLogin"), dash = $("#clientDash"),
    loginError = $("#loginError"), firstFields = $("#firstAccessFields"),
    statusEl = $("#clientStatus"), topActions = $("#clientTopActions");

  function setError(msg) { loginError.textContent = msg; loginError.classList.add("show"); }
  function clearError() { loginError.classList.remove("show"); }

  function currentCode() { return $("#loginCode").value.trim().toUpperCase(); }

  $("#loginCode").addEventListener("input", function () {
    clearError();
    var code = currentCode();
    var all = loadAll();
    firstFields.style.display = /^OT-\d{6}$/.test(code) && !all[code] ? "block" : "none";
  });

  $("#loginBtn").addEventListener("click", function () {
    clearError();
    var code = currentCode();
    if (!/^OT-\d{6}$/.test(code)) { setError("El código debe tener el formato OT-123456. Lo recibes al completar tu solicitud."); return; }
    var all = loadAll();
    if (!all[code]) {
      var name = $("#loginName").value.trim();
      if (!name) { firstFields.style.display = "block"; setError("Escribe tu nombre para crear tu panel con este código."); return; }
      var plan = $("#loginPlan").value;
      var start = $("#loginStart").value || todayISO();
      all[code] = { nombre: name, plan: plan, inicio: start, progreso: [], checkins: [] };
      saveAll(all);
      window.otToast("Panel creado. Bienvenido/a, " + name + ".");
    }
    session = { code: code, client: all[code] };
    try { localStorage.setItem("ot_session", code); } catch (e) {}
    renderDash();
  });

  function renderDash() {
    if (!session) return;
    var c = session.client;
    loginBox.style.display = "none";
    dash.classList.add("show");
    statusEl.textContent = "Hola, " + c.nombre + " · " + session.code;
    topActions.innerHTML = "";
    var out = document.createElement("button");
    out.className = "btn btn-ghost btn-sm"; out.type = "button"; out.textContent = "Cerrar sesión";
    out.addEventListener("click", function () {
      session = null;
      try { localStorage.removeItem("ot_session"); } catch (e) {}
      dash.classList.remove("show");
      loginBox.style.display = "block";
      statusEl.textContent = "Acceso con código OT";
      topActions.innerHTML = "";
    });
    topActions.appendChild(out);

    var months = planMonths(c.plan);
    var fin = endDate(c.inicio, months);
    var dayNum = daysBetween(c.inicio, todayISO());
    var totalDays = daysBetween(c.inicio, fin) - 1;
    $("#dashPlan").innerHTML = c.plan + " <em>· hasta " + fmtDate(fin) + "</em>";
    $("#dashDays").innerHTML = Math.min(dayNum, totalDays) + " <em>de " + totalDays + "</em>";
    var last = c.progreso.length ? c.progreso[c.progreso.length - 1] : null;
    $("#dashWeight").innerHTML = last ? String(last.peso).replace(".", ",") + " <em>kg · " + fmtDate(last.fecha) + "</em>" : "—";
    $("#pFecha").value = todayISO();
    renderProgress();
  }

  function renderProgress() {
    var c = session.client;
    var list = $("#progressList"), chart = $("#chartWrap");
    list.innerHTML = "";
    if (!c.progreso.length) {
      list.innerHTML = "<li class='empty-note' style='display:block'>Aún no tienes registros. Guarda tu primer peso para empezar tu gráfica.</li>";
      chart.innerHTML = "";
      return;
    }
    c.progreso.slice().reverse().forEach(function (r, revIdx) {
      var idx = c.progreso.length - 1 - revIdx;
      var li = document.createElement("li");
      var extra = [];
      if (r.cintura) extra.push("cintura " + r.cintura + " cm");
      if (r.sesiones !== "" && r.sesiones != null) extra.push(r.sesiones + " sesiones");
      li.innerHTML = "<span><b>" + fmtDate(r.fecha) + "</b> · " + String(r.peso).replace(".", ",") + " kg" + (extra.length ? " · " + extra.join(" · ") : "") + "</span>";
      var del = document.createElement("button");
      del.type = "button"; del.textContent = "Borrar";
      del.addEventListener("click", function () {
        var all = loadAll();
        all[session.code].progreso.splice(idx, 1);
        saveAll(all);
        session.client = all[session.code];
        renderDash();
      });
      li.appendChild(del);
      list.appendChild(li);
    });
    // Gráfica SVG de peso
    if (c.progreso.length >= 2) {
      var vals = c.progreso.map(function (r) { return parseFloat(r.peso); });
      var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      if (max - min < 1) { max += 0.5; min -= 0.5; }
      var W = 520, H = 120, pad = 14;
      var pts = vals.map(function (v, i) {
        var x = pad + (W - pad * 2) * (i / (vals.length - 1));
        var y = H - pad - (H - pad * 2) * ((v - min) / (max - min));
        return x.toFixed(1) + "," + y.toFixed(1);
      }).join(" ");
      var dots = vals.map(function (v, i) {
        var x = pad + (W - pad * 2) * (i / (vals.length - 1));
        var y = H - pad - (H - pad * 2) * ((v - min) / (max - min));
        return "<circle cx='" + x.toFixed(1) + "' cy='" + y.toFixed(1) + "' r='4' fill='#ffd400'/>";
      }).join("");
      var diff = (vals[vals.length - 1] - vals[0]).toFixed(1).replace(".", ",");
      chart.innerHTML = "<svg viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none' role='img' aria-label='Gráfica de evolución de peso'><polyline points='" + pts + "' fill='none' stroke='#ffd400' stroke-width='2.5' stroke-linejoin='round'/>" + dots + "</svg>" +
        "<p style='color:var(--muted);font-size:.88rem;margin:6px 0 0'>Evolución total: <b style='color:#fff'>" + (diff > 0 ? "+" : "") + diff + " kg</b> desde tu primer registro.</p>";
    } else {
      chart.innerHTML = "<p class='empty-note'>Con un segundo registro verás aquí tu gráfica de evolución.</p>";
    }
  }

  $("#addProgressBtn").addEventListener("click", function () {
    if (!session) return;
    var fecha = $("#pFecha").value || todayISO();
    var peso = parseFloat($("#pPeso").value);
    if (!peso || peso < 30 || peso > 300) { window.otToast("Introduce un peso válido en kg."); return; }
    var cintura = $("#pCintura").value ? parseFloat($("#pCintura").value) : null;
    var sesiones = $("#pSesiones").value !== "" ? parseInt($("#pSesiones").value, 10) : null;
    var all = loadAll();
    var prog = all[session.code].progreso;
    var existing = -1;
    prog.forEach(function (r, i) { if (r.fecha === fecha) existing = i; });
    var rec = { fecha: fecha, peso: peso, cintura: cintura, sesiones: sesiones };
    if (existing >= 0) prog[existing] = rec; else prog.push(rec);
    prog.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    saveAll(all);
    session.client = all[session.code];
    $("#pPeso").value = ""; $("#pCintura").value = ""; $("#pSesiones").value = "";
    renderDash();
    window.otToast("Registro guardado: " + String(peso).replace(".", ",") + " kg el " + fmtDate(fecha) + ".");
  });

  $("#sendCheckinBtn").addEventListener("click", function () {
    if (!session) return;
    var c = session.client;
    var sensacion = (window.otChips && window.otChips.checkinSensacion) || "";
    var cumplimiento = $("#cCumplimiento").value.trim();
    var nota = $("#cNota").value.trim();
    var last = c.progreso.length ? c.progreso[c.progreso.length - 1] : null;
    var text = "Check-in semanal ON TRAINING\nCliente: " + c.nombre + " (" + session.code + ")\nPlan: " + c.plan +
      (last ? "\nPeso actual: " + String(last.peso).replace(".", ",") + " kg (" + fmtDate(last.fecha) + ")" : "") +
      (sensacion ? "\nSemana: " + sensacion : "") +
      (cumplimiento ? "\nCumplimiento: " + cumplimiento + "%" : "") +
      (nota ? "\nNota: " + nota : "");
    var all = loadAll();
    all[session.code].checkins.push({ fecha: todayISO(), sensacion: sensacion, cumplimiento: cumplimiento, nota: nota });
    saveAll(all);
    session.client = all[session.code];
    window.otCopy(text).then(function () {
      window.otToast("Check-in copiado. Se abre Instagram: pégalo en el chat de Óscar.");
      setTimeout(function () { window.open("https://ig.me/m/oscar89_fit", "_blank"); }, 600);
    });
  });

  $("#exportBtn").addEventListener("click", function () {
    if (!session) return;
    var blob = new Blob([JSON.stringify(session.client, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "on-training-" + session.code + ".json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    window.otToast("Tus datos se han descargado.");
  });

  /* Restaurar sesión / prellenar código de la solicitud */
  (function init() {
    var lastCode = null, sessCode = null;
    try {
      lastCode = localStorage.getItem("ot_last_code");
      sessCode = localStorage.getItem("ot_session");
    } catch (e) {}
    var all = loadAll();
    if (sessCode && all[sessCode]) {
      session = { code: sessCode, client: all[sessCode] };
      renderDash();
      return;
    }
    if (lastCode) {
      $("#loginCode").value = lastCode;
      $("#loginCode").dispatchEvent(new Event("input"));
      try {
        var req = JSON.parse(localStorage.getItem("ot_request") || "null");
        if (req && req.data && req.data.nombre) $("#loginName").value = req.data.nombre;
        if (req && req.data && req.data.plan) {
          var p = req.data.plan;
          var sel = $("#loginPlan");
          for (var i = 0; i < sel.options.length; i++) {
            if (p.indexOf(sel.options[i].value) === 0) sel.selectedIndex = i;
          }
        }
      } catch (e) {}
      $("#loginStart").value = todayISO();
    }
  })();
})();
