import { PATCH_NOTES } from "../data/patchNotes.js";

export class PatchNotesUI {
  render() {
    return `
      <section class="screen-panel">
        <div class="panel-title">
          <span>Patch Notes</span>
          <button class="icon-button" data-action="menu" title="Back">×</button>
        </div>
        <div class="notes-list">
          ${PATCH_NOTES.map((note) => `
            <article class="note-card">
              <div class="note-head">
                <strong>Version ${note.version} - ${note.title}</strong>
                ${note.latest ? `<span class="badge">New</span>` : ""}
              </div>
              <small>${note.date}</small>
              <p>${note.summary}</p>
              <ul>${note.changes.map((change) => `<li>${change}</li>`).join("")}</ul>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }
}
