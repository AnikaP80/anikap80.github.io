// Shared renderer for the full-log admin pages (error log, modification history).
import { param, findUnit, byNewest, groupByDay, isWithinDays, hhmm, esc, chip, downloadCSV } from "./common.js";

const RECENT_DAYS = 30;

/**
 * @param {object} data      result of loadData()
 * @param {object} cfg
 *   title       page heading
 *   entries     all entries of this kind (any unit)
 *   filters     [{ key, label, match(entry) }]  – first one should be "All"
 *   whenChip    entry -> [label, tone]
 *   title/detail/trailing: entry -> string/html for the entry body
 *   csv         { name, header, row(entry) }
 */
export function renderLogPage(data, cfg) {
  const $ = (id) => document.getElementById(id);
  const unit = findUnit(data, param("id", "01"));
  const entries = cfg.entries.filter((e) => e.unit === unit.id).sort(byNewest);

  document.title = `${cfg.title} – Unit ${unit.id} – Admin – CS 6750`;
  $("back").href = `unit.html?id=${encodeURIComponent(unit.id)}`;
  $("back-label").textContent = `Unit ${unit.id}`;
  $("page-sub").textContent = `Unit ${unit.id} · ${unit.site} · ${unit.location}`;

  let active = cfg.filters[0];
  let showOlder = false;

  const filterBar = $("filters");
  filterBar.innerHTML =
    cfg.filters
      .map((f, i) => {
        const n = entries.filter((e) => isWithinDays(e.date, data.asOf, RECENT_DAYS) && f.match(e)).length;
        return `<button type="button" class="pill-filter" data-i="${i}" aria-pressed="${i === 0}">${esc(f.label)} ${n}</button>`;
      })
      .join("") + `<span class="period">Last ${RECENT_DAYS} days</span>`;

  filterBar.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-i]");
    if (!btn) return;
    active = cfg.filters[Number(btn.dataset.i)];
    filterBar.querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    render();
  });

  const loadMore = $("load-more");
  loadMore.addEventListener("click", () => {
    showOlder = true;
    render();
  });

  $("export").addEventListener("click", () => {
    const rows = visibleEntries().map(cfg.csv.row);
    downloadCSV(`unit-${unit.id}-${cfg.csv.name}.csv`, cfg.csv.header, rows);
  });

  function visibleEntries() {
    return entries.filter((e) => active.match(e) && (showOlder || isWithinDays(e.date, data.asOf, RECENT_DAYS)));
  }

  function render() {
    const list = visibleEntries();
    const hasOlder = entries.some((e) => active.match(e) && !isWithinDays(e.date, data.asOf, RECENT_DAYS));
    loadMore.hidden = showOlder || !hasOlder;

    $("log").innerHTML = list.length
      ? groupByDay(list, data.asOf)
          .map(
            (g) => `
        <section class="day-group">
          <p class="eyebrow sm">${esc(g.heading)}</p>
          <div class="card entries">
            ${g.entries
              .map((e) => {
                const [label, tone] = cfg.whenChip(e);
                return `
              <div class="entry">
                <div class="when">${chip(label, tone)}<span class="t">${hhmm(e.date)}</span></div>
                <div class="body">
                  <p class="title">${esc(cfg.entryTitle(e))}</p>
                  <p class="detail">${esc(cfg.entryDetail(e))}</p>
                  ${cfg.entryExtra ? cfg.entryExtra(e) : ""}
                </div>
                ${cfg.trailing ? cfg.trailing(e) : ""}
              </div>`;
              })
              .join("")}
          </div>
        </section>`
          )
          .join("")
      : `<div class="card"><p class="empty">No entries in this view.</p></div>`;
  }

  render();
  return { rerender: render };
}
