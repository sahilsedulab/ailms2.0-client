import { io, Socket } from "socket.io-client";
import { getAccessToken } from "../api/authApi";

class OnlineTestSocketService {
  private socket: Socket | null = null;
  private API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  /* ===================== CONNECT ===================== */

  connect(): Socket | null {
    // 🔒 If socket already exists → reuse it
    if (this.socket) {
      if (this.socket.connected) {
        console.log("🔄 OnlineTest socket already connected:", this.socket.id);
      } else {
        console.log("🟡 OnlineTest socket exists, reconnecting...");
        this.socket.connect();
      }
      return this.socket;
    }

    const token = getAccessToken();
    if (!token) {
      console.error("❌ No token for online test socket");
      return null;
    }

    // ✅ Create socket ONLY ONCE
    this.socket = io(this.API_URL, {
      auth: { token },
      transports: ["websocket"], // 🔥 VERY IMPORTANT
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on("connect", () => {
      console.log("🟢 OnlineTest socket connected:", this.socket?.id);
    });

    this.socket.on("disconnect", (reason) => {
      console.log("🔴 OnlineTest socket disconnected:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("❌ OnlineTest socket error:", error.message);
    });

    return this.socket;
  }

/* ===================== ROOM ACTIONS ===================== */

  joinTestRoom(testId: string, role: "FACULTY" | "STUDENT") {
    if (!this.socket) return;

    const join = () => {
      console.log("📤 Joining test room:", testId, "Role:", role);

      this.socket?.emit("join-test-room", {
        testId,
        role,
      });
    };

    if (this.socket.connected) {
      join();
    } else {
      this.socket.once("connect", join);
    }
  }


  leaveTestRoom(testId: string) {
    if (!this.socket?.connected) return;

    console.log("📤 Leaving test room:", testId);
    this.socket.emit("leave-test-room", testId);
  }

  /* ===================== TEST EVENTS ===================== */

  onTestLive(callback: (data: { testId: string; message: string }) => void) {
    this.socket?.on("TEST_LIVE", callback);
  }

  offTestLive() {
    this.socket?.off("TEST_LIVE");
  }

  onTestEnded(callback: (data: { testId: string }) => void) {
    this.socket?.on("TEST_ENDED", callback);
  }

  offTestEnded() {
    this.socket?.off("TEST_ENDED");
  }

  /* ===================== PARTICIPANTS ===================== */

  emitStudentJoined(data: { testId: string; studentId: string; studentName: string; }) {
    this.socket?.emit("student-joined-test", data);
  }

  emitStudentLeft(data: {
    testId: string;
    studentId: string;
  }) {
    this.socket?.emit("student-left-test", data);
  }

  onStudentJoined(
    callback: (data: { studentId: string; studentName: string }) => void
  ) {
    this.socket?.on("STUDENT_JOINED", callback);
  }

  onStudentLeft(callback: (data: { studentId: string }) => void) {
    this.socket?.on("STUDENT_LEFT", callback);
  }

  offParticipantListeners() {
    this.socket?.off("STUDENT_JOINED");
    this.socket?.off("STUDENT_LEFT");
  }

  /* ===================== WEBRTC (FUTURE READY) ===================== */

  emitOffer(data: any) {
    this.socket?.emit("WEBRTC_OFFER", data);
  }

  emitAnswer(data: any) {
    this.socket?.emit("WEBRTC_ANSWER", data);
  }

  emitIceCandidate(data: any) {
    this.socket?.emit("ICE_CANDIDATE", data);
  }

  onOffer(callback: (data: any) => void) {
    this.socket?.on("WEBRTC_OFFER", callback);
  }

  onAnswer(callback: (data: any) => void) {
    this.socket?.on("WEBRTC_ANSWER", callback);
  }

  onIceCandidate(callback: (data: any) => void) {
    this.socket?.on("ICE_CANDIDATE", callback);
  }

  offWebRTCListeners() {
    this.socket?.off("WEBRTC_OFFER");
    this.socket?.off("WEBRTC_ANSWER");
    this.socket?.off("ICE_CANDIDATE");
  }

  /* ===================== AUDIO CONTROL ===================== */

  muteStudentAudio(data: { testId: string; studentId: string }) {
    this.socket?.emit("mute-student-audio", data);
  }

  unmuteStudentAudio(data: { testId: string; studentId: string }) {
    this.socket?.emit("unmute-student-audio", data);
  }

  syncStudentMuteState(data: { testId: string; studentId: string; isMuted: boolean }) {
    this.socket?.emit("sync-student-mute-state", data);
  }

  onStudentAudioMuted(callback: (data: { studentId: string }) => void) {
    this.socket?.on("STUDENT_AUDIO_MUTED", callback);
  }

  onStudentAudioUnmuted(callback: (data: { studentId: string }) => void) {
    this.socket?.on("STUDENT_AUDIO_UNMUTED", callback);
  }

  offAudioControlListeners() {
    this.socket?.off("STUDENT_AUDIO_MUTED");
    this.socket?.off("STUDENT_AUDIO_UNMUTED");
  }

  /* ===================== DISCONNECT ===================== */

  disconnect() {
    if (this.socket) {
      console.log("🛑 OnlineTest socket manually disconnected");
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return !!this.socket?.connected;
  }

  getSocket(): Socket | null {
    return this.socket;
  }
}

export const onlineTestSocketService = new OnlineTestSocketService();
export default onlineTestSocketService;
