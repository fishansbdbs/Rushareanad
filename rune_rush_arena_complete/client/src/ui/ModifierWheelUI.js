export class ModifierWheelUI {
  constructor(root, audio, wheel) {
    this.root = root;
    this.audio = audio;
    this.wheel = wheel;
  }

  spin(seed, modifier, reducedMotion = false) {
    const sequence = this.wheel.createSpin(seed, modifier);
    this.root.classList.remove("hidden");
    this.root.innerHTML = `
      <section class="wheel-panel">
        <div class="wheel-orbit"></div>
        <div class="wheel-card">
          <span class="wheel-icon">${modifier.icon}</span>
          <strong>Modifier Wheel</strong>
          <p class="wheel-name">Spinning...</p>
          <small>Round magic is choosing the rules.</small>
        </div>
      </section>
    `;
    const name = this.root.querySelector(".wheel-name");
    const icon = this.root.querySelector(".wheel-icon");
    if (reducedMotion) {
      name.textContent = modifier.name;
      icon.textContent = modifier.icon;
      return wait(450).then(() => this.hide());
    }
    let index = 0;
    return new Promise((resolve) => {
      const tick = () => {
        const item = sequence[Math.min(index, sequence.length - 1)];
        name.textContent = item.name;
        icon.textContent = item.icon;
        this.audio.play(index === sequence.length - 1 ? "selected" : "wheel");
        index += 1;
        if (index >= sequence.length) {
          name.textContent = modifier.name;
          this.root.querySelector(".wheel-card small").textContent = modifier.description;
          setTimeout(() => {
            this.hide();
            resolve();
          }, 1050);
          return;
        }
        setTimeout(tick, 42 + index * 9);
      };
      tick();
    });
  }

  hide() {
    this.root.classList.add("hidden");
    this.root.innerHTML = "";
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
