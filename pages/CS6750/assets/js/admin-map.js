// Admin — map view of every unit on the Georgia Tech campus.
// Hovering a dot shows the same at-a-glance info as the list; clicking opens the unit dashboard.
/* global L */
import { loadData, unitStatus, unitGlance, batteryTone, waterTone, esc, chip, clock12, wireResetButton, showLoadError } from "./common.js";

wireResetButton();

try {
  const data = await loadData();
  document.getElementById("updated").textContent = `Admin · updated ${clock12(data.asOf)}`;

  const map = L.map("map", { scrollWheelZoom: false, zoomSnap: 0.5 }).setView(data.map.center, data.map.zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const bounds = [];
  for (const u of data.units) {
    const status = unitStatus(u, data.errors);
    const g = unitGlance(u);
    const href = `unit.html?id=${encodeURIComponent(u.id)}`;
    const locked = !u.controls_enabled;

    const marker = L.marker([u.lat, u.lng], {
      title: `Unit ${u.id}`,
      alt: `Unit ${u.id}, ${status.label}`,
      riseOnHover: true,
      icon: L.divIcon({
        className: "unit-pin",
        html: `<span class="dot ${status.tone}${locked ? " locked" : ""}"></span><span class="pin-label">${esc(u.id)}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    }).addTo(map);

    marker.bindTooltip(
      `<div class="map-tip">
        <div class="tip-head">
          <div><p class="name">Unit ${esc(u.id)}</p><p class="place">${esc(u.site)} · ${esc(u.location)}</p></div>
          ${chip(status.label, status.tone)}
        </div>
        <div class="tip-grid">
          <div><p class="eyebrow">Battery</p><p class="v ${batteryTone(u.battery.percent)}">${esc(g.battery)}</p></div>
          <div><p class="eyebrow">Water</p><p class="v ${waterTone(u.water.percent)}">${esc(g.water)}</p></div>
          <div><p class="eyebrow">Network</p><p class="v ${g.stale ? "tone-red" : ""}">${esc(g.network)}</p></div>
          <div><p class="eyebrow">Public</p><p class="v ${locked ? "tone-red" : ""}">${locked ? "Locked" : "Open"}</p></div>
        </div>
      </div>`,
      { direction: "top", offset: [0, -16], className: "map-tooltip", opacity: 1 }
    );
    marker.on("click", () => (location.href = href));
    bounds.push([u.lat, u.lng]);
  }
  map.fitBounds(bounds, { padding: [70, 70], maxZoom: 17 });
} catch (err) {
  showLoadError(err);
}
