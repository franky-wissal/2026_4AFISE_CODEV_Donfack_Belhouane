const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";

type GameTickHandler = (payload: any) => void;
type GameEventHandler = (payload: any) => void;
type GameActionHandler = (payload: any) => void;
type GameStateHandler = (payload: any) => void;

class GameWebSocket {
  private socket: WebSocket | null = null;
  private tickHandlers = new Set<GameTickHandler>();
  private eventHandlers = new Set<GameEventHandler>();
  private actionHandlers = new Set<GameActionHandler>();
  private stateHandlers = new Set<GameStateHandler>();

  connect(token?: string) {
    const url = token ? `${WS_URL}?token=${token}` : WS_URL;
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log("[WebSocket] Connecté");
    };

    this.socket.onmessage = (event) => {
      try {
        const { channel, payload } = JSON.parse(event.data);
        switch (channel) {
          case "game:tick":
            this.tickHandlers.forEach((h) => h(payload));
            break;
          case "game:event":
            this.eventHandlers.forEach((h) => h(payload));
            break;
          case "game:state":
            this.stateHandlers.forEach((h) => h(payload));
            break;
          default:
            console.warn("[WebSocket] Canal inconnu:", channel);
        }
      } catch (e) {
        console.error("[WebSocket] Erreur de parsing:", e);
      }
    };

    this.socket.onclose = () => {
      console.log("[WebSocket] Déconnecté");
      this.socket = null;
    };

    this.socket.onerror = (err) => {
      console.error("[WebSocket] Erreur:", err);
    };
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  sendAction(action: string, payload: any) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ channel: "game:action", action, payload }));
    }
  }

  onTick(handler: GameTickHandler) {
    this.tickHandlers.add(handler);
    return () => this.tickHandlers.delete(handler);
  }

  onEvent(handler: GameEventHandler) {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  onState(handler: GameStateHandler) {
    this.stateHandlers.add(handler);
    return () => this.stateHandlers.delete(handler);
  }
}

export const gameWS = new GameWebSocket();