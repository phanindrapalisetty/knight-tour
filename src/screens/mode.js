// The Play, Result and Share screens show either game: the Knight's Tour ("tour") or today's
// daily puzzle ("daily"). These pick the right session and labels.
import { RULES } from "../daily/rules.js";
import app from "../../app.config.js";

export const sessionFor = (state, mode) => (mode === "daily" ? state.dailySession : state.session);

// Asks before showing a daily puzzle's solution, which ends the day's puzzle.
export function revealConfirm() {
  return `
    <div class="banner banner-stuck banner-confirm" role="alertdialog" aria-labelledby="reveal-title">
      <div class="banner-text">
        <b id="reveal-title">Show the solution?</b>
        <span class="muted small">This ends today's puzzle: you won't be able to solve it after seeing the answer.</span>
      </div>
      <div class="banner-actions">
        <button class="btn btn-outline" data-action="cancelReveal">Cancel</button>
        <button class="btn btn-ink" data-action="revealSolution">Show</button>
      </div>
    </div>`;
}

export function titleFor(session, mode) {
  if (mode !== "daily") return { title: app.tourModeName, chip: `${session.game.size}×${session.game.size} · open board` };
  const { puzzle } = session;
  return { title: `Daily #${puzzle.n}`, chip: `${RULES[puzzle.rule].name} · ${puzzle.size}×${puzzle.size}` };
}
