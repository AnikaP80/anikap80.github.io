// Admin — error log (all). Figma frame "Admin — error log (all)".
import { loadData, chip, wireResetButton, showLoadError } from "./common.js";
import { renderLogPage } from "./log-page.js";

const LEVEL_TONE = { Error: "red", Warning: "amber", Info: "blue" };

wireResetButton();

try {
  const data = await loadData();
  renderLogPage(data, {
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
    trailing: (e) => chip(e.status, e.status === "Open" ? "red" : "green"),
    csv: {
      name: "error-log",
      header: ["Time", "Level", "Message", "Detail", "Status"],
      row: (e) => [e.time, e.level, e.title, e.detail, e.status],
    },
  });
} catch (err) {
  showLoadError(err);
}
