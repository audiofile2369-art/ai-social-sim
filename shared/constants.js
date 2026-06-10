// Shared constants between client and server
const TICK_INTERVAL = 4000;
const CONVERSATION_RANGE = 80;
const WANDER_RANGE = 400;
const ROOM_WIDTH = 800;
const ROOM_HEIGHT = 600;
const MAX_CONVERSATION_TURNS = 6;
const MAX_MEMORY_ENTRIES = 20;

// For CommonJS (server)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TICK_INTERVAL,
    CONVERSATION_RANGE,
    WANDER_RANGE,
    ROOM_WIDTH,
    ROOM_HEIGHT,
    MAX_CONVERSATION_TURNS,
    MAX_MEMORY_ENTRIES,
  };
}

// For ES modules (client)
export {
  TICK_INTERVAL,
  CONVERSATION_RANGE,
  WANDER_RANGE,
  ROOM_WIDTH,
  ROOM_HEIGHT,
  MAX_CONVERSATION_TURNS,
  MAX_MEMORY_ENTRIES,
};
