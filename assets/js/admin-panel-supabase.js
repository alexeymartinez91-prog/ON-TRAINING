/* ON TRAINING — panel administrativo. La autorización real se aplica mediante RLS en Supabase. */
(function () {
  "use strict";
  if (!window.supabase || !window.OT_SUPABASE_URL || !window.OT_SUPABASE_KEY) return;
  var db = window.supabase.createClient(window.OT_SUPABASE_URL, window.OT_SUPABASE_KEY);
  var panel = document.getElementById("otAdminPanel");
  if (!panel) return;
  var currentUser = null;
  var clientsCache = [];

  function $(id) { return document.getElementById(id); }
  function msg(text, error) {
    var el = $("otAdminMessage");
    if (!el) return;
    el.textContent = text || "";
    el.style.color = error ? "#ff7777" : "#b9e6b9";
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

    var checks = await db.from("on_training_weekly_checkins")
      .select("client_user_id,checkin_date,feeling,compliance_percent,notes")
      .order("checkin_date", { ascending: false }).limit(12);
    if (checks.error) {
      $("otAdminCheckins").textContent = "—";
      $("otAdminCheckinList").innerHTML = "<p class='empty-note'>No se pudieron cargar los check-ins.</p>";
    } else {
      var rows = checks.data || [];
      $("otAdminCheckins").textContent = String(rows.length);
      $("otAdminCheckinList").innerHTML = rows.length ? rows.map(function (r) {
        var c = clientsCache.find(function (x) { return x.client_user_id === r.client_user_id; });
        return "<article class='progress-list' style='padding:12px;margin:8px 0;border:1px solid var(--line);border-radius:10px'>" +
          "<b>" + esc(c ? c.full_name : "Cliente") + "</b> · " + esc(r.checkin_date) +
          "<p style='margin:5px 0;color:var(--muted)'>" + esc(r.feeling || "Sin valoración") +
          (r.compliance_percent != null ? " · Cumplimiento " + esc(r.compliance_percent) + "%" : "") +
          "</p><p style='margin:0'>" + esc(r.notes || "Sin notas") + "</p></article>";
      }).join("") : "<p class='empty-note'>Todavía no hay check-ins.</p>";
    }
    $("otAdminClients").innerHTML = clientsCache.length ? clientsCache.map(function (c, i) {
      return "<article style='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--line)'>" +
        "<div><b>" + esc(c.full_name) + "</b><p style='margin:4px 0;color:var(--muted);font-size:.88rem'>" +
        esc(c.email) + " · " + esc(c.client_code) + " · " + esc(c.plan) + " meses · " + esc(c.status) +
        "</p></div><button class='btn btn-ghost btn-sm' type='button' data-edit-client='" + i + "'>Editar</button></article>";
    }).join("") : "<p class='empty-note'>No hay clientes todavía. Crea la primera ficha arriba.</p>";
    Array.prototype.forEach.call(document.querySelectorAll("[data-edit-client]"), function (button) {
      button.addEventListener("click", function () {
        var c = clientsCache[Number(button.getAttribute("data-edit-client"))];
        if (!c) return;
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

  async function saveClient() {
    if (!currentUser) return;
    msg("");
    var uid = $("otAdminUid").value.trim();
    var code = $("otAdminCode").value.trim().toUpperCase();
    var name = $("otAdminName").value.trim();
    var email = $("otAdminEmail").value.trim();
    var plan = $("otAdminPlan").value;
    if (!uid || !code || !name || !email) { msg("Completa UUID, código, nombre y email.", true); return; }
    if (!/^OT-[A-Z0-9-]{4,20}$/.test(code)) { msg("El código debe tener formato OT-XXXXXX.", true); return; }
    var payload = {
      client_user_id: uid,
      client_code: code,
      full_name: name,
      email: email,
      plan: plan,
      start_date: $("otAdminStart").value || new Date().toISOString().slice(0, 10),
      status: $("otAdminStatus").value
    };
    var result = await db.from("on_training_client_profiles").upsert(payload, { onConflict: "client_user_id" });
    if (result.error) { msg("No se pudo guardar: " + result.error.message, true); return; }
    msg("Ficha guardada correctamente.");
    await refresh();
  }

  $("otAdminSave").addEventListener("click", saveClient);
  $("otAdminRefresh").addEventListener("click", refresh);
  db.auth.onAuthStateChange(function (_event, session) {
    window.setTimeout(function () {
      checkAdmin(session && session.user).catch(function (e) { msg(e.message || "Error al comprobar permisos.", true); });
    }, 0);
  });
  db.auth.getSession().then(function (r) {
    if (r.data && r.data.session) checkAdmin(r.data.session.user);
  });
})();
