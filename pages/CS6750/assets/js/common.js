// Shared data loading, demo state and formatting helpers for the CS 6750 prototype.
//
// The sample data in ../../sample_data/ is read-only. Anything a visitor or admin
// changes during a walkthrough (mist settings, locking controls, new history
// entries) is kept in localStorage so the public and admin views stay in sync.

const DATA_URL = new URL("../../sample_data/", import.meta.url);
const STATE_KEY = "cs6750-demo-state";

export const ICONS = new URL("../icons/", import.meta.url).href;

async function getJSON(name) {
  const res = await fetch(new URL(name, DATA_URL));
  if (!res.ok) throw new Error(`Could not load ${name} (${res.status})`);
  return res.json();
}

// ---------- demo state ----------

function readState() {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY)) || { units: {}, history: [] };
  } catch {
    return { units: {}, history: [] };
  }
}

function writeState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function resetDemo() {
  localStorage.removeItem(STATE_KEY);
}

// ---------- admin sign-in (prototype only: every submission succeeds) ----------

const ADMIN_KEY = "cs6750-admin-name";

export function signIn(name) {
  sessionStorage.setItem(ADMIN_KEY, name.trim() || "John Doe");
}

export function adminName() {
  return sessionStorage.getItem(ADMIN_KEY) || "John Doe";
}

/** Load all sample data with the demo state applied on top. */
export async function loadData() {
  const [unitsFile, errors, history] = await Promise.all([
    getJSON("units.json"),
    getJSON("errors.json"),
    getJSON("history.json"),
  ]);
  const state = readState();
  const units = unitsFile.units.map((u) => {
    const o = state.units[u.id] || {};
    return {
      ...u,
      controls_enabled: o.controls_enabled ?? u.controls_enabled,
      mist: { ...u.mist, ...(o.mist || {}) },
    };
  });
  return {
    asOf: new Date(unitsFile.as_of),
    frequencySteps: unitsFile.mist_frequency_steps,
    strengthSteps: unitsFile.mist_strength_steps,
    units,
    errors: errors.entries.map((e) => ({ ...e, date: new Date(e.time) })),
    history: [...history.entries, ...state.history].map((e) => ({ ...e, date: new Date(e.time) })),
  };
}

/** Save a change to a unit and record it in the modification history. */
export function recordChange(data, unitId, patch, entry) {
  const state = readState();
  const cur = state.units[unitId] || {};
  state.units[unitId] = {
    ...cur,
    ...patch,
    mist: { ...(cur.mist || {}), ...(patch.mist || {}) },
  };
  // New entries are stamped a minute apart after the sample "now" so they sort on top.
  const t = new Date(data.asOf.getTime() + (state.history.length + 1) * 60000);
  state.history.push({ unit: unitId, time: toLocalISO(t), ...entry });
  writeState(state);
}

// ---------- lookups ----------

export function param(name, fallback) {
  return new URLSearchParams(location.search).get(name) || fallback;
}

export function findUnit(data, id) {
  return data.units.find((u) => u.id === id) || data.units[0];
}

export function byNewest(a, b) {
  return b.date - a.date;
}

/** Status chip shown on the all-units list. */
export function unitStatus(unit, errors) {
  if (!unit.online) return { label: "Offline", tone: "red", attention: false, offline: true };
  if (!unit.controls_enabled) return { label: "Controls off", tone: "grey", attention: false };
  if (unit.water.percent !== null && unit.water.percent < 20) return { label: "Refill water", tone: "red", attention: true };
  if (unit.battery.percent !== null && unit.battery.percent < 30) return { label: "Low battery", tone: "amber", attention: true };
  const open = errors.filter((e) => e.unit === unit.id && e.status === "Open").length;
  if (open) return { label: `${open} warning${open > 1 ? "s" : ""}`, tone: "amber", attention: true };
  return { label: "OK", tone: "green", attention: false };
}

export function batteryTone(pct) {
  return pct !== null && pct < 30 ? "tone-amber" : "";
}
export function waterTone(pct) {
  return pct !== null && pct < 20 ? "tone-red" : "";
}

// ---------- formatting ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (n) => String(n).padStart(2, "0");

function toLocalISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dayDiff(date, asOf) {
  const a = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate());
  const b = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((a - b) / 86400000);
}

export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function clock12(d) {
  const h = d.getHours() % 12 || 12;
  return `${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

export function longDate(d) {
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Today", "Yesterday · Nov 10", "Nov 9" – used for day group headings. */
export function dayHeading(date, asOf) {
  const diff = dayDiff(date, asOf);
  const md = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  if (diff === 0) return "Today";
  if (diff === 1) return `Yesterday · ${md}`;
  return md;
}

/** "Today 09:42", "Yesterday 22:15", "Nov 9 07:00" – used in compact previews. */
export function shortStamp(date, asOf) {
  const diff = dayDiff(date, asOf);
  const day = diff === 0 ? "Today" : diff === 1 ? "Yesterday" : `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return `${day} ${hhmm(date)}`;
}

export function isWithinDays(date, asOf, days) {
  return dayDiff(date, asOf) < days;
}

export function pct(v) {
  return v === null || v === undefined ? "—" : `${v}%`;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function chip(label, tone) {
  return `<span class="chip ${tone}">${esc(label)}</span>`;
}

export function icon(name, size, alt = "") {
  return `<img class="icon" src="${ICONS}${name}.svg" width="${size}" height="${size}" alt="${esc(alt)}">`;
}

/** Group entries (already sorted newest first) by calendar day. */
export function groupByDay(entries, asOf) {
  const groups = [];
  for (const e of entries) {
    const heading = dayHeading(e.date, asOf);
    let g = groups[groups.length - 1];
    if (!g || g.heading !== heading) groups.push((g = { heading, entries: [] }));
    g.entries.push(e);
  }
  return groups;
}

/** Download rows as a CSV file. */
export function downloadCSV(filename, header, rows) {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Wire up the "Reset demo" button in the prototype bar, if present. */
export function wireResetButton() {
  const btn = document.getElementById("reset-demo");
  if (!btn) return;
  btn.addEventListener("click", () => {
    resetDemo();
    location.reload();
  });
}

export function showLoadError(err) {
  const main = document.querySelector("main");
  main.innerHTML = `<p class="empty">Could not load the sample data. ${esc(err.message)}.<br>
    If you opened this file directly from disk, serve the site over HTTP instead (for example with GitHub Pages or <code>npx serve</code>).</p>`;
  console.error(err);
}
