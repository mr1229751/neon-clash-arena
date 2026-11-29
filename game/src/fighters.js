// The four original fighters of Neon Clash Arena and their move tables.
// Every move names its startup, active reach, recovery, damage and pushback:
// light is quick and short, heavy is slow with long reach, and each special
// is a different tool (projectile, dash strike, shockwave, arc bolt).
export const MOVES = {
  light: { name: 'Quick Jab', startup: 0.07, active: 0.09, recovery: 0.16, reach: 62, height: 34, damage: 5, push: 130, meter: 0 },
  heavy: { name: 'Power Swing', startup: 0.16, active: 0.11, recovery: 0.3, reach: 88, height: 44, damage: 11, push: 260, meter: 0 },
  special: { name: 'Special', startup: 0.14, active: 0.12, recovery: 0.34, reach: 76, height: 40, damage: 9, push: 210, meter: 25 },
};

export const ROSTER = [
  {
    id: 'blaze', name: 'BLAZE', title: 'The Rooftop Brawler',
    body: '#ff5a3c', trim: '#ffd23c', skin: '#f2b183', dark: '#8f2318',
    speed: 265, jump: 800, width: 58, height: 148,
    specialKind: 'projectile', specialName: 'Ember Shot',
    blurb: 'Balanced. Ember Shot fireball zones the whole stage.',
  },
  {
    id: 'viper', name: 'VIPER', title: 'The Neon Striker',
    body: '#2ee6a8', trim: '#0b3d2e', skin: '#e8b48c', dark: '#0f7a58',
    speed: 330, jump: 860, width: 52, height: 140,
    specialKind: 'dash', specialName: 'Serpent Rush',
    blurb: 'Fastest feet. Serpent Rush dashes through and strikes.',
  },
  {
    id: 'bruno', name: 'BRUNO', title: 'The Dockyard Wall',
    body: '#4f8dff', trim: '#ffe9a8', skin: '#c98a5e', dark: '#274b8f',
    speed: 215, jump: 720, width: 70, height: 158,
    specialKind: 'shockwave', specialName: 'Harbour Slam',
    blurb: 'Heaviest reach. Harbour Slam shakes the floor both ways.',
  },
  {
    id: 'nova', name: 'NOVA', title: 'The Signal Witch',
    body: '#c77dff', trim: '#7dffce', skin: '#f6c9a0', dark: '#5e2b8f',
    speed: 285, jump: 830, width: 54, height: 146,
    specialKind: 'arcbolt', specialName: 'Signal Arc',
    blurb: 'Tricky. Signal Arc leaps overhead and drops at an angle.',
  },
];

export function fighterByIndex(index) {
  return ROSTER[((index % ROSTER.length) + ROSTER.length) % ROSTER.length];
}
