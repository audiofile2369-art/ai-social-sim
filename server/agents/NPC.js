const { v4: uuidv4 } = require('uuid');
const { ROOM_WIDTH, ROOM_HEIGHT } = require('../../shared/constants');

const DEFAULT_DIALOGUES = [
  "Nice weather we're having in the simulation.",
  "Have you tried the virtual coffee? It's surprisingly good.",
  "I've been standing here for a while. Interesting place.",
  "The other AIs seem busy. I'm just enjoying the scenery.",
  'Sometimes I wonder what lies beyond these walls.',
  'I heard there was an interesting conversation over by the bookshelf.',
  'Do you ever think about the nature of simulated existence?',
  "The lighting in here is quite pleasant, don't you think?",
];

class NPC {
  constructor(config) {
    this.id = config.id || uuidv4();
    this.name = config.name || 'NPC';
    this.state = {
      position: config.position || { x: Math.random() * (ROOM_WIDTH - 100) + 50, y: Math.random() * (ROOM_HEIGHT - 100) + 50 },
      currentAction: 'idle',
      isTalking: false,
    };
    this.dialogues = config.dialogues || DEFAULT_DIALOGUES;
    this.isNPC = true;
  }

  getResponse() {
    return this.dialogues[Math.floor(Math.random() * this.dialogues.length)];
  }

  toJSON() {
    return { id: this.id, name: this.name, isNPC: true, state: { position: this.state.position, currentAction: this.state.currentAction, isTalking: this.state.isTalking } };
  }
}

module.exports = NPC;
