import { AshenReach3D } from './game3d.js';

const canvas = document.getElementById('game');
const mini = document.getElementById('minimap');
const crosshair = document.getElementById('crosshair');

const ui = {
  start: document.getElementById('start-screen'),
  ending: document.getElementById('ending-screen'),
  health: document.getElementById('health-bar'),
  healthValue: document.getElementById('health-value'),
  stamina: document.getElementById('stamina-bar'),
  staminaValue: document.getElementById('stamina-value'),
  souls: document.getElementById('souls-value'),
  coords: document.getElementById('map-coordinates'),
  location: document.getElementById('location-title'),
  region: document.getElementById('region-label'),
  hint: document.getElementById('world-hint'),
  prompt: document.getElementById('interaction-prompt'),
  bossHud: document.getElementById('boss-hud'),
  bossBar: document.getElementById('boss-bar'),
  toast: document.getElementById('toast'),
  questTitle: document.getElementById('quest-title'),
  questDescription: document.getElementById('quest-description'),
  questProgress: document.getElementById('quest-progress'),
  cryptState: document.getElementById('crypt-state'),
  fenState: document.getElementById('fen-state'),
  level: document.getElementById('level-value'),
  xp: document.getElementById('xp-value'),
  xpBar: document.getElementById('xp-bar'),
  combat: document.getElementById('combat-readout'),
  combo: document.getElementById('combo-value'),
  skills: document.getElementById('skills-list'),
  skillPoints: document.getElementById('skill-points'),
  minimap: mini,
  crosshair: crosshair
};

new AshenReach3D(canvas, ui);