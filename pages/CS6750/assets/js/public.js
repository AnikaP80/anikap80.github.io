// Public kiosk screen. Covers the three Figma frames
// "Public — controls hidden", "Public — controls shown" and "Public — controls locked by admin".
import { loadData, recordChange, param, findUnit, longDate, clock12, wireResetButton, showLoadError } from "./common.js";

wireResetButton();

const $ = (id) => document.getElementById(id);

try {
  const data = await loadData();
  const unit = findUnit(data, param("unit", "01"));

  $("proto-label").textContent = `CS 6750 · Public view · Unit ${unit.id} (${unit.site} · ${unit.location})`;
  $("clock").textContent = `${longDate(data.asOf)} · ${clock12(data.asOf)}`;

  const wx = unit.weather;
  $("temp").textContent = `${wx.temp_f}°F`;
  $("condition").textContent = wx.condition;
  $("weather-extra").textContent = `Humidity ${wx.humidity}% · Wind ${wx.wind_mph} mph`;

  $("battery").textContent = unit.battery.percent ?? "—";
  $("battery-note").textContent = unit.battery.charging ? "Solar charging" : "On battery";
  $("water").textContent = unit.water.percent ?? "—";
  const low = unit.water.percent !== null && unit.water.percent < 20;
  $("water-note").textContent = low ? "Refill soon" : "Tank OK";
  $("water-note").classList.toggle("tone-amber", low);

  // ---- mist controls ----
  const freq = $("frequency");
  const strength = $("strength");
  freq.max = data.frequencySteps.length - 1;
  strength.max = data.strengthSteps.length - 1;

  const summary = () => `${unit.mist.frequency} · ${unit.mist.strength}`;
  let before = null; // settings when the panel was opened

  function syncSlider(input, out, steps) {
    out.textContent = steps[input.value];
    input.style.setProperty("--pct", `${(input.value / input.max) * 100}%`);
  }

  function show(state) {
    $("mist-collapsed").hidden = state !== "collapsed";
    $("mist-expanded").hidden = state !== "expanded";
    $("mist-locked").hidden = state !== "locked";
    $("mist-summary").textContent = summary();
    $("locked-summary").textContent = `Running at ${unit.mist.frequency.toLowerCase()} · ${unit.mist.strength}`;
  }

  $("open-controls").addEventListener("click", () => {
    before = { ...unit.mist };
    freq.value = Math.max(0, data.frequencySteps.indexOf(unit.mist.frequency));
    strength.value = Math.max(0, data.strengthSteps.indexOf(unit.mist.strength));
    syncSlider(freq, $("frequency-out"), data.frequencySteps);
    syncSlider(strength, $("strength-out"), data.strengthSteps);
    show("expanded");
    freq.focus();
  });

  freq.addEventListener("input", () => syncSlider(freq, $("frequency-out"), data.frequencySteps));
  strength.addEventListener("input", () => syncSlider(strength, $("strength-out"), data.strengthSteps));

  $("close-controls").addEventListener("click", () => {
    const next = {
      frequency: data.frequencySteps[freq.value],
      strength: data.strengthSteps[strength.value],
    };
    if (next.frequency !== before.frequency) {
      recordChange(data, unit.id, { mist: { frequency: next.frequency } }, {
        actor: "Visitor",
        change: `Frequency: ${before.frequency.toLowerCase()} → ${next.frequency.toLowerCase()}`,
        source: "Public display · On the unit",
      });
    }
    if (next.strength !== before.strength) {
      recordChange(data, unit.id, { mist: { strength: next.strength } }, {
        actor: "Visitor",
        change: `Strength: ${before.strength} → ${next.strength}`,
        source: "Public display · On the unit",
      });
    }
    unit.mist = next;
    show("collapsed");
    $("open-controls").focus();
  });

  show(unit.controls_enabled ? "collapsed" : "locked");

  // If an admin locks/unlocks controls in another tab, follow along.
  window.addEventListener("storage", () => location.reload());
} catch (err) {
  showLoadError(err);
}
