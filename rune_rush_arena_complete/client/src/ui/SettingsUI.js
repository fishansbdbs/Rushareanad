export class SettingsUI {
  render(save) {
    const settings = save.data.settings;
    return `
      <section class="screen-panel">
        <div class="panel-title">
          <span>Settings</span>
          <button class="icon-button" data-action="menu" title="Back">×</button>
        </div>
        <div class="settings-grid">
          ${slider("masterVolume", "Master", settings.masterVolume, 0, 1, 0.01)}
          ${slider("musicVolume", "Music", settings.musicVolume, 0, 1, 0.01)}
          ${slider("sfxVolume", "SFX", settings.sfxVolume, 0, 1, 0.01)}
          ${slider("mouseSensitivity", "Mouse", settings.mouseSensitivity, 0.4, 2, 0.05)}
          ${slider("cameraDistance", "Camera", settings.cameraDistance, 8, 18, 0.5)}
          ${select("graphicsQuality", "Graphics", settings.graphicsQuality, ["low", "medium", "high"])}
          ${toggle("screenShake", "Screen shake", settings.screenShake)}
          ${toggle("reducedMotion", "Reduced motion", settings.reducedMotion)}
          ${toggle("showFps", "Show FPS", settings.showFps)}
          ${toggle("showPing", "Show ping", settings.showPing)}
          ${toggle("colorblind", "Colorblind colors", settings.colorblind)}
        </div>
        <div class="button-row">
          <button class="secondary-button" data-action="fullscreen">Fullscreen</button>
          <button class="secondary-button danger" data-action="reset-stats">Reset Stats</button>
        </div>
      </section>
    `;
  }
}

function slider(id, label, value, min, max, step) {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-setting="${id}" />
    </label>
  `;
}

function toggle(id, label, value) {
  return `
    <label class="setting-row switch-row">
      <span>${label}</span>
      <input type="checkbox" ${value ? "checked" : ""} data-setting="${id}" />
    </label>
  `;
}

function select(id, label, value, options) {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <select data-setting="${id}">
        ${options.map((option) => `<option value="${option}" ${option === value ? "selected" : ""}>${option}</option>`).join("")}
      </select>
    </label>
  `;
}
