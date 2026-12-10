// Admin — all units (home). Figma frame "Admin — all units (home)", revised after the D3 evaluation:
// a dedicated public-controls column, bulk lock/unlock, and "last seen" for offline units.
import {
  loadData, recordChange, adminName, unitStatus, unitGlance, batteryTone, waterTone, esc, chip, icon, clock12,
  wireResetButton, showLoadError,
} from "./common.js";

wireResetButton();

const $ = (id) => document.getElementById(id);

try {
  const data = await loadData();
  const rows = data.units.map((u) => ({ unit: u, status: unitStatus(u, data.errors) }));
  const selected = new Set();

  $("updated").textContent = `Admin · updated ${clock12(data.asOf)}`;
  $("sum-units").textContent = rows.length;
  $("sum-attention").textContent = rows.filter((r) => r.status.attention).length;
  $("sum-offline").textContent = rows.filter((r) => r.status.offline).length;
  const waterToday = data.units.reduce((sum, u) => sum + u.water_use_7d.at(-1).liters, 0);
  $("sum-water").textContent = `${waterToday.toFixed(1)} L`;

  const search = $("search");
  const filterButtons = document.querySelectorAll("[data-filter]");
  let filter = "all";
  let visible = rows;

  function render() {
    const q = search.value.trim().toLowerCase();
    visible = rows.filter(({ unit, status }) => {
      if (filter === "attention" && !status.attention) return false;
      if (filter === "offline" && !status.offline) return false;
      if (filter === "locked" && unit.controls_enabled) return false;
      if (!q) return true;
      return [`unit ${unit.id}`, unit.id, unit.site, unit.location].some((s) => s.toLowerCase().includes(q));
    });
    $("unit-list").innerHTML = visible.length ? visible.map(rowHTML).join("") : `<p class="empty">No units match.</p>`;
    renderSelection();
  }

  function rowHTML({ unit: u, status }) {
    const g = unitGlance(u);
    const pub = u.controls_enabled
      ? `${icon("person", 20)}<span>Open</span>`
      : `${icon("lock-small", 20)}<span class="tone-red">Locked</span>`;
    return `
      <div class="unit-row">
        <label class="check"><input type="checkbox" data-id="${esc(u.id)}" ${selected.has(u.id) ? "checked" : ""}
          aria-label="Select unit ${esc(u.id)}" /></label>
        <a class="unit-link" href="unit.html?id=${encodeURIComponent(u.id)}">
          <div class="identity">
            <p class="name">Unit ${esc(u.id)}</p>
            <p class="place">${esc(u.site)} · ${esc(u.location)}</p>
          </div>
          <div class="metric"><p class="eyebrow">Battery</p><p class="v ${batteryTone(u.battery.percent)}">${esc(g.battery)}</p></div>
          <div class="metric"><p class="eyebrow">Water</p><p class="v ${waterTone(u.water.percent)}">${esc(g.water)}</p></div>
          <div class="metric wide"><p class="eyebrow">Network</p><p class="v ${g.stale ? "tone-red wrap" : ""}">${esc(g.network)}</p></div>
          <div class="metric"><p class="eyebrow">Public</p><p class="v pub">${pub}</p></div>
          <div class="status">${chip(status.label, status.tone)}</div>
          ${icon("chevron", 24)}
        </a>
      </div>`;
  }

  // ---- selection and bulk actions ----
  function renderSelection() {
    const ids = visible.map((r) => r.unit.id);
    const n = ids.filter((id) => selected.has(id)).length;
    $("select-all").checked = n > 0 && n === ids.length;
    $("select-all").indeterminate = n > 0 && n < ids.length;
    $("select-label").textContent = n ? `${n} selected` : "Select all";
    $("bulk").hidden = n === 0;
  }

  $("unit-list").addEventListener("change", (ev) => {
    const id = ev.target.dataset.id;
    if (!id) return;
    ev.target.checked ? selected.add(id) : selected.delete(id);
    renderSelection();
  });

  $("select-all").addEventListener("change", (ev) => {
    for (const r of visible) ev.target.checked ? selected.add(r.unit.id) : selected.delete(r.unit.id);
    render();
  });

  document.querySelectorAll("[data-bulk]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const lock = btn.dataset.bulk === "lock";
      const targets = visible.map((r) => r.unit).filter((u) => selected.has(u.id));
      const names = targets.map((u) => `Unit ${u.id}`).join(", ");
      $("confirm-title").textContent = `${lock ? "Lock" : "Unlock"} public controls on ${targets.length} unit${targets.length > 1 ? "s" : ""}?`;
      $("confirm-body").textContent = lock
        ? `${names}. Visitors won't be able to change the mist. Misting keeps running on the current settings.`
        : `${names}. Visitors will be able to change the mist again.`;
      $("confirm-ok").textContent = lock ? "Lock" : "Unlock";
      $("confirm-ok").className = `btn-solid sm ${lock ? "danger" : "primary"}`;
      const dlg = $("confirm");
      dlg.onclose = () => {
        if (dlg.returnValue !== "ok") return;
        for (const u of targets) {
          if (u.controls_enabled === !lock) continue;
          recordChange(data, u.id, { controls_enabled: !lock }, {
            actor: "Admin",
            change: lock ? "Public controls disabled" : "Public controls enabled",
            source: `${adminName()} · All units (bulk)`,
          });
        }
        location.reload();
      };
      dlg.showModal();
    })
  );

  filterButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    })
  );
  search.addEventListener("input", render);
  render();
} catch (err) {
  showLoadError(err);
}
