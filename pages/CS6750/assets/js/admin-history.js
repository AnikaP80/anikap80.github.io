// Admin — modification history (all). Figma frame "Admin — modification history (all)".
import { loadData, wireResetButton, showLoadError } from "./common.js";
import { renderLogPage } from "./log-page.js";

const ACTOR_TONE = { Visitor: "grey", Admin: "blue", System: "green" };

wireResetButton();

try {
  const data = await loadData();
  renderLogPage(data, {
    title: "Modification history",
    entries: data.history,
    filters: [
      { label: "All", match: () => true },
      { label: "Visitors", match: (e) => e.actor === "Visitor" },
      { label: "Admins", match: (e) => e.actor === "Admin" },
      { label: "System", match: (e) => e.actor === "System" },
    ],
    whenChip: (e) => [e.actor, ACTOR_TONE[e.actor]],
    entryTitle: (e) => e.change,
    entryDetail: (e) => e.source,
    csv: {
      name: "modification-history",
      header: ["Time", "Who", "Change", "Source"],
      row: (e) => [e.time, e.actor, e.change, e.source],
    },
  });
} catch (err) {
  showLoadError(err);
}
