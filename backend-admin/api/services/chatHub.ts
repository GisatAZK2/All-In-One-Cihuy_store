const WebSocket = require('ws');

class ChatHub {
  rooms: Map<any, any>;
  clients: Set<any>;

  constructor() {
    this.rooms = new Map<any, any>();
    this.clients = new Set<any>();
  }

  add(client, chatID) {
    if (!this.rooms.has(chatID)) this.rooms.set(chatID, new Set<any>());
    this.rooms.get(chatID).add(client);
    client.chatIDs.add(chatID);
  }

  remove(client) {
    for (const chatID of client.chatIDs) {
      const room = this.rooms.get(chatID);
      if (!room) continue;
      room.delete(client);
      if (room.size === 0) this.rooms.delete(chatID);
    }
    client.chatIDs.clear();
    this.clients.delete(client);
  }

  send(client, payload) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(payload));
    }
  }

  broadcastChat(chatID, payload) {
    for (const client of this.rooms.get(chatID) || []) {
      this.send(client, payload);
    }
  }

  broadcastParticipants(chat, payload) {
    for (const client of this.clients) {
      const isUser = client.principal.type === 'user' && client.principal.id === chat.user_id;
      const isSeller = chat.seller_id && client.principal.type === 'seller' && client.principal.id === chat.seller_id;
      if (isUser || isSeller) this.send(client, payload);
    }
  }
}

module.exports = ChatHub;
