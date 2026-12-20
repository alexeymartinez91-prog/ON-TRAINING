/* ON TRAINING — área de clientes conectada a Supabase Auth + PostgreSQL */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var supabaseClient = window.supabase.createClient(window.OT_SUPABASE_URL, window.OT_SUPABASE_KEY);
  var session = null;
  var profile = null;

  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) {
    if (!iso) return "—";
    var p = String(iso).slice(0, 10).split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
  }
  function planMonths(plan) { return Number(plan) || 1; }
  function endDate(start, months) {
    var d = new Date(start + "T00:00:00");
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    return Math.max(0, Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000) + 1);
  }
  function showError(msg) {
    var el = $("#loginError");
    if (el) { el.textContent = msg; el.classList.add("show"); }
  }
  function clearError() {
    var el = $("#loginError");
    if (el) { el.textContent = ""; el.classList.remove("show"); }
  }
  function toast(msg) {
    if (window.otToast) window.otToast(msg);
    else alert(msg);
  }

  var loginBox = $("#clientLogin"), dash = $("#clientDash");
  var statusEl = $("#clientStatus"), topActions = $("#clientTopActions");
  var loginBtn = $("#loginBtn");

  async function loadProfile(user, code) {
    var q = supabaseClient.from("on_training_client_profiles")
      .select("*").eq("client_user_id", user.id);
    if (code) q = q.eq("client_code", code);
    var result = await q.maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new Error("No encontramos una ficha activa asociada a esta cuenta y código. Contacta con Óscar para que active tu acceso.");
    return result.data;
  }

  async function fetchProgress() {
    var r = await supabaseClient.from("on_training_progress_entries")
      .select("*").eq("client_user_id", session.user.id)
      .order("entry_date", { ascending: true });
    if (r.error) throw r.error;
    return r.data || [];
  }

  async function renderProgress() {
    var c = $("#progressList"), chart = $("#chartWrap");
    c.innerHTML = "";
    var rows = await fetchProgress();
    if (!rows.length) {
      c.innerHTML = "<li class='empty-note' style='display:block'>Aún no tienes registros. Guarda tu primer peso para empezar tu gráfica.</li>";
      chart.innerHTML = "";
      $("#dashWeight").textContent = "—";
      return;
    }
    var last = rows[rows.length - 1];
    $("#dashWeight").innerHTML = Number(last.weight_kg).toLocaleString("es-ES") + " <em>kg · " + fmtDate(last.entry_date) + "</em>";
    rows.slice().reverse().forEach(function (r) {
      var li = document.createElement("li");
      var span = document.createElement("span");
      var extra = [];
      if (r.waist_cm != null) extra.push("cintura " + r.waist_cm + " cm");
      if (r.sessions != null) extra.push(r.sessions + " sesiones");
      span.textContent = fmtDate(r.entry_date) + " · " + r.weight_kg + " kg" + (extra.length ? " · " + extra.join(" · ") : "");
      li.appendChild(span);
      c.appendChild(li);
    });
    if (rows.length >= 2) {
      var vals = rows.map(function (r) { return Number(r.weight_kg); });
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
      chart.innerHTML = "<svg viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none' role='img' aria-label='Gráfica de evolución de peso'><polyline points='" + pts + "' fill='none' stroke='#ffd400' stroke-width='2.5' stroke-linejoin='round'/>" + dots + "</svg><p style='color:var(--muted);font-size:.88rem;margin:6px 0 0'>Evolución total: <b style='color:#fff'>" + (Number(diff.replace(",", ".")) > 0 ? "+" : "") + diff + " kg</b> desde tu primer registro.</p>";
    } else {
      chart.innerHTML = "<p class='empty-note'>Con un segundo registro verás aquí tu gráfica de evolución.</p>";
    }
  }

  async function renderRequestedCheckin() {
    var box = $("#clientRequestedCheckin");
    if (!box || !session) return;
    var result = await supabaseClient.from("on_training_checkin_requests")
      .select("id,title,instructions,requested_items,due_date,created_at")
      .eq("client_user_id", session.user.id).eq("is_active", true)
      .order("created_at", { ascending: false });
    box.innerHTML = "";
    var heading = document.createElement("b");
    heading.textContent = "Indicaciones de Óscar";
    box.appendChild(heading);
    if (result.error || !result.data || !result.data.length) {
      var empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = result.error ? "No se pudieron cargar las indicaciones. Inténtalo más tarde." : "No tienes solicitudes adicionales pendientes.";
      box.appendChild(empty);
      return;
    }
    result.data.forEach(function (req) {
      var card = document.createElement("article");
      card.style.cssText = "margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:10px";
      var title = document.createElement("p");
      title.style.fontWeight = "700";
      title.textContent = req.title || "Solicitud de Óscar";
      card.appendChild(title);
      if (req.instructions) {
        var instructions = document.createElement("p");
        instructions.textContent = req.instructions;
        card.appendChild(instructions);
      }
      if (req.requested_items && req.requested_items.length) {
        var list = document.createElement("ul");
        req.requested_items.forEach(function (item) {
          var li = document.createElement("li"); li.textContent = item; list.appendChild(li);
        });
        card.appendChild(list);
      }
      if (req.due_date) {
        var due = document.createElement("small");
        due.style.color = "var(--muted)";
        due.textContent = "Fecha límite: " + fmtDate(req.due_date);
        card.appendChild(due);
      }
      var form = document.createElement("div");
      form.style.marginTop = "14px";
      form.innerHTML = "<div class='field'><label for='requestReplyMessage'>Mensaje para Óscar (opcional)</label><textarea id='requestReplyMessage' rows='3' placeholder='Escribe aquí tu respuesta o cualquier aclaración.'></textarea></div>" +
        "<div class='field'><label for='requestReplyFiles'>Adjuntar fotos, vídeos o documentos</label><input id='requestReplyFiles' type='file' accept='image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,application/pdf' multiple><p class='empty-note' style='margin-top:6px'>Hasta 6 archivos; máximo 25 MB cada uno. Solo tú y Óscar podréis acceder.</p></div>" +
        "<label class='checkline'><input id='requestReplyConsent' type='checkbox'><span>Autorizo compartir estos archivos con Óscar exclusivamente para mi seguimiento deportivo.</span></label>" +
        "<button class='btn btn-yellow btn-sm' id='sendRequestReplyBtn' type='button'>Enviar respuesta a Óscar</button><p class='empty-note' id='requestReplyStatus' role='status'></p>";
      card.appendChild(form);
      box.appendChild(card);
      $("#sendRequestReplyBtn", form).addEventListener("click", function () { submitRequestResponse(req.id, form); });
    });
  }

  async function submitRequestResponse(requestId, form) {
    if (!session) return;
    var message = ($("#requestReplyMessage", form).value || "").trim();
    var fileInput = $("#requestReplyFiles", form);
    var files = fileInput && fileInput.files ? Array.prototype.slice.call(fileInput.files) : [];
    var status = $("#requestReplyStatus", form);
    var button = $("#sendRequestReplyBtn", form);
    var allowed = ["image/jpeg","image/png","image/webp","image/heic","video/mp4","video/quicktime","application/pdf"];
    if (!message && !files.length) { status.textContent = "Escribe un mensaje o adjunta al menos un archivo."; return; }
    if (files.length > 6) { status.textContent = "Puedes adjuntar un máximo de 6 archivos."; return; }
    if (files.some(function (f) { return allowed.indexOf(f.type) === -1 || f.size > 26214400; })) {
      status.textContent = "Formatos admitidos: JPG, PNG, WEBP, HEIC, MP4, MOV o PDF; máximo 25 MB cada uno."; return;
    }
    if (files.length && !$("#requestReplyConsent", form).checked) {
      status.textContent = "Confirma el permiso de uso privado antes de adjuntar archivos."; return;
    }
    button.disabled = true;
    button.textContent = "Enviando…";
    var saved = await supabaseClient.from("on_training_request_responses")
      .insert({ request_id: requestId, client_user_id: session.user.id, message: message })
      .select("id").single();
    if (saved.error) {
      status.textContent = "No se pudo enviar la respuesta: " + saved.error.message;
      button.disabled = false; button.textContent = "Enviar respuesta a Óscar"; return;
    }
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      var path = session.user.id + "/requests/" + requestId + "/" + saved.data.id + "/" + Date.now() + "-" + i + "-" + safeName;
      var upload = await supabaseClient.storage.from("client-progress").upload(path, file, { upsert: false, contentType: file.type });
      if (upload.error) {
        status.textContent = "La respuesta se guardó, pero falló la subida de " + file.name + ": " + upload.error.message;
        button.disabled = false; button.textContent = "Reintentar envío"; return;
      }
      var meta = await supabaseClient.from("on_training_request_response_files").insert({
        response_id: saved.data.id, client_user_id: session.user.id, storage_path: path,
        file_name: file.name, mime_type: file.type, size_bytes: file.size
      });
      if (meta.error) {
        status.textContent = "El archivo se subió, pero no se pudo registrar: " + meta.error.message;
        button.disabled = false; button.textContent = "Reintentar envío"; return;
      }
    }
    toast("Respuesta enviada a Óscar" + (files.length ? " con " + files.length + " archivo(s)." : "."));
    await renderRequestedCheckin();
  }

  async function renderAssignedPlans() {
    var box = $("#clientAssignedPlans");
    if (!box || !session) return;
    box.innerHTML = "";
    var heading = document.createElement("h4");
    heading.textContent = "Mis planes";
    box.appendChild(heading);
    var result = await supabaseClient.from("on_training_assigned_plans")
      .select("id,plan_type,title,description,content,status,start_date,end_date,updated_at,storage_path,file_name")
      .eq("client_user_id", session.user.id).eq("status", "active")
      .order("updated_at", { ascending: false });
    if (result.error) {
      var error = document.createElement("p"); error.className = "empty-note";
      error.textContent = "No se pudieron cargar tus planes. Inténtalo de nuevo más tarde.";
      box.appendChild(error); return;
    }
    var rows = result.data || [];
    if (!rows.length) {
      var empty = document.createElement("p"); empty.className = "empty-note";
      empty.textContent = "Óscar todavía no te ha asignado planes. Cuando los publique, aparecerán aquí.";
      box.appendChild(empty); return;
    }
    for (var planIndex = 0; planIndex < rows.length; planIndex++) {
      var p = rows[planIndex];
      var card = document.createElement("article");
      card.style.cssText = "padding:14px;margin:10px 0;border:1px solid var(--line);border-radius:12px";
      var title = document.createElement("b");
      title.textContent = (p.plan_type === "training" ? "ENTRENAMIENTO · " : "NUTRICIÓN · ") + p.title;
      card.appendChild(title);
      if (p.description) {
        var desc = document.createElement("p"); desc.style.color = "var(--muted)";
        desc.textContent = p.description; card.appendChild(desc);
      }
      if (p.start_date || p.end_date) {
        var dates = document.createElement("small"); dates.style.color = "var(--muted)";
        dates.textContent = (p.start_date ? "Desde " + fmtDate(p.start_date) : "") + (p.end_date ? " · Hasta " + fmtDate(p.end_date) : "");
        card.appendChild(dates);
      }
      if (p.storage_path) {
        var signed = await supabaseClient.storage.from("client-progress").createSignedUrl(p.storage_path, 3600);
        if (!signed.error && signed.data && signed.data.signedUrl) {
          var download = document.createElement("a");
          download.href = signed.data.signedUrl;
          download.target = "_blank";
          download.rel = "noopener";
          download.textContent = "📄 Abrir / descargar PDF · " + (p.file_name || "Documento");
          download.className = "btn btn-yellow btn-sm";
          download.style.cssText = "display:inline-block;margin-top:12px";
          card.appendChild(download);
        } else {
          var unavailable = document.createElement("p");
          unavailable.className = "empty-note";
          unavailable.textContent = "El documento no está disponible en este momento.";
          card.appendChild(unavailable);
        }
      } else if (p.content) {
        var content = document.createElement("pre");
        content.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.65;margin:12px 0 0;color:var(--text)";
        content.textContent = p.content;
        card.appendChild(content);
      }
      box.appendChild(card);
    }
  }

  async function renderDash() {
    if (!session || !profile) return;
    loginBox.style.display = "none";
    dash.classList.add("show");
    statusEl.textContent = "Hola, " + profile.full_name + (profile.client_code ? " · " + profile.client_code : "");
    topActions.innerHTML = "";
    var out = document.createElement("button");
    out.className = "btn btn-ghost btn-sm";
    out.type = "button";
    out.textContent = "Cerrar sesión";
    out.addEventListener("click", async function () {
      await supabaseClient.auth.signOut();
      session = null; profile = null;
      dash.classList.remove("show");
      loginBox.style.display = "block";
      statusEl.textContent = "Acceso seguro con email y contraseña";
      topActions.innerHTML = "";
    });
    topActions.appendChild(out);
    var start = profile.start_date || todayISO();
    var months = planMonths(profile.plan);
    var finish = endDate(start, months);
    var dayNum = daysBetween(start, todayISO());
    var totalDays = Math.max(1, daysBetween(start, finish) - 1);
    $("#dashPlan").innerHTML = months + (months === 1 ? " mes" : " meses") + " <em>· hasta " + fmtDate(finish) + "</em>";
    $("#dashDays").innerHTML = Math.min(dayNum, totalDays) + " <em>de " + totalDays + "</em>";
    $("#pFecha").value = todayISO();
    await renderProgress();
    await renderRequestedCheckin();
    await renderAssignedPlans();
  }

  async function login() {
    clearError();
    var email = ($("#loginEmail").value || "").trim();
    var password = $("#loginPassword").value;
    var code = ($("#loginCode").value || "").trim().toUpperCase();
    if (!email || !password) { showError("Introduce tu email y contraseña."); return; }
    loginBtn.disabled = true;
    loginBtn.textContent = "Comprobando acceso…";
    try {
      var auth = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
      if (auth.error) throw auth.error;
      session = auth.data.session;
      var account = await supabaseClient.from("profiles").select("role").eq("id", auth.data.user.id).maybeSingle();
      if (!account.error && account.data && account.data.role === "admin") {
        if (loginBox) loginBox.style.display = "none";
        if (dash) {
          dash.style.display = "block";
          var clientGrid = dash.querySelector(".dash-grid");
          var clientPanels = dash.querySelectorAll(".dash-cols > .dash-panel:not(#otAdminPanel)");
          if (clientGrid) clientGrid.style.display = "none";
          clientPanels.forEach(function (item) { item.style.display = "none"; });
        }
        if (statusEl) statusEl.textContent = "Sesión de administrador activa.";
        return;
      }
      if (!code) throw new Error("Introduce también tu código de cliente.");
      profile = await loadProfile(auth.data.user, code);
      if (profile.status !== "active") throw new Error("Tu acceso está pausado o finalizado. Contacta con Óscar.");
      await renderDash();
    } catch (e) {
      await supabaseClient.auth.signOut();
      session = null; profile = null;
      showError(e.message || "No se ha podido iniciar sesión.");
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Entrar en mi panel";
    }
  }

  loginBtn.addEventListener("click", login);
  $("#loginPassword").addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });
  $("#loginCode").addEventListener("input", clearError);

  $("#addProgressBtn").addEventListener("click", async function () {
    if (!session) return;
    var date = $("#pFecha").value || todayISO();
    var weight = Number($("#pPeso").value);
    if (!weight || weight < 30 || weight > 300) { toast("Introduce un peso válido en kg."); return; }
    var waist = $("#pCintura").value ? Number($("#pCintura").value) : null;
    var sessions = $("#pSesiones").value !== "" ? Number($("#pSesiones").value) : 0;
    var result = await supabaseClient.from("on_training_progress_entries").upsert({
      client_user_id: session.user.id, entry_date: date, weight_kg: weight,
      waist_cm: waist, sessions: sessions
    }, { onConflict: "client_user_id,entry_date" });
    if (result.error) { toast("No se pudo guardar el registro: " + result.error.message); return; }
    $("#pPeso").value = ""; $("#pCintura").value = ""; $("#pSesiones").value = "";
    await renderProgress();
    toast("Registro guardado en tu cuenta.");
  });

  $("#sendCheckinBtn").addEventListener("click", async function () {
    if (!session) return;
    var feeling = (window.otChips && window.otChips.checkinSensacion) || "";
    var compliance = $("#cCumplimiento").value.trim();
    var notes = $("#cNota").value.trim();
    var fileInput = $("#checkinFiles");
    var files = fileInput && fileInput.files ? Array.prototype.slice.call(fileInput.files) : [];
    if (files.length > 6) { toast("Puedes adjuntar un máximo de 6 archivos."); return; }
    var allowed = ["image/jpeg","image/png","image/webp","image/heic","video/mp4","video/quicktime","application/pdf"];
    if (files.some(function (f) { return allowed.indexOf(f.type) === -1 || f.size > 26214400; })) {
      toast("Revisa los archivos: formatos admitidos JPG, PNG, WEBP, HEIC, MP4, MOV o PDF; máximo 25 MB cada uno."); return;
    }
    if (files.length && !$("#checkinPrivacyConsent").checked) {
      toast("Confirma el permiso de uso privado antes de adjuntar archivos."); return;
    }
    var result = await supabaseClient.from("on_training_weekly_checkins").insert({
      client_user_id: session.user.id, checkin_date: todayISO(),
      feeling: feeling, compliance_percent: compliance ? Number(compliance) : null, notes: notes,
      attachment_consent: files.length > 0
    }).select("id").single();
    if (result.error) { toast("No se pudo guardar el check-in: " + result.error.message); return; }
    var uploaded = [];
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      var path = session.user.id + "/" + result.data.id + "/" + Date.now() + "-" + i + "-" + safeName;
      var upload = await supabaseClient.storage.from("client-progress").upload(path, file, {
        upsert: false, contentType: file.type
      });
      if (upload.error) { toast("El check-in se guardó, pero falló la subida de " + file.name + ": " + upload.error.message); return; }
      var meta = await supabaseClient.from("on_training_checkin_files").insert({
        checkin_id: result.data.id, client_user_id: session.user.id, storage_path: path,
        file_name: file.name, mime_type: file.type, size_bytes: file.size
      });
      if (meta.error) { toast("El check-in se guardó, pero no se pudo registrar un archivo: " + meta.error.message); return; }
      uploaded.push(file.name);
    }
    if (fileInput) fileInput.value = "";
    var last = (await fetchProgress()).slice(-1)[0];
    var message = "Check-in semanal ON TRAINING\nCliente: " + profile.full_name + (profile.client_code ? " (" + profile.client_code + ")" : "") +
      "\nPlan: " + profile.plan + " meses" +
      (last ? "\nPeso actual: " + last.weight_kg + " kg (" + fmtDate(last.entry_date) + ")" : "") +
      (feeling ? "\nSemana: " + feeling : "") +
      (compliance ? "\nCumplimiento: " + compliance + "%" : "") +
      (notes ? "\nNota: " + notes : "");
    try {
      await navigator.clipboard.writeText(message);
      toast("Seguimiento guardado" + (uploaded.length ? " con " + uploaded.length + " archivo(s)" : "") + ". Se abre Instagram para avisar a Óscar.");
      window.open("https://ig.me/m/oscar89_fit", "_blank", "noopener");
    } catch (e) { toast("Seguimiento guardado. No se pudo copiar automáticamente; Óscar lo verá en su panel."); }
  });

  $("#exportBtn").addEventListener("click", async function () {
    if (!session) return;
    var progress = await fetchProgress();
    var checks = await supabaseClient.from("on_training_weekly_checkins").select("*")
      .eq("client_user_id", session.user.id).order("checkin_date", { ascending: true });
    var data = { profile: profile, progress: progress, checkins: checks.data || [] };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "on-training-" + (profile.client_code || "cliente") + ".json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  });

  (async function init() {
    statusEl.textContent = "Acceso seguro con email y contraseña";
    var auth = await supabaseClient.auth.getSession();
    if (auth.data && auth.data.session) {
      session = auth.data.session;
      try {
        var account = await supabaseClient.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
        if (!account.error && account.data && account.data.role === "admin") {
          if (loginBox) loginBox.style.display = "none";
          if (dash) {
          dash.style.display = "block";
          var clientGrid = dash.querySelector(".dash-grid");
          var clientPanels = dash.querySelectorAll(".dash-cols > .dash-panel:not(#otAdminPanel)");
          if (clientGrid) clientGrid.style.display = "none";
          clientPanels.forEach(function (item) { item.style.display = "none"; });
        }
          if (statusEl) statusEl.textContent = "Sesión de administrador activa.";
          return;
        }
        profile = await loadProfile(session.user);
        if (profile.status === "active") await renderDash();
        else await supabaseClient.auth.signOut();
      } catch (e) {
        await supabaseClient.auth.signOut();
        session = null; profile = null;
      }
    }
  })();
})();
