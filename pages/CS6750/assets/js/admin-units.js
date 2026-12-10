// Admin — all units (home). Figma frame "Admin — all units (home)".
import { loadData, unitStatus, batteryTone, waterTone, pct, esc, chip, icon, clock12, wireResetButton, showLoadError } from "./common.js";

wireResetButton();

try {
  const data = await loadData();
  const rows = data.units.map((u) => ({ unit: u, status: unitStatus(u, data.errors) }));

  document.getElementById("updated").textContent = `Admin · updated ${clock12(data.asOf)}`;
  document.getElementById("sum-units").textContent = rows.length;
  document.getElementById("sum-attention").textContent = rows.filter((r) => r.status.attention).length;
  document.getElementById("sum-offline").textContent = rows.filter((r) => r.status.offline).length;
  const waterToday = data.units.reduce((sum, u) => sum + u.water_use_7d.at(-1).liters, 0);
  document.getElementById("sum-water").textContent = `${waterToday.toFixed(1)} L`;

  const list = document.getElementById("unit-list");
  const search = document.getElementById("search");
  const filterButtons = document.querySelectorAll("[data-filter]");
  let filter = "all";

  function render() {
    const q = search.value.trim().toLowerCase();
    const visible = rows.filter(({ unit, status }) => {
      if (filter === "attention" && !status.attention) return false;
      if (filter === "offline" && !status.offline) return false;
      if (!q) return true;
      return [`unit ${unit.id}`, unit.id, unit.site, unit.location].some((s) => s.toLowerCase().includes(q));
    });

    list.innerHTML = visible.length
      ? visible.map(rowHTML).join("")
      : `<p class="empty">No units match.</p>`;
  }

  function rowHTML({ unit: u, status }) {
    const network = u.online ? "Online" : `Offline ${u.offline_for}`;
    return `
      <a class="unit-row" href="unit.html?id=${encodeURIComponent(u.id)}">
        <div class="identity">
          <p class="name">Unit ${esc(u.id)}</p>
          <p class="place">${esc(u.site)} · ${esc(u.location)}</p>
        </div>
        <div class="metric"><p class="eyebrow">Battery</p><p class="v ${batteryTone(u.battery.percent)}">${pct(u.battery.percent)}</p></div>
        <div class="metric"><p class="eyebrow">Water</p><p class="v ${waterTone(u.water.percent)}">${pct(u.water.percent)}</p></div>
        <div class="metric wide"><p class="eyebrow">Network</p><p class="v ${u.online ? "" : "tone-red"}">${esc(network)}</p></div>
        <div class="status">${chip(status.label, status.tone)}</div>
        ${icon("chevron", 24)}
      </a>`;
  }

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
