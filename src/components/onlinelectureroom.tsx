import { useEffect, useRef, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { io, Socket } from "socket.io-client";

// Helper to create socket with proper configuration
const createSocket = (): Socket => {
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return io(API_URL, {
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
};

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    { urls: "stun:stun.stunprotocol.org:3478" },
    { urls: "stun:stun.cloudflare.com:3478" },
    { urls: "stun:openrelay.metered.ca:80" },
    { urls: "stun:stun.relay.metered.ca:80" }
  ],
};

interface PeerMap {
  [id: string]: RTCPeerConnection;
}

interface RemoteStream {
  id: string;
  stream: MediaStream;
  userName: string;
  role: string;
}

const OnlineLectureRoom = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lectureId } = useParams();

  const role: "faculty" | "student" = location.state?.role || "student";
  const userName = localStorage.getItem("user_name") || "User";
  const userId = localStorage.getItem("user_id") || "unknown";

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStream = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const peers = useRef<PeerMap>({});
  const remoteVideoRefs = useRef<{ [id: string]: HTMLVideoElement | null }>({});
  const pendingIceRef = useRef<Array<{ targetId: string; candidate: RTCIceCandidate }>>([]);

  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([]);
  const [ended, setEnded] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<string>("connecting");

  /* ---------- MEDIA ---------- */
  const initMedia = async () => {
    try {
      let stream: MediaStream | null = null;
      
      try {
        // Try to get both video and audio
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
        console.log("✅ Got both video and audio");
      } catch (err: any) {
        console.warn("⚠️ Could not get video+audio, trying audio only:", err.message);
        
        // Fallback: try audio only
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          console.log("✅ Got audio only (video unavailable)");
        } catch (audioErr: any) {
          console.error("❌ Could not get audio:", audioErr.message);
          setConnectionStatus("error");
          alert("Cannot access camera/microphone. Please check permissions and ensure no other app is using them.");
          throw audioErr;
        }
      }
      
      localStream.current = stream;
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.muted = true;
        localVideoRef.current.playsInline = true;
        const playPromise = localVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            // Ignore AbortError from React StrictMode
            if (err.name !== 'AbortError') {
              console.error("❌ Error playing local video:", err);
            }
          });
        }
      }
      setConnectionStatus("connected");
    } catch (error) {
      console.error("Error accessing media devices:", error);
      setConnectionStatus("error");
    }
  };

  /* ---------- PEER ---------- */
  const createPeer = (targetId: string, targetName: string, targetRole: string) => {
    if (peers.current[targetId]) {
      console.log("Peer already exists for:", targetId);
      return peers.current[targetId];
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socketRef.current?.emit("ice-candidate", {
          lectureId,
          target: targetId,
          candidate: e.candidate,
        });
      }
    };

    pc.ontrack = async (e) => {
      console.log("✅ Received track from:", targetId, e.streams[0]);
      console.log("📊 Track details:", {
        videoTracks: e.streams[0].getVideoTracks().length,
        audioTracks: e.streams[0].getAudioTracks().length,
        audioTrackEnabled: e.streams[0].getAudioTracks()[0]?.enabled
      });
      
      // Ensure audio tracks are enabled
      e.streams[0].getAudioTracks().forEach((track) => {
        if (!track.enabled) {
          console.log("🔊 Enabling audio track from", targetName);
          track.enabled = true;
        }
      });
      
      setRemoteStreams((prev) => {
        const exists = prev.find((p) => p.id === targetId);
        if (exists) return prev;
        return [...prev, { 
          id: targetId, 
          stream: e.streams[0],
          userName: targetName,
          role: targetRole
        }];
      });
      
      // Log audio track status
      const audioTracks = e.streams[0].getAudioTracks();
      audioTracks.forEach((track, index) => {
        console.log(`🎤 Audio track ${index} from ${targetName}:`, {
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState,
          kind: track.kind
        });
      });
      
      // Add any pending ICE candidates for this peer
      const pending = pendingIceRef.current.filter(ice => ice.targetId === targetId);
      for (const iceData of pending) {
        try {
          await pc.addIceCandidate(iceData.candidate);
          console.log("✅ Added pending ICE candidate for:", targetId);
        } catch (err) {
          console.error("Error adding pending ICE candidate:", err);
        }
      }
      pendingIceRef.current = pendingIceRef.current.filter(ice => ice.targetId !== targetId);
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log(`🔗 ICE connection state with ${targetId}:`, state);
      
      if (state === "connected" || state === "completed") {
        setConnectionStatus("connected");
        console.log(`✅ Connected to ${targetName} (${targetRole})`);
      } else if (state === "failed") {
        console.error(`❌ Connection failed with ${targetId}, attempting restart...`);
        setConnectionStatus("connection-failed");
        // Try to restart ICE
        try {
          pc.restartIce();
          console.log("🔄 ICE restart initiated");
        } catch (err) {
          console.error("Error restarting ICE:", err);
        }
      } else if (state === "checking") {
        setConnectionStatus("connecting");
      } else if (state === "disconnected") {
        console.log(`⚠️ Disconnected from ${targetName}, attempting to reconnect...`);
        setConnectionStatus("connecting");
        try {
          pc.restartIce();
        } catch (err) {
          console.error("Error restarting ICE on disconnect:", err);
        }
      }
    };

    // Add local tracks to peer connection
    if (localStream.current) {
      localStream.current.getTracks().forEach((t) => {
        pc.addTrack(t, localStream.current!);
      });
    }

    peers.current[targetId] = pc;
    return pc;
  };

  const removePeer = (targetId: string) => {
    if (peers.current[targetId]) {
      peers.current[targetId].close();
      delete peers.current[targetId];
    }
    setRemoteStreams((prev) => prev.filter((p) => p.id !== targetId));
    delete remoteVideoRefs.current[targetId];
  };

  /* ---------- SOCKET ---------- */
  const initSocket = () => {
    if (!socketRef.current) {
      socketRef.current = createSocket();
    }
    
    const s = socketRef.current;

    // Add error handlers
    s.on("connect_error", (error) => {
      console.error("❌ Socket connection error:", error);
      setConnectionStatus("error");
    });

    s.on("disconnect", (reason) => {
      console.log("🔴 Socket disconnected:", reason);
      if (reason === "io server disconnect") {
        setConnectionStatus("error");
      }
    });

    s.emit("join-lecture", {
      lectureId,
      userId: userId,
      userName,
      role,
    });

    // Handle existing participants when joining
    s.on("existing-participants", async ({ participants }) => {
      console.log("👥 Existing participants:", participants);
      if (participants.length === 0) {
        console.log("📭 No existing participants, waiting for others to join...");
        return;
      }
      
      for (const participant of participants) {
        // Faculty always creates offers to connect to existing participants
        if (role === "faculty") {
          console.log(`🔗 Faculty connecting to existing participant: ${participant.name}`);
          // Small delay to ensure peer connection is ready
          setTimeout(() => {
            connectToParticipant(participant.id, participant.name, participant.role);
          }, 300);
          
          // Retry after 2 seconds if connection not established
          setTimeout(() => {
            if (!peers.current[participant.id]?.remoteDescription) {
              console.log(`🔄 Retrying connection to ${participant.name}...`);
              connectToParticipant(participant.id, participant.name, participant.role);
            }
          }, 2000);
        }
        // Students wait for faculty to create offers
        // But if there's no faculty, we might need to handle differently
        if (role === "student") {
          const hasFaculty = participants.some((p: { role: string }) => p.role === "faculty");
          if (!hasFaculty) {
            console.log("⚠️ No faculty in room, waiting for faculty to join...");
          }
        }
      }
    });

    // When someone joins, faculty creates offer to connect
    s.on("user-joined-lecture", async ({ socketId, userName: joinedUserName, role: joinedRole }) => {
      console.log(`👤 User joined: ${joinedUserName} (${joinedRole}) - ${socketId}`);
      // Only faculty creates offers when someone joins
      // Students will receive offers from faculty
      if (role === "faculty") {
        console.log(`🔗 Faculty creating offer for new joiner: ${joinedUserName}`);
        // Small delay to ensure peer connection is ready
        setTimeout(() => {
          connectToParticipant(socketId, joinedUserName, joinedRole);
        }, 300);
      }
    });

    // Handle offers from any participant
    s.on("offer", async ({ socketId, offer }) => {
      console.log("Received offer from:", socketId);
      await handleOffer(socketId, offer);
    });

    // FACULTY receives answer from student
    s.on("answer", async ({ socketId, answer }) => {
      console.log("📥 Received answer from:", socketId);
      const pc = peers.current[socketId];
      if (!pc) {
        console.error("❌ No peer connection found for:", socketId);
        return;
      }
      
      if (pc.signalingState === "have-local-offer") {
        try {
          console.log("✅ Setting remote description (answer)");
          await pc.setRemoteDescription(answer);
          
          // Add any pending ICE candidates
          const pending = pendingIceRef.current.filter(ice => ice.targetId === socketId);
          for (const iceData of pending) {
            try {
              await pc.addIceCandidate(iceData.candidate);
            } catch (err) {
              console.error("Error adding pending ICE candidate:", err);
            }
          }
          pendingIceRef.current = pendingIceRef.current.filter(ice => ice.targetId !== socketId);
        } catch (error) {
          console.error("❌ Error setting remote description:", error);
        }
      } else {
        console.log("⚠️ Cannot set answer, signaling state:", pc.signalingState);
      }
    });

    // ICE candidates
    s.on("ice-candidate", async ({ socketId, candidate }) => {
      console.log("📥 Received ICE candidate from:", socketId);
      const pc = peers.current[socketId];
      if (pc) {
        try {
          const ice = new RTCIceCandidate(candidate);
          if (pc.remoteDescription) {
            await pc.addIceCandidate(ice);
            console.log("✅ ICE candidate added for:", socketId);
          } else {
            console.log("⏳ Storing ICE candidate (no remote description yet)");
            pendingIceRef.current.push({ targetId: socketId, candidate: ice });
          }
        } catch (error) {
          console.error("❌ Error adding ICE candidate:", error);
        }
      } else {
        console.log("⏳ Storing ICE candidate (peer not created yet)");
        const ice = new RTCIceCandidate(candidate);
        pendingIceRef.current.push({ targetId: socketId, candidate: ice });
      }
    });

    // User left
    s.on("user-left-lecture", ({ socketId }) => {
      console.log("User left:", socketId);
      removePeer(socketId);
    });

    // Lecture ended
    s.on("lecture-ended", () => {
      setEnded(true);
      setTimeout(() => leave(), 2000);
    });
  };

  const connectToParticipant = async (targetId: string, targetName: string, targetRole: string) => {
    if (peers.current[targetId]) {
      console.log("✅ Already connected to:", targetId);
      return;
    }

    console.log(`🔗 Connecting to ${targetName} (${targetRole}) - ${targetId}`);
    const pc = createPeer(targetId, targetName, targetRole);
    
    try {
      if (pc.signalingState !== "stable") {
        console.log("⏳ Waiting for stable signaling state, current:", pc.signalingState);
        // Wait a bit and retry
        setTimeout(async () => {
          if (pc.signalingState === "stable" && !peers.current[targetId]?.localDescription) {
            await connectToParticipant(targetId, targetName, targetRole);
          }
        }, 500);
        return;
      }

      console.log("📤 Creating offer for:", targetId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      console.log("✅ Offer created and sent to:", targetId);
      socketRef.current?.emit("offer", { 
        lectureId,
        target: targetId, 
        offer 
      });
    } catch (error) {
      console.error("❌ Error creating offer:", error);
    }
  };

  const handleOffer = async (socketId: string, offer: RTCSessionDescriptionInit) => {
    console.log("📥 Handling offer from:", socketId);
    
    // Get participant info from existing streams or use defaults
    const existing = remoteStreams.find(s => s.id === socketId);
    const targetName = existing?.userName || "Unknown";
    const targetRole = existing?.role || "unknown";

    // Check if peer already exists
    if (peers.current[socketId]) {
      console.log("⚠️ Peer already exists for:", socketId);
      const existingPc = peers.current[socketId];
      if (existingPc.signalingState === "have-remote-offer" || existingPc.remoteDescription) {
        console.log("⚠️ Already processing offer for this peer");
        return;
      }
    }

    const pc = createPeer(socketId, targetName, targetRole);
    
    try {
      if (pc.signalingState !== "stable") {
        console.log("⏳ Cannot handle offer, signaling state:", pc.signalingState);
        // Wait and retry
        setTimeout(async () => {
          if (pc.signalingState === "stable") {
            await handleOffer(socketId, offer);
          }
        }, 500);
        return;
      }

      console.log("📥 Setting remote description from:", socketId);
      await pc.setRemoteDescription(offer);
      console.log("✅ Offer set as remote description");
      
      // Add pending ICE candidates
      const pending = pendingIceRef.current.filter(ice => ice.targetId === socketId);
      for (const iceData of pending) {
        try {
          await pc.addIceCandidate(iceData.candidate);
          console.log("✅ Added pending ICE candidate for:", socketId);
        } catch (err) {
          console.error("Error adding pending ICE candidate:", err);
        }
      }
      pendingIceRef.current = pendingIceRef.current.filter(ice => ice.targetId !== socketId);
      
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log("✅ Answer created and sent to:", socketId);
      socketRef.current?.emit("answer", { 
        lectureId,
        target: socketId, 
        answer 
      });
    } catch (error) {
      console.error("❌ Error handling offer:", error);
    }
  };

  /* ---------- CONTROLS ---------- */
  const toggleMic = () => {
    if (localStream.current) {
      const audioTrack = localStream.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicOn(audioTrack.enabled);
      }
    }
  };

  const toggleCam = () => {
    if (localStream.current) {
      const videoTrack = localStream.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCamOn(videoTrack.enabled);
      }
    }
  };

  const leave = () => {
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    localStream.current?.getTracks().forEach((t) => t.stop());
    Object.values(peers.current).forEach((pc) => pc.close());
    navigate("/dashboard");
  };

  const endLecture = () => {
    socketRef.current?.emit("end-lecture", { lectureId });
  };

  /* ---------- LIFECYCLE ---------- */
  useEffect(() => {
    initMedia().then(initSocket);

    return () => {
      console.log("🧹 Cleaning up online lecture room...");
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      localStream.current?.getTracks().forEach((t) => t.stop());
      localStream.current = null;
      Object.values(peers.current).forEach((pc) => pc.close());
      peers.current = {};
      remoteVideoRefs.current = {};
      pendingIceRef.current = [];
    };
  }, []);

  // Update video elements when remote streams change
  useEffect(() => {
    remoteStreams.forEach((remote) => {
      const videoEl = remoteVideoRefs.current[remote.id];
      if (videoEl && videoEl.srcObject !== remote.stream) {
        videoEl.srcObject = remote.stream;
        videoEl.playsInline = true;
        videoEl.muted = false; // Ensure audio is not muted
        videoEl.volume = 1.0; // Set volume to max
        
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              console.log(`✅ Remote video playing for ${remote.userName}`);
            })
            .catch(err => {
              // Ignore AbortError from React StrictMode
              if (err.name !== 'AbortError') {
                console.error(`❌ Error playing remote video for ${remote.userName}:`, err);
              }
            });
        }
        
        // Log audio track status
        const audioTracks = remote.stream.getAudioTracks();
        audioTracks.forEach((track, index) => {
          console.log(`🎤 Audio track ${index} from ${remote.userName}:`, {
            enabled: track.enabled,
            muted: track.muted, // Read-only: indicates if SOURCE has mic muted
            readyState: track.readyState
          });
          if (track.muted) {
            console.log(`ℹ️ Note: Audio track from ${remote.userName} is muted at source. You'll hear audio when they unmute their mic.`);
          }
        });
      }
    });
  }, [remoteStreams]);

  /* ---------- UI ---------- */
  if (ended) {
    return (
        <div
  className="min-h-screen 
             flex items-center justify-center
             bg-gray-100 dark:bg-black
             text-gray-900 dark:text-white"
>
  <div className="text-center">
    <h1 className="text-3xl font-bold mb-3">
      {role === "faculty"
        ? "You ended the lecture"
        : "Lecture ended by faculty"}
    </h1>

    <p className="text-gray-600 dark:text-gray-400 text-sm">
      Thank you for participating.
    </p>
  </div>
</div>
    );
  }

  const totalParticipants = remoteStreams.length + 1; // +1 for local
  const gridCols = totalParticipants === 1 ? 1 : totalParticipants === 2 ? 2 : totalParticipants <= 4 ? 2 : 3;
  const gridRows = Math.ceil(totalParticipants / gridCols);

 return (
  <div
    className="min-h-screen 
               bg-gradient-to-br 
               from-gray-100 to-white 
               dark:from-slate-900 dark:to-black 
               text-gray-900 dark:text-white 
               flex flex-col"
  >
    {/* ================= HEADER ================= */}
    <div
      className="p-4 
                 bg-white/90 dark:bg-slate-800/90 
                 backdrop-blur-sm 
                 border-b border-gray-200 dark:border-slate-700 
                 flex items-center justify-between"
    >
      <div>
        <h1 className="text-xl font-bold">Online Lecture</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {role === "faculty" ? "👨‍🏫 Faculty" : "👨‍🎓 Student"} • {userName}
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* Connection Status */}
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${
            connectionStatus === "connected"
              ? "bg-green-600"
              : connectionStatus === "connecting"
              ? "bg-yellow-600"
              : "bg-red-600"
          }`}
        >
          {connectionStatus === "connected"
            ? "🟢 Connected"
            : connectionStatus === "connecting"
            ? "🟡 Connecting..."
            : "🔴 Error"}
        </span>

        <span className="text-sm text-gray-600 dark:text-gray-400">
          {totalParticipants} participant
          {totalParticipants !== 1 ? "s" : ""}
        </span>
      </div>
    </div>

    {/* ================= VIDEO GRID ================= */}
    <div className="flex-1 p-4 overflow-auto">
      <div
        className="grid gap-4 h-full"
        style={{
          gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
        }}
      >
        {/* ========== LOCAL VIDEO ========== */}
        <div className="relative bg-gray-200 dark:bg-black rounded-xl overflow-hidden border-2 border-purple-500">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
          />

          <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold">
            You ({role})
          </div>

          {!camOn && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-300 dark:bg-gray-900">
              <div className="text-center">
                <svg
                  className="w-12 h-12 mx-auto mb-2 text-gray-500 dark:text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-gray-600 dark:text-gray-400 text-xs">
                  Camera Off
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ========== REMOTE VIDEOS ========== */}
        {remoteStreams.map((remote) => (
          <div
            key={remote.id}
            className="relative bg-gray-200 dark:bg-black rounded-xl overflow-hidden border-2 border-blue-500"
          >
            <video
              ref={(el) => {
                if (el) {
                  el.srcObject = remote.stream;
                  el.playsInline = true;
                  el.muted = false;
                  el.volume = 1.0;
                  el.play().catch(() => {});
                }
              }}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />

            <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold">
              {remote.userName} ({remote.role})
            </div>

            <div className="absolute top-2 right-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        ))}

        {/* ========== WAITING PLACEHOLDER ========== */}
        {remoteStreams.length === 0 && (
          <div className="col-span-2 flex items-center justify-center bg-gray-100 dark:bg-black/50 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-gray-400 dark:border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">
                Waiting for other participants...
              </p>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* ================= CONTROLS ================= */}
    <div
      className="p-4 
                 bg-white/90 dark:bg-slate-800/90 
                 backdrop-blur-sm 
                 border-t border-gray-200 dark:border-slate-700 
                 flex justify-center gap-4 flex-wrap"
    >
      {/* MIC */}
      <button
        onClick={toggleMic}
        className={`px-6 py-3 rounded-lg font-semibold text-white transition-all ${
          micOn ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
        }`}
      >
        {micOn ? "🎤 Mic On" : "🔇 Mic Off"}
      </button>

      {/* CAMERA */}
      <button
        onClick={toggleCam}
        className={`px-6 py-3 rounded-lg font-semibold text-white transition-all ${
          camOn ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
        }`}
      >
        {camOn ? "📹 Camera On" : "📷 Camera Off"}
      </button>

      {/* END LECTURE (Faculty Only) */}
      {role === "faculty" && (
        <button
          onClick={endLecture}
          className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-all"
        >
          🛑 End Lecture
        </button>
      )}

      {/* LEAVE */}
      <button
        onClick={leave}
        className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all"
      >
        🚪 Leave
      </button>
    </div>
  </div>
);

};

export default OnlineLectureRoom;
