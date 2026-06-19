export const ABILITIES = [
  {
    id: "blink-dash",
    name: "Blink Dash",
    icon: "↯",
    cooldown: 10,
    duration: 0,
    color: "#4bdcff",
    description: "Teleport a short distance in your movement direction without passing through pillars.",
    serverEffect: "reposition"
  },
  {
    id: "shockwave-pulse",
    name: "Shockwave Pulse",
    icon: "◌",
    cooldown: 12,
    duration: 0.55,
    color: "#8c7dff",
    description: "Push nearby opponents away with a visible expanding ring.",
    serverEffect: "push"
  },
  {
    id: "rune-magnet",
    name: "Rune Magnet",
    icon: "✦",
    cooldown: 16,
    duration: 5,
    color: "#63ffac",
    description: "Pull nearby runes toward you. Golden runes resist the pull.",
    serverEffect: "magnet"
  },
  {
    id: "ghost-veil",
    name: "Ghost Veil",
    icon: "◒",
    cooldown: 18,
    duration: 4.5,
    color: "#cda8ff",
    description: "Become translucent and slip through crowds with a smaller golden rune pickup radius.",
    serverEffect: "phase"
  },
  {
    id: "time-snare",
    name: "Time Snare",
    icon: "⌁",
    cooldown: 14,
    duration: 5,
    color: "#d95cff",
    description: "Drop a visible slowing zone that affects opponents but not you.",
    serverEffect: "trap"
  },
  {
    id: "crown-leap",
    name: "Crown Leap",
    icon: "♕",
    cooldown: 13,
    duration: 0.8,
    color: "#ffd15e",
    description: "Leap forward and collect nearby runes in a small landing burst.",
    serverEffect: "leap"
  }
];

export function getAbility(id) {
  return ABILITIES.find((ability) => ability.id === id) || ABILITIES[0];
}
