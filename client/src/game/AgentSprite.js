const MODEL_COLORS = { claude: 0x3b82f6, gpt: 0x22c55e, gemma: 0xf97316, npc: 0x6b7280 };
const MODEL_LABELS = { claude: 'A', gpt: 'G', gemma: 'Gm', npc: 'N' };

export default class AgentSprite {
  constructor(scene, agent) {
    this.scene = scene;
    this.agentId = agent.id;
    this.agentName = agent.name;
    this.model = agent.model || 'claude';
    this.isNPC = agent.isNPC || false;
    this.x = agent.state.position.x;
    this.y = agent.state.position.y;
    const color = MODEL_COLORS[this.model] || 0x888888;
    this.container = scene.add.container(this.x, this.y);
    this.shadow = scene.add.ellipse(2, 6, 28, 10, 0x000000, 0.25);
    this.container.add(this.shadow);
    this.circle = scene.add.circle(0, 0, 14, color);
    this.circle.setStrokeStyle(2, 0xffffff, 0.6);
    this.container.add(this.circle);
    this.badge = scene.add.circle(10, -10, 7, 0x1a1a2e);
    this.badge.setStrokeStyle(1.5, color, 0.9);
    this.container.add(this.badge);
    this.badgeText = scene.add.text(10, -10, MODEL_LABELS[this.model] || '?', { fontSize: '8px', color: '#ffffff', fontFamily: 'monospace' }).setOrigin(0.5, 0.5);
    this.container.add(this.badgeText);
    this.nameTag = scene.add.text(0, -28, agent.name, { fontSize: '11px', color: '#ffffff', fontFamily: 'Segoe UI, system-ui, sans-serif', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5, 1);
    this.container.add(this.nameTag);
    this.bubbleBg = scene.add.rectangle(0, -60, 140, 36, 0xffffff, 0.95);
    this.bubbleBg.setStrokeStyle(1.5, 0xcccccc, 1);
    this.bubbleBg.setVisible(false);
    this.container.add(this.bubbleBg);
    this.bubbleText = scene.add.text(0, -60, '', { fontSize: '10px', color: '#111111', fontFamily: 'Segoe UI, system-ui, sans-serif', wordWrap: { width: 130 }, align: 'center' }).setOrigin(0.5, 0.5);
    this.bubbleText.setVisible(false);
    this.container.add(this.bubbleText);
    this.thinkDot = scene.add.text(0, 16, '', { fontSize: '14px', color: '#ffff88' }).setOrigin(0.5, 0).setVisible(false);
    this.container.add(this.thinkDot);
    this._isPulsing = false;
    this._isTalking = false;
    this._pulseTimer = null;
    this._speechTimer = null;
    this._bubbleDismissTimer = null;
    this.circle.setInteractive({ useHandCursor: true });
    this.circle.on('pointerdown', () => { scene.events.emit('agent_selected', { agentId: this.agentId }); });
    this.circle.on('pointerover', () => { this.circle.setStrokeStyle(3, 0xffff00, 1); });
    this.circle.on('pointerout', () => { this.circle.setStrokeStyle(2, 0xffffff, 0.6); });
    this.color = color;
  }

  moveTo(x, y) {
    this.scene.tweens.add({ targets: this.container, x, y, duration: 600, ease: 'Sine.easeInOut' });
    this.x = x; this.y = y;
  }

  showSpeechBubble(text) {
    const display = text.length > 120 ? text.slice(0, 117) + '...' : text;
    this.bubbleText.setText(display);
    const textWidth = Math.min(this.bubbleText.width + 20, 160);
    const textHeight = this.bubbleText.height + 16;
    this.bubbleBg.setSize(textWidth, textHeight);
    this.bubbleBg.setY(-28 - textHeight / 2 - 10);
    this.bubbleText.setY(-28 - textHeight / 2 - 10);
    this.bubbleBg.setVisible(true);
    this.bubbleText.setVisible(true);
    this.bubbleBg.setAlpha(0);
    this.bubbleText.setAlpha(0);
    this.scene.tweens.add({ targets: [this.bubbleBg, this.bubbleText], alpha: 1, duration: 200, ease: 'Linear' });
    if (this._bubbleDismissTimer) this._bubbleDismissTimer.remove();
    this._bubbleDismissTimer = this.scene.time.delayedCall(4000, () => {
      this.scene.tweens.add({ targets: [this.bubbleBg, this.bubbleText], alpha: 0, duration: 300, ease: 'Linear', onComplete: () => { this.bubbleBg.setVisible(false); this.bubbleText.setVisible(false); } });
    });
  }

  setPulsing(bool) {
    if (this._isPulsing === bool) return;
    this._isPulsing = bool;
    if (bool) {
      this.thinkDot.setVisible(true);
      this.thinkDot.setText('...');
      this._pulseTimer = this.scene.tweens.add({ targets: this.circle, alpha: 0.4, duration: 500, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    } else {
      this.thinkDot.setVisible(false);
      if (this._pulseTimer) { this._pulseTimer.stop(); this._pulseTimer = null; }
      this.circle.setAlpha(1);
    }
  }

  setTalking(bool) {
    this._isTalking = bool;
    if (bool) this.circle.setStrokeStyle(3, 0xffff44, 1);
    else { this.circle.setStrokeStyle(2, 0xffffff, 0.6); this.bubbleBg.setVisible(false); this.bubbleText.setVisible(false); }
  }

  updateState(agentData) {
    const pos = agentData.state.position;
    this.moveTo(pos.x, pos.y);
    this.setPulsing(agentData.state.isThinking && !agentData.state.isTalking);
    this.setTalking(agentData.state.isTalking);
  }

  destroy() {
    if (this._pulseTimer) this._pulseTimer.stop();
    if (this._bubbleDismissTimer) this._bubbleDismissTimer.remove();
    this.container.destroy();
  }
}
