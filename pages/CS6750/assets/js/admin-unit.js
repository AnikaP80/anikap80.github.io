// Admin — unit dashboard. Figma frame "Admin — dashboard".
import {
  loadData, recordChange, adminName, param, findUnit, byNewest, pct, esc, chip, shortStamp, wireResetButton, showLoadError,
} from "./common.js";

wireResetButton();

const $ = (id) => document.getElementById(id);
const LEVEL_TONE = { Error: "red", Warning: "amber", Info: "blue" };
const BAR_MAX_PX = 120;

try {
  const data = await loadData();
  const unit = findUnit(data, param("id", "01"));
  const q = `?id=${encodeURIComponent(unit.id)}`;

  document.title = `Unit ${unit.id} – Admin – CS 6750`;
  $("unit-name").textContent = `Unit ${unit.id}`;
  $("unit-place").textContent = `${unit.site} · ${unit.location}`;
  $("errors-link").href = `errors.html${q}`;
  $("history-link").href = `history.html${q}`;

  // Battery
  const b = unit.battery;
  $("battery-value").textContent = pct(b.percent);
  $("battery-note").textContent = b.percent === null ? b.reserve : `${b.source} · ${b.reserve}`;
  $("battery-chip").outerHTML =
    b.percent === null ? chip("Unknown", "grey")
    : b.charging ? chip("Charging", "green")
    : b.percent < 30 ? chip("Low", "amber")
    : chip("On battery", "grey");

  // Internet
  const n = unit.network;
  if (unit.online) {
    $("net-value").textContent = "Online";
    $("net-note").textContent = `${n.type} ${String(n.signal_dbm).replace("-", "−")} dBm · synced ${n.synced}`;
    $("net-chip").outerHTML = chip(n.quality, n.quality === "Fair" ? "amber" : "green");
  } else {
    $("net-value").textContent = "Offline";
    $("net-value").classList.add("tone-red");
    $("net-note").textContent = `Last synced ${n.synced}`;
    $("net-chip").outerHTML = chip(`Offline ${unit.offline_for}`, "red");
  }

  // Water
  const w = unit.water;
  $("water-value").textContent = pct(w.percent);
  $("water-note").textContent = w.refill_in;
  $("water-chip").outerHTML =
    w.percent === null ? chip("Unknown", "grey")
    : w.percent < 20 ? chip("Refill", "red")
    : w.percent < 30 ? chip("Low", "amber")
    : chip("OK", "green");

  // Public mist controls (enable / disable is saved to the demo state)
  function renderControls() {
    const on = unit.controls_enabled;
    $("controls-state").textContent = on ? "Users can adjust sliders" : "Sliders locked for visitors";
    $("controls-chip").innerHTML = on ? chip("Enabled", "green") : chip("Disabled", "grey");
    $("controls-current").textContent = `Current: ${unit.mist.frequency.toLowerCase()} · ${unit.mist.strength} strength`;
    $("controls-toggle-label").textContent = on ? "Disable user controls" : "Enable user controls";
    $("controls-toggle").className = `btn-solid ${on ? "danger" : "primary"}`;
  }
  $("controls-toggle").addEventListener("click", () => {
    unit.controls_enabled = !unit.controls_enabled;
    recordChange(data, unit.id, { controls_enabled: unit.controls_enabled }, {
      actor: "Admin",
      change: unit.controls_enabled ? "User controls re-enabled" : "User controls disabled",
      source: `${adminName()} · Admin dashboard`,
    });
    location.reload(); // re-read state so the history preview shows the new entry
  });
  renderControls();

  // Water use chart
  const days = unit.water_use_7d;
  const total = days.reduce((s, d) => s + d.liters, 0);
  const max = Math.max(...days.map((d) => d.liters));
  $("water-total").textContent = `Total ${total.toFixed(1)} L · avg ${(total / days.length).toFixed(1)} L/day`;
  $("bars").innerHTML = days
    .map((d, i) => `
      <div class="bar-col${i === days.length - 1 ? " today" : ""}">
        <p class="amt">${d.liters.toFixed(1)}</p>
        <div class="bar" style="height:${Math.round((d.liters / max) * BAR_MAX_PX)}px"></div>
        <p class="day">${esc(d.day)}</p>
      </div>`)
    .join("");

  // Log previews: the four newest entries of each
  const errors = data.errors.filter((e) => e.unit === unit.id).sort(byNewest).slice(0, 4);
  $("errors-preview").innerHTML = errors.length
    ? errors.map((e) => `
        <div class="log-entry">
          <div class="meta">${chip(e.level, LEVEL_TONE[e.level])}<span>${shortStamp(e.date, data.asOf)}</span></div>
          <p class="msg">${esc(e.title)}</p>
        </div>`).join("")
    : `<p class="log-entry msg">No entries.</p>`;

  const history = data.history.filter((e) => e.unit === unit.id).sort(byNewest).slice(0, 4);
  $("history-preview").innerHTML = history.length
    ? history.map((e) => `
        <div class="log-entry">
          <div class="meta"><span>${shortStamp(e.date, data.asOf)} · ${esc(e.actor)}</span></div>
          <p class="msg">${esc(e.change)}</p>
        </div>`).join("")
    : `<p class="log-entry msg">No entries.</p>`;

  // System
  const s = unit.system;
  $("sys-pump").textContent = s.pump;
  $("sys-next").textContent = s.next_mist;
  $("sys-service").textContent = s.service;
  $("sys-firmware").textContent = s.firmware;
  $("sys-uptime").textContent = s.uptime;
} catch (err) {
  showLoadError(err);
}
