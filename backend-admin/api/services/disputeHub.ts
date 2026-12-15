const WebSocket = require('ws');

class DisputeHub {
  rooms: Map<string, Set<any>>;

  constructor() {
    this.rooms = new Map();
  }

  subscribe(disputeId: string, ws: any) {
    if (!this.rooms.has(disputeId)) this.rooms.set(disputeId, new Set());
    this.rooms.get(disputeId)!.add(ws);
    if (!ws.disputeIds) ws.disputeIds = new Set();
    ws.disputeIds.add(disputeId);
  }

  unsubscribeAll(ws: any) {
    if (!ws.disputeIds) return;
    for (const disputeId of ws.disputeIds) {
      const set = this.rooms.get(disputeId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) this.rooms.delete(disputeId);
      }
    }
    ws.disputeIds.clear();
  }

  broadcast(disputeId: string, payload: unknown) {
    const set = this.rooms.get(disputeId);
    if (!set) return;
    const raw = JSON.stringify(payload);
    for (const client of set) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(raw);
      }
    }
  }
}

module.exports = new DisputeHub();

