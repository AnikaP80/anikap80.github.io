// Public kiosk screen. Based on the Figma frames "Public — controls hidden / shown / locked by admin",
// revised after the D3 evaluation: Off → Always on slider, Apply + confirmation, mist status line,
// pause, staff contact, and distinct staff-lock / stopped / out-of-service states.
import {
  loadData, recordChange, param, findUnit, longDate, clock12, mistStatus, stepSlider, intervalMinutes,
  wireResetButton, showLoadError,
} from "./common.js";

wireResetButton();

const $ = (id) => document.getElementById(id);
const PAUSE_MIN = 30;
const VISITOR = "Public display · On the unit";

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

  $("help-line").textContent = `Need help? Call ${data.contact.label}: ${data.contact.phone}`;

  const freq = stepSlider($("frequency"), $("frequency-out"), $("frequency-ticks"), data.frequencySteps);
  const strength = stepSlider($("strength"), $("strength-out"), $("strength-ticks"), data.strengthSteps);

  // ---- rendering ----
  const settings = () =>
    unit.mist.frequency === "Off" ? "Off" : `${unit.mist.frequency} · ${unit.mist.strength}`;

  function render() {
    let state = "collapsed";
    if (!unit.online) state = "out";
    else if (unit.mist.stopped) state = "stopped";
    else if (!unit.controls_enabled) state = "locked";

    $("mist-collapsed").hidden = state !== "collapsed";
    $("mist-expanded").hidden = true;
    $("mist-locked").hidden = state === "collapsed";

    if (state === "collapsed") {
      const st = mistStatus(unit, data.asOf);
      $("mist-summary").textContent = settings();
      $("mist-status").textContent = st.text;
      $("mist-status").dataset.tone = st.tone;
      const pause = $("pause");
      pause.hidden = unit.mist.frequency === "Off";
      pause.textContent = st.paused ? "Resume" : `Pause ${PAUSE_MIN} min`;
      pause.dataset.mode = st.paused ? "resume" : "pause";
    } else {
      const panel = {
        locked: ["Mist controls are paused by staff", unit.mist.frequency === "Off" ? "Misting is off" : `Running at ${unit.mist.frequency.toLowerCase()} · ${unit.mist.strength}`],
        stopped: ["Misting stopped by staff", "Mist will restart when staff turn it back on"],
        out: ["Out of service", "This unit is not misting right now"],
      }[state];
      $("locked-title").textContent = panel[0];
      $("locked-summary").textContent = panel[1];
      $("mist-locked").dataset.state = state;
    }
  }

  let toastTimer;
  function toast(text) {
    const t = $("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 4000);
  }

  function save(patch, entry) {
    Object.assign(unit.mist, patch.mist);
    recordChange(data, unit.id, patch, entry && { actor: "Visitor", source: VISITOR, change: entry });
  }

  // ---- adjust ----
  let before;
  $("open-controls").addEventListener("click", () => {
    before = { ...unit.mist };
    freq.set(unit.mist.frequency);
    strength.set(unit.mist.strength);
    $("mist-collapsed").hidden = true;
    $("mist-expanded").hidden = false;
    $("frequency").focus();
  });

  $("apply").addEventListener("click", () => {
    const next = { frequency: freq.get(), strength: strength.get() };
    if (next.frequency !== before.frequency) {
      save({ mist: { frequency: next.frequency } },
        `Frequency: ${before.frequency.toLowerCase()} → ${next.frequency.toLowerCase()}`);
    }
    if (next.strength !== before.strength) {
      save({ mist: { strength: next.strength } }, `Strength: ${before.strength} → ${next.strength}`);
    }
    const changed = next.frequency !== before.frequency || next.strength !== before.strength;

    if (next.frequency === "Off") {
      save({ mist: { paused_until: null } });
      toast("Misting off");
    } else {
      // A short mist right away shows the new strength and starts the new schedule.
      save({ mist: { paused_until: null, next_in: changed ? 0 : unit.mist.next_in } });
      toast(`Mist set: ${next.frequency.toLowerCase()} · ${next.strength}`);
      if (changed) {
        setTimeout(() => {
          save({ mist: { next_in: intervalMinutes(unit.mist.frequency) ?? 0 } });
          render();
        }, 5000);
      }
    }
    render();
    $("open-controls").focus();
  });

  // ---- pause / resume ----
  $("pause").addEventListener("click", () => {
    if ($("pause").dataset.mode === "resume") {
      save({ mist: { paused_until: null } }, "Misting resumed");
      toast("Misting resumed");
    } else {
      const until = new Date(data.asOf.getTime() + PAUSE_MIN * 60000);
      save({ mist: { paused_until: until.toISOString() } }, `Misting paused for ${PAUSE_MIN} min`);
      toast(`Misting paused until ${clock12(until)}`);
    }
    render();
  });

  render();

  // Follow admin changes made in another tab.
  window.addEventListener("storage", () => location.reload());
} catch (err) {
  showLoadError(err);
}
