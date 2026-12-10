// Admin — error log (all). Figma frame "Admin — error log (all)".
import { loadData, setIssueStatus, chip, esc, wireResetButton, showLoadError } from "./common.js";
import { renderLogPage } from "./log-page.js";

const LEVEL_TONE = { Error: "red", Warning: "amber", Info: "blue" };
const STATUS_TONE = { Open: "red", "In progress": "amber", Resolved: "green" };
const NEXT = { Open: ["In progress", "Start"], "In progress": ["Resolved", "Mark resolved"] };

wireResetButton();

try {
  const data = await loadData();
  const page = renderLogPage(data, {
    title: "Error log",
    entries: data.errors,
    filters: [
      { label: "All", match: () => true },
      { label: "Errors", match: (e) => e.level === "Error" },
      { label: "Warnings", match: (e) => e.level === "Warning" },
      { label: "Info", match: (e) => e.level === "Info" },
    ],
    whenChip: (e) => [e.level, LEVEL_TONE[e.level]],
    entryTitle: (e) => e.title,
    entryDetail: (e) => e.detail,
    entryExtra: (e) => (e.fix && e.status !== "Resolved" ? `<p class="fix"><strong>Suggested fix:</strong> ${esc(e.fix)}</p>` : ""),
    trailing: (e) => `
      <div class="issue-status">
        ${chip(e.status, STATUS_TONE[e.status])}
        ${NEXT[e.status] ? `<button type="button" class="btn-outline xs" data-key="${esc(e.key)}">${NEXT[e.status][1]}</button>` : ""}
      </div>`,
    csv: {
      name: "error-log",
      header: ["Time", "Level", "Message", "Detail", "Status", "Suggested fix"],
      row: (e) => [e.time, e.level, e.title, e.detail, e.status, e.fix],
    },
  });

  document.getElementById("log").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-key]");
    if (!btn) return;
    const entry = data.errors.find((e) => e.key === btn.dataset.key);
    entry.status = NEXT[entry.status][0];
    setIssueStatus(entry.key, entry.status);
    page.rerender();
  });
} catch (err) {
  showLoadError(err);
}
