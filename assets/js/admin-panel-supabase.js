/* ON TRAINING — panel administrativo. La autorización real se aplica mediante RLS en Supabase. */
(function () {
  "use strict";
  if (!window.supabase || !window.OT_SUPABASE_URL || !window.OT_SUPABASE_KEY) return;
  var db = window.supabase.createClient(window.OT_SUPABASE_URL, window.OT_SUPABASE_KEY);
  var panel = document.getElementById("otAdminPanel");
  if (!panel) return;
  var currentUser = null;
  var clientsCache = [];
  var editingClientId = null;
  var editingPlanId = null;

  function $(id) { return document.getElementById(id); }
  function msg(text, error) {
    var el = $("otAdminMessage");
    if (!el) return;
    el.textContent = text || "";
    el.style.color = error ? "#ff7777" : "#b9e6b9";
  }
  function planMsg(text, error) {
    var el = $("otPlanMessage");
    if (!el) { msg(text, error); return; }
    el.textContent = text || "";
    el.style.display = text ? "block" : "none";
    el.style.color = error ? "#ff7777" : "#b9e6b9";
    if (text) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c];
    });
  }
  function dateValue(v) { return v ? String(v).slice(0, 10) : ""; }

  async function checkAdmin(user) {
    currentUser = user || null;
    panel.style.display = "none";
    if (!user) return;
    var role = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (role.error || !role.data || role.data.role !== "admin") return;
    panel.style.display = "block";
    await refresh();
  }

  async function refresh() {
    if (!currentUser) return;
    msg("Actualizando datos…");
    var result = await db.from("on_training_client_profiles").select("*").order("created_at", { ascending: false });
    if (result.error) { msg("No se pudieron cargar los clientes: " + result.error.message, true); return; }
    clientsCache = result.data || [];
    $("otAdminTotal").textContent = String(clientsCache.length);
    $("otAdminActive").textContent = String(clientsCache.filter(function (c) { return c.status === "active"; }).length);

    var notices = await db.from("notifications").select("id,title,body,is_read,created_at")
      .eq("profile_id", currentUser.id).eq("is_read", false)
      .order("created_at", { ascending: false }).limit(10);
    $("otAdminNotifications").innerHTML = notices.error
      ? "<p class='empty-note'>No se pudieron cargar los avisos: " + esc(notices.error.message) + "</p>"
      : notices.data && notices.data.length
        ? notices.data.map(function (n) {
            return "<article style='padding:10px 12px;margin:7px 0;border:1px solid var(--line);border-radius:10px'><b>" + esc(n.title) + "</b><p style='margin:4px 0;color:var(--muted)'>" + esc(n.body || "") + "</p><small>" + esc(dateValue(n.created_at)) + "</small></article>";
          }).join("")
        : "<p class='empty-note'>No tienes avisos pendientes.</p>";

    await renderConsultationRequests();

    var checks = await db.from("on_training_weekly_checkins")
      .select("id,client_user_id,checkin_date,feeling,compliance_percent,notes")
      .order("checkin_date", { ascending: false }).limit(12);
    if (checks.error) {
      $("otAdminCheckins").textContent = "—";
      $("otAdminCheckinList").innerHTML = "<p class='empty-note'>No se pudieron cargar los check-ins: " + esc(checks.error.message) + "</p>";
    } else {
      var rows = checks.data || [];
      $("otAdminCheckins").textContent = String(rows.length);
      var checkinFilter = $("otAdminCheckinClientFilter");
      if (checkinFilter) {
        var previousClient = checkinFilter.value;
        var checkinClients = rows.map(function (r) { return clientsCache.find(function (c) { return c.client_user_id === r.client_user_id; }); })
          .filter(function (c, i, all) { return !!c && all.indexOf(c) === i; });
        checkinFilter.innerHTML = "<option value='all'>Todos los clientes</option>" + checkinClients.map(function (c) {
          return "<option value='" + esc(c.client_user_id) + "'>" + esc(c.full_name) + " · " + esc(c.client_code || "") + "</option>";
        }).join("");
        if (previousClient && Array.prototype.some.call(checkinFilter.options, function (o) { return o.value === previousClient; })) checkinFilter.value = previousClient;
      }
      var attachmentResults = await Promise.all(rows.map(async function (r) {
        var found = await db.from("on_training_checkin_files")
          .select("file_name,mime_type,storage_path").eq("checkin_id", r.id);
        var links = [];
        for (var j = 0; j < (found.data || []).length; j++) {
          var item = found.data[j];
          var signed = await db.storage.from("client-progress").createSignedUrl(item.storage_path, 3600);
          if (!signed.error && signed.data && signed.data.signedUrl) {
            links.push("<a href='" + esc(signed.data.signedUrl) + "' target='_blank' rel='noopener' style='color:var(--yellow);display:inline-block;margin:4px 10px 4px 0'>" + esc(item.file_name) + "</a>");
          }
        }
        return { id: r.id, links: links };
      }));
      function renderCheckinRows() {
        var selectedClient = checkinFilter ? checkinFilter.value : "all";
        var visibleRows = rows.filter(function (r) { return selectedClient === "all" || r.client_user_id === selectedClient; });
        $("otAdminCheckinList").innerHTML = visibleRows.length ? visibleRows.map(function (r) {
          var c = clientsCache.find(function (x) { return x.client_user_id === r.client_user_id; });
          var files = attachmentResults.find(function (x) { return x.id === r.id; });
          return "<article class='progress-list' style='padding:12px;margin:8px 0;border:1px solid var(--line);border-radius:10px'>" +
            "<b>" + esc(c ? c.full_name : "Cliente") + "</b> · " + esc(r.checkin_date) +
            "<p style='margin:5px 0;color:var(--muted)'>" + esc(r.feeling || "Sin valoración") +
            (r.compliance_percent != null ? " · Cumplimiento " + esc(r.compliance_percent) + "%" : "") +
            "</p><p style='margin:0'>" + esc(r.notes || "Sin notas") + "</p>" +
            (files && files.links.length ? "<p style='margin:8px 0 0'><b>Archivos:</b> " + files.links.join("") + "</p>" : "") +
            "</article>";
        }).join("") : "<p class='empty-note'>" + (rows.length ? "No hay check-ins recientes para este cliente." : "Todavía no hay check-ins.") + "</p>";
      }
      if (checkinFilter) checkinFilter.onchange = renderCheckinRows;
      renderCheckinRows();
    }
    var requestSelect = $("otAdminRequestClient");
    if (requestSelect) {
      var selectedRequestClient = requestSelect.value;
      var linkedClients = clientsCache.filter(function (c) { return !!c.client_user_id; });
      var activeUnlinked = clientsCache.filter(function (c) { return c.status === "active" && !c.client_user_id; });
      requestSelect.innerHTML = "<option value=''>Selecciona un cliente</option>" + linkedClients.map(function (c) {
        return "<option value='" + esc(c.client_user_id) + "'>" + esc(c.full_name) + " · " + esc(c.client_code || "") + "</option>";
      }).join("");
      if (selectedRequestClient) requestSelect.value = selectedRequestClient;
      var requestHelp = $("otAdminRequestClientHelp");
      if (requestHelp) {
        if (activeUnlinked.length) {
          requestHelp.innerHTML = "<strong>" + activeUnlinked.length + (activeUnlinked.length === 1 ? " cliente activo" : " clientes activos") + " sin cuenta vinculada.</strong> " +
            "No " + (activeUnlinked.length === 1 ? "aparece" : "aparecen") + " en el selector porque todavía no " +
            (activeUnlinked.length === 1 ? "tiene" : "tienen") + " acceso al área de cliente. Cuando el cliente cree su cuenta y se vincule a su ficha, podrás enviarle solicitudes.";
          requestHelp.style.display = "block";
        } else if (!linkedClients.length) {
          requestHelp.textContent = "Todavía no hay clientes con cuenta vinculada. Para enviar una solicitud, primero debe existir una ficha de cliente y estar vinculada a su cuenta de acceso.";
          requestHelp.style.display = "block";
        } else {
          requestHelp.textContent = "Solo aparecen clientes con una cuenta de acceso vinculada. Los clientes sin cuenta todavía no pueden recibir solicitudes.";
          requestHelp.style.display = "block";
        }
      }
    }
    var planSelect = $("otPlanClient");
    if (planSelect) {
      var selectedPlanClient = planSelect.value;
      planSelect.innerHTML = "<option value=''>Selecciona un cliente</option>" + clientsCache.filter(function (c) { return !!c.client_user_id; }).map(function (c) {
        return "<option value='" + esc(c.client_user_id) + "'>" + esc(c.full_name) + " · " + esc(c.client_code || "") + "</option>";
      }).join("");
      if (selectedPlanClient) planSelect.value = selectedPlanClient;
    }
    await renderPlans();

    var requests = await db.from("on_training_checkin_requests").select("*").order("updated_at", { ascending: false });
    if (requests.error) {
      $("otAdminRequests").innerHTML = "<p class='empty-note'>No se pudieron cargar las solicitudes: " + esc(requests.error.message) + "</p>";
    }
    var requestCards = await Promise.all((requests.error ? [] : (requests.data || [])).map(async function (r) {
      var owner = clientsCache.find(function (c) { return c.client_user_id === r.client_user_id; });
      var responses = await db.from("on_training_request_responses").select("*")
        .eq("request_id", r.id).order("created_at", { ascending: false });
      var responseCards = responses.error ? [] : await Promise.all((responses.data || []).map(async function (response) {
        var filesResult = await db.from("on_training_request_response_files")
          .select("file_name,storage_path").eq("response_id", response.id);
        var links = [];
        for (var k = 0; k < (filesResult.data || []).length; k++) {
          var file = filesResult.data[k];
          var signed = await db.storage.from("client-progress").createSignedUrl(file.storage_path, 3600);
          if (!signed.error && signed.data && signed.data.signedUrl) {
            links.push("<a href='" + esc(signed.data.signedUrl) + "' target='_blank' rel='noopener' style='color:var(--yellow);display:inline-block;margin:4px 10px 4px 0'>" + esc(file.file_name) + "</a>");
          }
        }
        return "<div style='margin-top:9px;padding:9px;border-left:3px solid var(--yellow);background:rgba(255,255,255,.03)'><small>" + esc(dateValue(response.created_at)) + " · Respuesta del cliente</small>" +
          (response.message ? "<p style='margin:5px 0'>" + esc(response.message) + "</p>" : "") +
          (filesResult.error ? "<p class='empty-note'>No se pudieron cargar los archivos: " + esc(filesResult.error.message) + "</p>" : (links.length ? "<p style='margin:4px 0'><b>Archivos:</b> " + links.join("") + "</p>" : "<p class='empty-note'>Sin archivos adjuntos.</p>")) + "</div>";
      }));
      return "<article style='padding:12px;margin:7px 0;border:1px solid var(--line);border-radius:10px'><div style='display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap'><b>" + esc(owner ? owner.full_name : "Cliente") + "</b><small>" + (r.is_active ? "Pendiente" : "Archivada") + " · " + esc(dateValue(r.created_at)) + "</small></div><b>" + esc(r.title) + "</b>" +
        "<p style='margin:5px 0;color:var(--muted)'>" + esc(r.instructions || "") + "</p><p style='margin:0'>" +
        esc((r.requested_items || []).join(" · ")) + (r.due_date ? " · Límite: " + esc(dateValue(r.due_date)) : "") + "</p>" +
        (responses.error ? "<p class='empty-note' style='margin-top:8px'>No se pudieron cargar las respuestas: " + esc(responses.error.message) + "</p>" : (responseCards.length ? "<div style='margin-top:10px'><b>Respuestas recibidas</b>" + responseCards.join("") + "</div>" : "<p class='empty-note' style='margin-top:8px'>Aún no hay respuestas del cliente.</p>")) +
        (r.is_active ? "<div style='margin-top:10px'><button class='btn btn-ghost btn-sm' type='button' data-archive-request='" + esc(r.id) + "'>Archivar solicitud</button></div>" : "") + "</article>";
    }));
    $("otAdminRequests").innerHTML = requestCards.length ? requestCards.join("") : "<p class='empty-note'>Todavía no hay solicitudes personalizadas.</p>";
    Array.prototype.forEach.call(document.querySelectorAll("[data-archive-request]"), function (button) {
      button.addEventListener("click", async function () {
        if (!currentUser || !window.confirm("¿Archivar esta solicitud? El historial y sus respuestas se conservarán.")) return;
        button.disabled = true;
        var saved = await db.from("on_training_checkin_requests")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("id", button.getAttribute("data-archive-request"));
        if (saved.error) { button.disabled = false; msg("No se pudo archivar: " + saved.error.message, true); return; }
        msg("Solicitud archivada. El historial se ha conservado.");
        await refresh();
      });
    });

    renderClientList();
    Array.prototype.forEach.call(document.querySelectorAll("[data-edit-client]"), function (button) {
      button.addEventListener("click", function () {
        var c = clientsCache[Number(button.getAttribute("data-edit-client"))];
        if (!c) return;
        editingClientId = c.id || null;
        $("otAdminUid").value = c.client_user_id || "";
        $("otAdminCode").value = c.client_code || "";
        $("otAdminName").value = c.full_name || "";
        $("otAdminEmail").value = c.email || "";
        $("otAdminPlan").value = String(c.plan || "3");
        $("otAdminStart").value = dateValue(c.start_date);
        $("otAdminStatus").value = c.status || "active";
        msg("Ficha cargada. Modifica los datos y pulsa Guardar ficha.");
        $("otAdminUid").scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
    msg("Panel actualizado.");
  }

  function renderClientList() {
    var target = $("otAdminClients");
    if (!target) return;
    var search = ($("otAdminClientSearch") && $("otAdminClientSearch").value || "").trim().toLowerCase();
    var status = $("otAdminClientStatus") ? $("otAdminClientStatus").value : "all";
    var filtered = clientsCache.filter(function (c) {
      var haystack = [c.full_name, c.email, c.client_code, c.status, c.plan].join(" ").toLowerCase();
      return (!search || haystack.indexOf(search) !== -1) && (status === "all" || c.status === status);
    });
    target.innerHTML = filtered.length ? filtered.map(function (c) {
      var index = clientsCache.indexOf(c);
      var stateLabel = c.status === "active" ? "Activo" : c.status === "paused" ? "Pausado" : c.status === "completed" ? "Finalizado" : (c.status || "Sin estado");
      return "<article style=\"display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--line)\">" +
        "<div><b>" + esc(c.full_name) + "</b><p style=\"margin:4px 0;color:var(--muted);font-size:.88rem\">" +
        esc(c.email) + " · " + esc(c.client_code) + " · " + esc(c.plan) + " meses · " + esc(stateLabel) +
        "</p></div><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-edit-client=\"" + index + "\">Editar</button></article>";
    }).join("") : "<p class=\"empty-note\">" + (clientsCache.length ? "No hay clientes que coincidan con la búsqueda y el filtro." : "No hay clientes todavía. Crea la primera ficha arriba.") + "</p>";
  }

  var clientSearch = $("otAdminClientSearch");
  var clientStatus = $("otAdminClientStatus");
  if (clientSearch) clientSearch.addEventListener("input", renderClientList);
  if (clientStatus) clientStatus.addEventListener("change", renderClientList);

  async function renderConsultationRequests() {
    var target = $("otAdminLeads");
    if (!target) return;
    var result = await db.from("consultation_requests")
      .select("id,request_code,full_name,email,instagram,goal,experience,training_material,service_name_snapshot,message,status,created_at")
      .order("created_at", { ascending: false }).limit(50);
    if (result.error) {
      target.innerHTML = "<p class='empty-note'>No se pudieron cargar las solicitudes: " + esc(result.error.message) + "</p>";
      return;
    }
    var rows = result.data || [];
    var labels = { new: "Nueva", contacted: "Contactado", converted: "Convertido", rejected: "No interesado", archived: "Archivada" };
    target.innerHTML = rows.length ? rows.map(function (r) {
      var contact = [];
      if (r.email) contact.push("<a href='mailto:" + esc(r.email) + "' style='color:var(--yellow)'>" + esc(r.email) + "</a>");
      if (r.instagram) contact.push(esc(r.instagram));
      var details = [
        r.goal ? "<p><b>Objetivo:</b> " + esc(r.goal) + "</p>" : "",
        r.service_name_snapshot ? "<p><b>Plan:</b> " + esc(r.service_name_snapshot) + "</p>" : "",
        r.experience ? "<p><b>Nivel:</b> " + esc(r.experience) + "</p>" : "",
        r.training_material ? "<p><b>Material:</b> " + esc(r.training_material) + "</p>" : "",
        r.message ? "<p><b>Mensaje:</b> " + esc(r.message) + "</p>" : ""
      ].join("");
      return "<article data-lead-card='" + esc(r.id) + "' style='padding:13px;margin:9px 0;border:1px solid var(--line);border-radius:12px'>" +
        "<div style='display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap'><b>" + esc(r.full_name) + "</b><small>" + esc(r.request_code || "") + " · " + esc(dateValue(r.created_at)) + "</small></div>" +
        "<p style='margin:6px 0;color:var(--muted)'>" + (contact.length ? contact.join(" · ") : "Sin datos de contacto") + "</p>" +
        details +
        "<div style='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px'>" +
        "<label style='font-size:.85rem' for='leadStatus-" + esc(r.id) + "'>Estado</label>" +
        "<select id='leadStatus-" + esc(r.id) + "' data-lead-status style='max-width:190px'>" +
        ["new","contacted","converted","rejected","archived"].map(function (v) {
          return "<option value='" + v + "'" + (r.status === v ? " selected" : "") + ">" + labels[v] + "</option>";
        }).join("") + "</select>" +
        "<button class='btn btn-ghost btn-sm' type='button' data-save-lead='" + esc(r.id) + "'>Guardar estado</button>" +
        "</div></article>";
    }).join("") : "<p class='empty-note'>Todavía no has recibido solicitudes desde la web.</p>";

    Array.prototype.forEach.call(target.querySelectorAll("[data-save-lead]"), function (button) {
      button.addEventListener("click", async function () {
        var card = button.closest("[data-lead-card]");
        var id = button.getAttribute("data-save-lead");
        var status = card && card.querySelector("[data-lead-status]") ? card.querySelector("[data-lead-status]").value : "";
        if (!status) return;
        button.disabled = true;
        var saved = await db.from("consultation_requests")
          .update({ status: status, updated_at: new Date().toISOString() }).eq("id", id);
        button.disabled = false;
        if (saved.error) { msg("No se pudo actualizar el estado: " + saved.error.message, true); return; }
        msg("Estado de la solicitud actualizado.");
        await renderConsultationRequests();
      });
    });
  }

  async function saveClient() {
    if (!currentUser) return;
    msg("");
    var uid = $("otAdminUid").value.trim();
    var code = $("otAdminCode").value.trim().toUpperCase();
    var name = $("otAdminName").value.trim();
    var email = $("otAdminEmail").value.trim();
    var plan = $("otAdminPlan").value;
    if (!code || !name || !email) { msg("Completa código, nombre y email. El UUID es opcional.", true); return; }
    if (uid && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uid)) { msg("El UUID no tiene un formato válido. Déjalo vacío si el cliente aún no tiene cuenta.", true); return; }
    if (!/^OT-[A-Z0-9-]{4,20}$/.test(code)) { msg("El código debe tener formato OT-XXXXXX.", true); return; }
    var payload = {
      client_user_id: uid || null,
      client_code: code,
      full_name: name,
      email: email,
      plan: plan,
      start_date: $("otAdminStart").value || new Date().toISOString().slice(0, 10),
      status: $("otAdminStatus").value
    };
    var query = editingClientId
      ? db.from("on_training_client_profiles").update(payload).eq("id", editingClientId)
      : db.from("on_training_client_profiles").insert(payload);
    var result = await query;
    if (result.error) { msg("No se pudo guardar: " + result.error.message, true); return; }
    editingClientId = null;
    $("otAdminUid").value = "";
    $("otAdminCode").value = "";
    $("otAdminName").value = "";
    $("otAdminEmail").value = "";
    msg("Ficha guardada correctamente." + (uid ? " Cuenta vinculada." : " Podrás vincular la cuenta más adelante."));
    await refresh();
  }


  async function renderPlans() {
    var target = $("otAdminPlans");
    if (!target) return;
    var result = await db.from("on_training_assigned_plans").select("*").order("updated_at", { ascending: false });
    if (result.error) {
      target.innerHTML = "<p class='empty-note'>No se pudieron cargar los planes: " + esc(result.error.message) + "</p>";
      return;
    }
    var rows = result.data || [];
    var cards = await Promise.all(rows.map(async function (p, index) {
      var owner = clientsCache.find(function (c) { return c.client_user_id === p.client_user_id; });
      var type = p.plan_type === "training" ? "Entrenamiento" : "Nutrición";
      var status = p.status === "active" ? "Publicado" : p.status === "draft" ? "Borrador" : "Archivado";
      var link = "";
      if (p.storage_path) {
        var signed = await db.storage.from("client-progress").createSignedUrl(p.storage_path, 3600);
        if (!signed.error && signed.data && signed.data.signedUrl) {
          link = "<p style='margin:8px 0'><a href='" + esc(signed.data.signedUrl) + "' target='_blank' rel='noopener' style='color:var(--yellow)'>📄 Ver PDF · " + esc(p.file_name || "Documento") + "</a></p>";
        }
      }
      return "<article style='padding:13px;margin:9px 0;border:1px solid var(--line);border-radius:12px'>" +
        "<div style='display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap'><b>" + esc(p.title) + "</b><small>" + type + " · " + status + "</small></div>" +
        "<p style='margin:5px 0;color:var(--muted)'>" + esc(owner ? owner.full_name : "Cliente") + (p.start_date ? " · Desde " + esc(dateValue(p.start_date)) : "") + (p.end_date ? " · Hasta " + esc(dateValue(p.end_date)) : "") + "</p>" +
        (p.description ? "<p style='margin:5px 0'>" + esc(p.description) + "</p>" : "") + link +
        "<button class='btn btn-ghost btn-sm' type='button' data-edit-plan='" + index + "'>Editar / sustituir PDF</button> " +
        (p.status !== "archived" ? "<button class='btn btn-ghost btn-sm' type='button' data-archive-plan='" + esc(p.id) + "'>Archivar</button>" : "") +
        "</article>";
    }));
    target.innerHTML = cards.length ? cards.join("") : "<p class='empty-note'>Todavía no hay planes asignados.</p>";
    Array.prototype.forEach.call(target.querySelectorAll("[data-edit-plan]"), function (button) {
      button.addEventListener("click", function () {
        var p = rows[Number(button.getAttribute("data-edit-plan"))];
        if (!p) return;
        editingPlanId = p.id;
        $("otPlanClient").value = p.client_user_id;
        $("otPlanType").value = p.plan_type;
        $("otPlanTitle").value = p.title || "";
        $("otPlanDescription").value = p.description || "";
        $("otPlanStatus").value = p.status === "active" ? "active" : "draft";
        $("otPlanStart").value = dateValue(p.start_date);
        $("otPlanEnd").value = dateValue(p.end_date);
        $("otPlanPdf").value = "";
        $("otPlanSave").textContent = "Guardar cambios";
        $("otPlanTitle").scrollIntoView({ behavior: "smooth", block: "center" });
        msg("Plan cargado. Si eliges otro PDF, sustituirá al actual; si lo dejas vacío, se conservará.");
      });
    });
    Array.prototype.forEach.call(target.querySelectorAll("[data-archive-plan]"), function (button) {
      button.addEventListener("click", async function () {
        if (!window.confirm("¿Archivar este plan? El cliente dejará de verlo.")) return;
        var saved = await db.from("on_training_assigned_plans").update({ status: "archived", updated_at: new Date().toISOString() }).eq("id", button.getAttribute("data-archive-plan"));
        if (saved.error) { msg("No se pudo archivar: " + saved.error.message, true); return; }
        await renderPlans();
      });
    });
  }

  function resetPlanForm() {
    editingPlanId = null;
    ["otPlanTitle","otPlanDescription","otPlanStart","otPlanEnd"].forEach(function (id) { $(id).value = ""; });
    $("otPlanPdf").value = "";
    $("otPlanClient").value = "";
    $("otPlanType").value = "training";
    $("otPlanStatus").value = "active";
    $("otPlanSave").textContent = "Asignar PDF";
  }

  async function savePlan() {
    if (!currentUser) return;
    var clientId = $("otPlanClient").value;
    var title = $("otPlanTitle").value.trim();
    var file = $("otPlanPdf").files && $("otPlanPdf").files[0];
    if (!clientId) { planMsg("Selecciona un cliente con cuenta vinculada.", true); return; }
    if (title.length < 3) { planMsg("Escribe un nombre para el plan (mínimo 3 caracteres).", true); return; }
    if (file && (file.type !== "application/pdf" || !/\.pdf$/i.test(file.name))) { planMsg("Solo se admiten archivos PDF.", true); return; }
    if (file && file.size > 26214400) { planMsg("El PDF supera el límite de 25 MB.", true); return; }
    if (!file && !editingPlanId) { planMsg("Selecciona el PDF del plan que vas a asignar.", true); return; }
    if (!file && editingPlanId) {
      var currentOwner = await db.from("on_training_assigned_plans").select("client_user_id").eq("id", editingPlanId).maybeSingle();
      if (currentOwner.error) { planMsg("No se pudo comprobar el cliente del plan: " + currentOwner.error.message, true); return; }
      if (currentOwner.data && currentOwner.data.client_user_id !== clientId) {
        planMsg("Si cambias el plan a otro cliente, selecciona también el PDF para volver a guardarlo en su espacio privado.", true); return;
      }
    }
    var existing = null;
    if (editingPlanId) {
      var old = await db.from("on_training_assigned_plans").select("storage_path,file_name,mime_type,size_bytes").eq("id", editingPlanId).maybeSingle();
      if (old.error) { planMsg("No se pudo comprobar el plan actual: " + old.error.message, true); return; }
      existing = old.data;
    }
    var planType = $("otPlanType").value;
    var path = existing && existing.storage_path ? existing.storage_path : null;
    var oldPath = path;
    if (file) {
      path = clientId + "/plans/" + planType + "/" + crypto.randomUUID() + ".pdf";
      var upload = await db.storage.from("client-progress").upload(path, file, { contentType: "application/pdf", upsert: false });
      if (upload.error) { planMsg("No se pudo subir el PDF: " + upload.error.message, true); return; }
    }
    var payload = {
      client_user_id: clientId,
      plan_type: planType,
      title: title,
      description: $("otPlanDescription").value.trim(),
      content: "",
      status: $("otPlanStatus").value,
      start_date: $("otPlanStart").value || null,
      end_date: $("otPlanEnd").value || null,
      created_by: currentUser.id,
      updated_at: new Date().toISOString(),
      storage_path: path,
      file_name: file ? file.name : (existing && existing.file_name),
      mime_type: file ? "application/pdf" : (existing && existing.mime_type),
      size_bytes: file ? file.size : (existing && existing.size_bytes)
    };
    if (payload.start_date && payload.end_date && payload.end_date < payload.start_date) {
      if (file && path) await db.storage.from("client-progress").remove([path]);
      planMsg("La fecha final no puede ser anterior a la fecha inicial.", true); return;
    }
    var query = editingPlanId
      ? db.from("on_training_assigned_plans").update(payload).eq("id", editingPlanId)
      : db.from("on_training_assigned_plans").insert(payload);
    var saved = await query;
    if (saved.error) {
      if (file && path) await db.storage.from("client-progress").remove([path]);
      planMsg("No se pudo guardar el plan: " + saved.error.message, true); return;
    }
    if (file && oldPath && oldPath !== path) await db.storage.from("client-progress").remove([oldPath]);
    resetPlanForm();
    planMsg("PDF asignado correctamente al cliente.");
    await renderPlans();
  }

  async function saveRequest() {
    if (!currentUser) return;
    var clientId = $("otAdminRequestClient").value;
    var title = $("otAdminRequestTitle").value.trim() || "Seguimiento personalizado";
    var instructions = $("otAdminRequestInstructions").value.trim();
    var items = $("otAdminRequestItems").value.split(/\r?\n/).map(function (v) { return v.trim(); }).filter(Boolean).slice(0, 12);
    if (!clientId) { msg("Selecciona un cliente para asignar la solicitud.", true); return; }
    var result = await db.from("on_training_checkin_requests").insert({
      client_user_id: clientId, title: title, instructions: instructions,
      requested_items: items, due_date: $("otAdminRequestDue").value || null,
      is_active: true, created_by: currentUser.id
    });
    if (result.error) { msg("No se pudo guardar la solicitud: " + result.error.message, true); return; }
    msg("Solicitud asignada al cliente.");
    await refresh();
  }

  $("otAdminRequestSave").addEventListener("click", saveRequest);
  $("otPlanSave").addEventListener("click", savePlan);
  $("otPlanCancel").addEventListener("click", resetPlanForm);
  $("otAdminSave").addEventListener("click", saveClient);
  $("otAdminRefresh").addEventListener("click", refresh);
  $("otAdminLogout").addEventListener("click", async function () {
    var button = $("otAdminLogout");
    button.disabled = true;
    button.textContent = "Cerrando…";
    var result = await db.auth.signOut();
    if (result.error) {
      button.disabled = false;
      button.textContent = "Cerrar sesión";
      msg("No se pudo cerrar la sesión: " + result.error.message, true);
      return;
    }
    currentUser = null;
    panel.style.display = "none";
  });
  db.auth.onAuthStateChange(function (_event, session) {
    window.setTimeout(function () {
      checkAdmin(session && session.user).catch(function (e) { msg(e.message || "Error al comprobar permisos.", true); });
    }, 0);
  });
  db.auth.getSession().then(function (r) {
    if (r.data && r.data.session) checkAdmin(r.data.session.user);
  });
  window.setInterval(function () {
    if (currentUser && panel.style.display !== "none") {
      refresh().catch(function (e) { msg(e.message || "No se pudieron actualizar los avisos.", true); });
    }
  }, 45000);
})();
