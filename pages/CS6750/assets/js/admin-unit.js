// Admin — unit dashboard. Figma frame "Admin — dashboard".
import {
  loadData, recordChange, adminName, mistStatus, stepSlider, intervalMinutes, param, findUnit, byNewest, pct, esc, chip, shortStamp, wireResetButton, showLoadError,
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

  const admin = (change) => ({ actor: "Admin", change, source: `${adminName()} · Admin dashboard` });
  const save = (patch, change) => {
    recordChange(data, unit.id, patch, admin(change));
    location.reload(); // re-read state so the history preview shows the new entry
  };

  // Misting: settings, status, adjust, stop / start
  const st = mistStatus(unit, data.asOf);
  $("mist-settings").textContent =
    unit.mist.frequency === "Off" ? "Off" : `${unit.mist.frequency} · ${unit.mist.strength}`;
  $("mist-chip").innerHTML = chip(st.text, st.tone);
  $("mist-stop").textContent = unit.mist.stopped ? "Start misting" : "Stop misting";
  $("mist-stop").className = unit.mist.stopped ? "btn-solid sm primary" : "btn-outline sm danger";
  $("mist-stop").addEventListener("click", () =>
    save({ mist: { stopped: !unit.mist.stopped } }, unit.mist.stopped ? "Misting started" : "Misting stopped"));

  const freq = stepSlider($("frequency"), $("frequency-out"), $("frequency-ticks"), data.frequencySteps);
  const strength = stepSlider($("strength"), $("strength-out"), $("strength-ticks"), data.strengthSteps);
  const dlg = $("mist-dialog");
  $("mist-adjust").addEventListener("click", () => {
    freq.set(unit.mist.frequency);
    strength.set(unit.mist.strength);
    dlg.showModal();
  });
  dlg.addEventListener("close", () => {
    if (dlg.returnValue !== "ok") return;
    const f = freq.get();
    const s = strength.get();
    const changes = [];
    if (f !== unit.mist.frequency) changes.push(`Frequency: ${unit.mist.frequency.toLowerCase()} → ${f.toLowerCase()}`);
    if (s !== unit.mist.strength) changes.push(`Strength: ${unit.mist.strength} → ${s}`);
    if (!changes.length) return;
    recordChange(data, unit.id, { mist: { frequency: f, strength: s, next_in: intervalMinutes(f) ?? 0 } }, admin(changes[0]));
    if (changes[1]) recordChange(data, unit.id, {}, admin(changes[1]));
    location.reload();
  });

  // Public controls (one row: label, badge, button)
  const on = unit.controls_enabled;
  $("controls-chip").innerHTML = on ? chip("Enabled", "green") : chip("Disabled", "red");
  $("controls-toggle-label").textContent = on ? "Disable public controls" : "Enable public controls";
  $("controls-toggle").className = `btn-solid sm ${on ? "danger" : "primary"}`;
  $("controls-toggle").addEventListener("click", () =>
    save({ controls_enabled: !on }, on ? "Public controls disabled" : "Public controls enabled"));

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
  $("sys-service").textContent = s.service;
  $("sys-firmware").textContent = s.firmware;
  $("sys-uptime").textContent = s.uptime;
} catch (err) {
  showLoadError(err);
}
