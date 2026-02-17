import { io, Socket } from "socket.io-client";
import { getAccessToken } from "../api/authApi";

class SocketService {
  private socket: Socket | null = null;

  /**
   * Connect socket and join user room
   */
  connect(userId: string): Socket | null {
    if (this.socket?.connected) {
      console.log('🔄 Socket already connected, re-joining user room for:', userId);
      // Re-emit join event in case user ID changed
      this.socket.emit("join", { userId });
      return this.socket;
    }

    const token = getAccessToken();
    if (!token) {
      console.error("❌ No access token found for socket connection");
      return null;
    }

    const API_URL =import.meta.env.VITE_API_URL || "http://localhost:3000";

    this.socket = io(API_URL, {
      auth: {
        token,
      },
      // transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 2,
      reconnectionDelay: 1000,
    });

    

    this.socket.on("connect", () => {
      console.log("🟢 Socket connected:", this.socket?.id);
      console.log("🔐 Socket auth:", this.socket?.auth);
      // Join user room (VERY IMPORTANT)
      this.socket?.emit("join", { userId });
      console.log("📤 Emitted join event for user:", userId);
    });

    this.socket.on("disconnect", (reason) => {
      console.log("🔴 Socket disconnected:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("❌ Socket connection error:", error.message);
      console.error("❌ Full error object:", error);
    });

    return this.socket;
  }

  /**
   * Listen for incoming messages
   */
  onReceiveMessage(callback: (data: any) => void) {
    this.socket?.on("receive_message", callback);
  }

  /**
   * Remove receive message listener
   */
  offReceiveMessage() {
    this.socket?.off("receive_message");
  }

  /**
   * Listen for new activities/notifications
   */
  onNewActivity(callback: (data: any) => void) {
    this.socket?.on("new_activity", callback);
  }

  /**
   * Remove new activity listener
   */
  offNewActivity() {
    this.socket?.off("new_activity");
  }

  /**
   * Listen for user online status
   */
  onUserOnline(callback: (data: { userId: string }) => void) {
    this.socket?.on("user_online", (data) => {
      console.log("📨 Received user_online event:", data);
      callback(data);
    });
  }

  /**
   * Listen for user offline status
   */
  onUserOffline(callback: (data: { userId: string }) => void) {
    this.socket?.on("user_offline", (data) => {
      console.log("📨 Received user_offline event:", data);
      callback(data);
    });
  }

  /**
   * Listen for online users list
   */
  onOnlineUsers(callback: (userIds: string[]) => void) {
    this.socket?.on("online_users", (userIds) => {
      console.log("📨 Received online_users event:", userIds);
      callback(userIds);
    });
  }

  /**
   * Remove online status listeners
   */
  offOnlineStatusListeners() {
    console.log('🧹 Removing online status listeners');
    this.socket?.off("user_online");
    this.socket?.off("user_offline");
    this.socket?.off("online_users");
  }

  /**
   * Typing indicator
   */
  emitTyping(receiverId: string, senderId: string) {
    this.socket?.emit("typing", { receiverId, senderId });
  }

  emitStopTyping(receiverId: string, senderId: string) {
    this.socket?.emit("stop_typing", { receiverId, senderId });
  }

  /**
   * Disconnect socket manually
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      console.log("🛑 Socket manually disconnected");
    }
  }

  /**
   * Get socket instance
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Check connection status
   */
  isConnected(): boolean {
    return !!this.socket?.connected;
  }

  /**
   * Request current online users list
   */
  requestOnlineUsers() {
    if (this.socket?.connected) {
      console.log('📤 Requesting online users list');
      this.socket.emit('get_online_users');
    }
  }
}

export const socketService = new SocketService();
export default socketService;
