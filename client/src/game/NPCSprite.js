export default class NPCSprite {
  constructor(scene, npc) {
    this.scene = scene;
    this.npcId = npc.id;
    this.npcName = npc.name;
    this.x = npc.state.position.x;
    this.y = npc.state.position.y;
    const color = 0x6b7280;
    this.container = scene.add.container(this.x, this.y);
    this.shadow = scene.add.ellipse(2, 6, 26, 9, 0x000000, 0.2);
    this.container.add(this.shadow);
    this.body = scene.add.rectangle(0, 0, 24, 24, color);
    this.body.setStrokeStyle(2, 0xaaaaaa, 0.5);
    this.container.add(this.body);
    this.badge = scene.add.circle(10, -10, 6, 0x1a1a2e);
    this.badge.setStrokeStyle(1.5, 0x999999, 0.8);
    this.container.add(this.badge);
    this.badgeText = scene.add.text(10, -10, 'N', { fontSize: '8px', color: '#cccccc', fontFamily: 'monospace' }).setOrigin(0.5, 0.5);
    this.container.add(this.badgeText);
    this.nameTag = scene.add.text(0, -26, npc.name, { fontSize: '10px', color: '#bbbbbb', fontFamily: 'Segoe UI, system-ui, sans-serif', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 1);
    this.container.add(this.nameTag);
    this.bubbleBg = scene.add.rectangle(0, -55, 140, 32, 0xffffff, 0.9);
    this.bubbleBg.setStrokeStyle(1, 0xaaaaaa, 1);
    this.bubbleBg.setVisible(false);
    this.container.add(this.bubbleBg);
    this.bubbleText = scene.add.text(0, -55, '', { fontSize: '10px', color: '#333333', fontFamily: 'Segoe UI, system-ui, sans-serif', wordWrap: { width: 128 }, align: 'center' }).setOrigin(0.5, 0.5);
    this.bubbleText.setVisible(false);
    this.container.add(this.bubbleText);
    this._bubbleDismissTimer = null;
    scene.tweens.add({ targets: this.container, y: this.y + 3, duration: 2000 + Math.random() * 1000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    this.color = color;
  }

  showSpeechBubble(text) {
    const display = text.length > 100 ? text.slice(0, 97) + '...' : text;
    this.bubbleText.setText(display);
    const textWidth = Math.min(this.bubbleText.width + 20, 150);
    const textHeight = this.bubbleText.height + 16;
    this.bubbleBg.setSize(textWidth, textHeight);
    this.bubbleBg.setY(-26 - textHeight / 2 - 8);
    this.bubbleText.setY(-26 - textHeight / 2 - 8);
    this.bubbleBg.setVisible(true);
    this.bubbleText.setVisible(true);
    this.bubbleBg.setAlpha(0);
    this.bubbleText.setAlpha(0);
    this.scene.tweens.add({ targets: [this.bubbleBg, this.bubbleText], alpha: 1, duration: 200 });
    if (this._bubbleDismissTimer) this._bubbleDismissTimer.remove();
    this._bubbleDismissTimer = this.scene.time.delayedCall(4000, () => {
      this.scene.tweens.add({ targets: [this.bubbleBg, this.bubbleText], alpha: 0, duration: 300, onComplete: () => { this.bubbleBg.setVisible(false); this.bubbleText.setVisible(false); } });
    });
  }

  updateState(npcData) {
    if (npcData.state.isTalking) this.body.setStrokeStyle(2, 0xffff88, 0.8);
    else this.body.setStrokeStyle(2, 0xaaaaaa, 0.5);
  }

  destroy() {
    if (this._bubbleDismissTimer) this._bubbleDismissTimer.remove();
    this.container.destroy();
  }
}
