import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

interface Props {
  roomId: string;
  vivaId: string;
  role: "faculty" | "student";
  durationMinutes: number;
  expiresAt: string;
  onEnd: () => void;
}

interface PeerConnection {
  pc: RTCPeerConnection;
  stream?: MediaStream;
}

const VivaRoom = ({ roomId, role }: Props) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const peersRef = useRef<{ [socketId: string]: PeerConnection }>({});
  const localStreamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const pendingIceRef = useRef<Array<{ from: string; candidate: RTCIceCandidate }>>([]);
  const remoteVideoRefsRef = useRef<{ [socketId: string]: HTMLVideoElement | null }>({});

  const [status, setStatus] = useState("connecting");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [ended, setEnded] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<Array<{ socketId: string; stream: MediaStream }>>([]);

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

  const createPeerConnection = (peerId: string) => {
    if (peersRef.current[peerId]) {
      return peersRef.current[peerId].pc;
    }

    console.log(`🔗 Creating peer connection for ${peerId}`);
    const pc = new RTCPeerConnection(ICE_SERVERS);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    // Handle remote tracks
   pc.ontrack = (event) => {
  console.log(`📡 Track from ${peerId}`, event.streams);

  const stream = event.streams[0];
  if (!stream) return;

  setRemoteStreams(prev => {
    const exists = prev.find(s => s.socketId === peerId);
    if (exists) return prev;
    return [...prev, { socketId: peerId, stream }];
  });
};


    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log(`❄ Sending ICE candidate to ${peerId}`);
        socketRef.current?.emit("ice-candidate", {
          roomId,
          target: peerId,
          candidate: event.candidate,
        });
      }
    };

    // Monitor connection state
    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log(`� ICE connection state with ${peerId}: ${state}`);
      
      if (state === "connected" || state === "completed") {
        setStatus("connected");
      } else if (state === "failed") {
        console.error(`❌ Connection failed with ${peerId}, restarting ICE...`);
        try {
          pc.restartIce();
        } catch (err) {
          console.error("Error restarting ICE:", err);
        }
      }
    };

    peersRef.current[peerId] = { pc };
    return pc;
  };

  const createOffer = async (peerId: string) => {
    if (role !== "faculty") return;

    const pc = createPeerConnection(peerId);
    if (!localStreamRef.current) {
  console.warn("⏳ Waiting for local stream before offer");
  return;
}

    
    if (pc.signalingState !== "stable") {
      console.log(`⏳ Cannot create offer, signaling state: ${pc.signalingState}`);
      return;
    }

    try {
      console.log(`📤 Faculty creating offer for ${peerId}`);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      
      socketRef.current?.emit("offer", {
        roomId,
        target: peerId,
        offer,
      });
    } catch (error) {
      console.error("❌ Error creating offer:", error);
    }
  };

  const handleOffer = async (from: string, offer: RTCSessionDescriptionInit) => {
    if (role !== "student") return;

    const pc = createPeerConnection(from);

    if (pc.signalingState !== "stable") {
      console.log(`⏳ Cannot handle offer, signaling state: ${pc.signalingState}`);
      return;
    }

    try {
      console.log(`📥 Student handling offer from ${from}`);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      // Add pending ICE candidates
      const pending = pendingIceRef.current.filter((ice) => ice.from === from);
      for (const iceData of pending) {
        try {
          await pc.addIceCandidate(iceData.candidate);
        } catch (err) {
          console.error("Error adding pending ICE candidate:", err);
        }
      }
      pendingIceRef.current = pendingIceRef.current.filter((ice) => ice.from !== from);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socketRef.current?.emit("answer", {
        roomId,
        target: from,
        answer,
      });
    } catch (error) {
      console.error("❌ Error handling offer:", error);
    }
  };

  const handleAnswer = async (from: string, answer: RTCSessionDescriptionInit) => {
    if (role !== "faculty") return;

    const pc = peersRef.current[from]?.pc;
    if (!pc) {
      console.error(`❌ No peer connection for ${from}`);
      return;
    }

    if (pc.signalingState !== "have-local-offer") {
      console.log(`⏳ Cannot set answer, signaling state: ${pc.signalingState}`);
      return;
    }

    try {
      console.log(`� Faculty handling answer from ${from}`);
      await pc.setRemoteDescription(new RTCSessionDescription(answer));

      // Add pending ICE candidates
      const pending = pendingIceRef.current.filter((ice) => ice.from === from);
      for (const iceData of pending) {
        try {
          await pc.addIceCandidate(iceData.candidate);
        } catch (err) {
          console.error("Error adding pending ICE candidate:", err);
        }
      }
      pendingIceRef.current = pendingIceRef.current.filter((ice) => ice.from !== from);
    } catch (error) {
      console.error("❌ Error handling answer:", error);
    }
  };

  useEffect(() => {
    setEnded(false);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const socket = io(API_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    // Add socket error handlers
    socket.on("connect_error", (error) => {
      console.error("❌ Socket connection error:", error);
      setStatus("error");
    });

    socket.on("disconnect", (reason) => {
      console.log("🔴 Socket disconnected:", reason);
      if (reason === "io server disconnect") {
        setStatus("error");
      }
    });

    const init = async () => {
      try {
        // Get user media with fallback options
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
            setStatus("error");
            alert("Cannot access camera/microphone. Please check permissions and ensure no other app is using them.");
            return;
          }
        }

        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.muted = true;
          localVideoRef.current.playsInline = true;
          
          const playPromise = localVideoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch((err) => {
              if (err.name !== "AbortError") {
                console.error("❌ Error playing local video:", err);
              }
            });
          }
        }

        // Join room
        console.log(`🚪 Joining room: ${roomId} as ${role}`);
        socket.emit("join-room", { roomId, role });

        // Listen for existing participants
        socket.on("existing-participants", ({ participants }) => {
          console.log("� Existing participants:", participants);
          if (role === "faculty") {
            // Faculty creates offers to all existing participants
            for (const participant of participants) {
              setTimeout(() => {
                createOffer(participant.socketId);
              }, 300);
            }
          }
        });

        // Listen for new user joined
        socket.on("user-joined", ({ socketId, role: joinedRole }) => {
          console.log(`� User joined: ${socketId} as ${joinedRole}`);
          if (role === "faculty") {
            // Faculty creates offer for new joiner
            setTimeout(() => {
              createOffer(socketId);
            }, 300);
          }
        });

        // Listen for offers
        socket.on("offer", ({ from, offer }) => {
          console.log(`📥 Received offer from ${from}`);
          handleOffer(from, offer);
        });

        // Listen for answers
        socket.on("answer", ({ from, answer }) => {
          console.log(`📥 Received answer from ${from}`);
          handleAnswer(from, answer);
        });

        // Listen for ICE candidates
        socket.on("ice-candidate", ({ from, candidate }) => {
          console.log(`❄ Received ICE candidate from ${from}`);
          const pc = peersRef.current[from]?.pc;
          
          try {
            const ice = new RTCIceCandidate(candidate);
            if (pc && pc.remoteDescription) {
              pc.addIceCandidate(ice);
              console.log(`✅ Added ICE candidate from ${from}`);
            } else {
              console.log(`⏳ Storing ICE candidate from ${from}`);
              pendingIceRef.current.push({ from, candidate: ice });
            }
          } catch (error) {
            console.error("❌ Error adding ICE candidate:", error);
          }
        });

        // Listen for viva ended
        socket.on("viva-ended", () => {
          console.log("🛑 Viva ended");
          endCall(false);
        });

        // Listen for user left
        socket.on("user-left", ({ socketId }) => {
          console.log(`� User left: ${socketId}`);
          if (peersRef.current[socketId]) {
            peersRef.current[socketId].pc.close();
            delete peersRef.current[socketId];
            setRemoteStreams((prev) => prev.filter((s) => s.socketId !== socketId));
          }
        });

        setStatus("connected");
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("❌ Error initializing:", error);
          setStatus("error");
        }
      }
    };

    init();

    return () => {
      console.log("🧹 Cleaning up viva room...");
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
      }
      socketRef.current = null;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      Object.values(peersRef.current).forEach((peer) => peer.pc.close());
      peersRef.current = {};
      remoteVideoRefsRef.current = {};
      pendingIceRef.current = [];
    };
  }, [roomId, role]);

  useEffect(() => {
  remoteStreams.forEach(({ socketId, stream }) => {
    const videoEl = remoteVideoRefsRef.current[socketId];
    if (videoEl && videoEl.srcObject !== stream) {
      console.log("🎥 Attaching remote stream to video:", socketId);
      videoEl.srcObject = stream;
      videoEl.playsInline = true;
      videoEl.autoplay = true;

      videoEl.play().catch(err => {
        console.error("Remote video play failed:", err);
      });
    }
  });
}, [remoteStreams]);


  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  };

  const endCall = (silent = false) => {
    Object.values(peersRef.current).forEach((peer) => {
      peer.pc.close();
    });
    peersRef.current = {};
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    if (!silent) setEnded(true);
  };

  const facultyEndViva = () => {
    socketRef.current?.emit("end-viva", { roomId });
    setEnded(true);
    endCall(true);
  };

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
        ? "You ended the viva"
        : "Viva ended by faculty"}
    </h1>

    <p className="text-gray-600 dark:text-gray-400 text-sm">
      Thank you for participating.
    </p>
  </div>
</div>

    );
  }

 return (
  <div
    className="min-h-screen 
               bg-gradient-to-br 
               from-gray-100 to-white 
               dark:from-slate-900 dark:to-black 
               text-gray-900 dark:text-white 
               p-6"
  >
    <div
      className="max-w-6xl mx-auto 
                 bg-white/90 dark:bg-slate-900/80 
                 backdrop-blur-sm
                 rounded-2xl shadow-xl p-6 
                 border border-gray-200 dark:border-slate-700"
    >
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">
          Live Viva ({role})
        </h2>

        <span
          className={`px-3 py-1 rounded text-sm font-semibold text-white ${
            status === "connected" || status === "completed"
              ? "bg-green-600"
              : status === "connecting" || status === "checking"
              ? "bg-yellow-600"
              : status === "failed"
              ? "bg-red-600"
              : "bg-gray-600"
          }`}
        >
          {status}
        </span>
      </div>

      {/* ================= VIDEO GRID ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

        {/* ===== LOCAL VIDEO ===== */}
        <div className="relative">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-80 bg-gray-200 dark:bg-black rounded-xl object-cover"
          />

          <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm">
            You ({role})
          </div>

          {!camOn && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-300 dark:bg-gray-900 rounded-xl">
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

        {/* ===== REMOTE VIDEO ===== */}
        {remoteStreams.length > 0 ? (
          remoteStreams.map((remote) => (
            <div key={remote.socketId} className="relative">
              <video
                ref={(el) => {
                  remoteVideoRefsRef.current[remote.socketId] = el;
                }}
                autoPlay
                playsInline
                muted={false}
                className="w-full h-80 bg-gray-200 dark:bg-black rounded-xl object-cover"
              />

              <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm">
                {role === "faculty" ? "Student" : "Faculty"}
              </div>
            </div>
          ))
        ) : (
          <div className="relative 
                          bg-gray-100 dark:bg-gray-900 
                          rounded-xl flex items-center justify-center border border-dashed border-gray-300 dark:border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-gray-400 dark:border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-gray-600 dark:text-gray-400">
                Waiting for {role === "faculty" ? "student" : "faculty"}...
              </p>
              <p className="text-gray-500 dark:text-gray-500 text-xs mt-2">
                Status: {status}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ================= CONTROLS ================= */}
      <div className="flex justify-center gap-4 flex-wrap">
        <button
          onClick={toggleMic}
          className={`px-4 py-2 rounded font-semibold text-white transition-all ${
            micOn
              ? "bg-green-600 hover:bg-green-700"
              : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {micOn ? "🎤 Mic On" : "🔇 Mic Off"}
        </button>

        <button
          onClick={toggleCam}
          className={`px-4 py-2 rounded font-semibold text-white transition-all ${
            camOn
              ? "bg-green-600 hover:bg-green-700"
              : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {camOn ? "📹 Camera On" : "📷 Camera Off"}
        </button>

        {role === "faculty" && (
          <button
            onClick={facultyEndViva}
            className="px-6 py-2 bg-red-700 hover:bg-red-800 text-white rounded font-bold transition-all"
          >
            End Viva
          </button>
        )}
      </div>
    </div>
  </div>
);

};

export default VivaRoom;
