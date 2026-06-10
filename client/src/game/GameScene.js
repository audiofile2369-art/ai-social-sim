import Phaser from 'phaser';
import AgentSprite from './AgentSprite.js';
import NPCSprite from './NPCSprite.js';
import { ROOM_WIDTH, ROOM_HEIGHT } from '../../../shared/constants.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.agentSprites = new Map();
    this.npcSprites = new Map();
    this._pendingState = null;
  }

  preload() {}

  create() {
    this._drawRoom();
    this._setupInputHandlers();
  }

  _drawRoom() {
    const g = this.add.graphics();
    g.fillStyle(0x1a2e1a, 1);
    g.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
    g.lineStyle(1, 0x213421, 0.6);
    for (let x = 0; x <= ROOM_WIDTH; x += 40) g.lineBetween(x, 0, x, ROOM_HEIGHT);
    for (let y = 0; y <= ROOM_HEIGHT; y += 40) g.lineBetween(0, y, ROOM_WIDTH, y);
    g.lineStyle(4, 0x0a1a0a, 1);
    g.strokeRect(2, 2, ROOM_WIDTH - 4, ROOM_HEIGHT - 4);
    g.lineStyle(1, 0x2a4a2a, 0.8);
    g.strokeRect(8, 8, ROOM_WIDTH - 16, ROOM_HEIGHT - 16);

    const bar = this.add.graphics();
    bar.fillStyle(0x5c3d1e, 1);
    bar.fillRect(60, 60, 160, 40);
    bar.lineStyle(2, 0x8b5e3c, 1);
    bar.strokeRect(60, 60, 160, 40);
    for (let i = 0; i < 3; i++) { bar.fillStyle(0x8b5e3c, 1); bar.fillCircle(90 + i * 50, 115, 10); }
    this.add.text(140, 80, 'Bar', { fontSize: '13px', color: '#d4a76a', fontFamily: 'Segoe UI, sans-serif' }).setOrigin(0.5, 0.5);

    const shelf = this.add.graphics();
    shelf.fillStyle(0x3d2b1a, 1);
    shelf.fillRect(ROOM_WIDTH - 80, 60, 60, 200);
    shelf.lineStyle(2, 0x5c4a2a, 1);
    shelf.strokeRect(ROOM_WIDTH - 80, 60, 60, 200);
    const bookColors = [0xc0392b, 0x2980b9, 0x27ae60, 0xe67e22, 0x8e44ad, 0x16a085];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) { shelf.fillStyle(bookColors[(row * 3 + col) % bookColors.length], 0.9); shelf.fillRect(ROOM_WIDTH - 76 + col * 18, 68 + row * 46, 14, 38); }
    this.add.text(ROOM_WIDTH - 50, 275, 'Books', { fontSize: '11px', color: '#c4a265', fontFamily: 'Segoe UI, sans-serif' }).setOrigin(0.5, 0);

    this._drawTable(300, 200, 'Table A');
    this._drawTable(550, 380, 'Table B');

    const couch = this.add.graphics();
    couch.fillStyle(0x4a3060, 1);
    couch.fillRoundedRect(60, ROOM_HEIGHT - 120, 140, 80, 10);
    couch.lineStyle(2, 0x6a50a0, 1);
    couch.strokeRoundedRect(60, ROOM_HEIGHT - 120, 140, 80, 10);
    couch.fillStyle(0x5a4070, 1);
    couch.fillRoundedRect(68, ROOM_HEIGHT - 112, 55, 55, 6);
    couch.fillRoundedRect(132, ROOM_HEIGHT - 112, 55, 55, 6);
    this.add.text(130, ROOM_HEIGHT - 75, 'Lounge', { fontSize: '11px', color: '#aa88cc', fontFamily: 'Segoe UI, sans-serif' }).setOrigin(0.5, 0.5);

    this._drawPlant(40, ROOM_HEIGHT - 50);
    this._drawPlant(ROOM_WIDTH - 50, ROOM_HEIGHT - 50);
    this.add.text(ROOM_WIDTH / 2, ROOM_HEIGHT - 16, 'AI Social Lounge', { fontSize: '11px', color: '#334433', fontFamily: 'Segoe UI, sans-serif' }).setOrigin(0.5, 1);
  }

  _drawTable(x, y, label) {
    const g = this.add.graphics();
    g.fillStyle(0x2d1a0a, 1);
    g.fillEllipse(x, y, 80, 50);
    g.lineStyle(2, 0x5c3d1e, 1);
    g.strokeEllipse(x, y, 80, 50);
    for (const [cx, cy] of [[x - 45, y], [x + 45, y]]) { g.fillStyle(0x3d2b1a, 1); g.fillCircle(cx, cy, 12); g.lineStyle(1, 0x6b4a2a, 0.8); g.strokeCircle(cx, cy, 12); }
    this.add.text(x, y + 34, label, { fontSize: '10px', color: '#5c3d1e', fontFamily: 'Segoe UI, sans-serif' }).setOrigin(0.5, 0);
  }

  _drawPlant(x, y) {
    const g = this.add.graphics();
    g.fillStyle(0x8b4513, 1);
    g.fillRect(x - 8, y - 12, 16, 14);
    g.fillStyle(0x2d8a2d, 0.9);
    g.fillCircle(x, y - 18, 10);
    g.fillCircle(x - 8, y - 22, 8);
    g.fillCircle(x + 8, y - 22, 8);
  }

  _setupInputHandlers() {
    this.events.on('agent_selected', (data) => {
      window.dispatchEvent(new CustomEvent('phaser_agent_selected', { detail: data }));
    });
  }

  updateState(state) {
    this._pendingState = state;
    this._reconcileSprites();
  }

  _reconcileSprites() {
    if (!this._pendingState) return;
    const { agents, npcs } = this._pendingState;
    if (agents) {
      const seenIds = new Set();
      for (const agentData of agents) {
        seenIds.add(agentData.id);
        if (this.agentSprites.has(agentData.id)) this.agentSprites.get(agentData.id).updateState(agentData);
        else { const sprite = new AgentSprite(this, agentData); this.agentSprites.set(agentData.id, sprite); }
      }
      for (const [id, sprite] of this.agentSprites) { if (!seenIds.has(id)) { sprite.destroy(); this.agentSprites.delete(id); } }
    }
    if (npcs) {
      const seenIds = new Set();
      for (const npcData of npcs) {
        seenIds.add(npcData.id);
        if (this.npcSprites.has(npcData.id)) this.npcSprites.get(npcData.id).updateState(npcData);
        else { const sprite = new NPCSprite(this, npcData); this.npcSprites.set(npcData.id, sprite); }
      }
      for (const [id, sprite] of this.npcSprites) { if (!seenIds.has(id)) { sprite.destroy(); this.npcSprites.delete(id); } }
    }
  }

  showSpeechBubble(agentId, text) {
    const sprite = this.agentSprites.get(agentId) || this.npcSprites.get(agentId);
    if (sprite) sprite.showSpeechBubble(text);
  }

  setAgentThinking(agentId, thinking) {
    const sprite = this.agentSprites.get(agentId);
    if (sprite) sprite.setPulsing(thinking);
  }
}
