import { useEffect, useRef, useState, memo, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import onlineTestSocketService from "../../../services/onlineTestSocket.service";
import { completeTest } from "../../../api/onlineTestApi";
import { Toast } from "../../../components/Toast";

/* ===================== TYPES ===================== */

type StudentStream = {
  studentId: string;
  socketId: string; // Current socket ID for this student
  stream: MediaStream;
};

/* ===================== MEMOIZED STUDENT VIDEO COMPONENT ===================== */

const StudentVideoCard = memo(({
  studentStream,
  isMuted,
  onMute,
  onUnmute
}: {
  studentStream: StudentStream;
  isMuted: boolean;
  onMute: (studentId: string) => void;
  onUnmute: (studentId: string) => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamAssignedRef = useRef(false);

  // Assign stream only once when component mounts or stream changes
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement || !studentStream.stream) return;

    console.log("🎥 Assigning stream to video element for student:", studentStream.studentId);

    // Only assign if not already assigned or if stream changed
    if (videoElement.srcObject !== studentStream.stream) {
      videoElement.srcObject = studentStream.stream;
      streamAssignedRef.current = true;

      videoElement.play().catch(err => {
        console.log("⚠️ Video play failed:", err);
      });
    }

    // Cleanup function
    return () => {
      if (videoElement && streamAssignedRef.current) {
        // Don't remove srcObject on unmount to prevent flicker
        // videoElement.srcObject = null;
      }
    };
  }, [studentStream.stream, studentStream.studentId]);

  return (
    <div className="bg-white dark:bg-black border border-gray-300 dark:border-gray-700 rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={false}
        onLoadedMetadata={(e) => {
          console.log("🎥 Video metadata loaded for student:", studentStream.studentId);
          const video = e.target as HTMLVideoElement;
          console.log("🎥 Video dimensions:", video.videoWidth, "x", video.videoHeight);
        }}
        onError={(e) => {
          console.log("❌ Video error for student:", studentStream.studentId, e);
        }}
        onCanPlay={() => {
          console.log("✅ Video can play for student:", studentStream.studentId);
        }}
        className="w-full h-48 object-cover bg-gray-100 dark:bg-gray-800"
      />
      <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Student ID: {studentStream.studentId.slice(0, 8)}...
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-green-600 dark:text-green-400">Live</span>
          </div>
        </div>
        <div className="flex gap-2 mt-2">
          {isMuted ? (
            <button
              onClick={() => onUnmute(studentStream.studentId)}
              className="flex-1 px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors flex items-center justify-center gap-1"
              title="Unmute student"
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
              </svg>
              Unmute
            </button>
          ) : (
            <button
              onClick={() => onMute(studentStream.studentId)}
              className="flex-1 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors flex items-center justify-center gap-1"
              title="Mute student"
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
              </svg>
              Mute
            </button>
          )}
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison: only re-render if these specific props change
  return (
    prevProps.studentStream.studentId === nextProps.studentStream.studentId &&
    prevProps.studentStream.stream === nextProps.studentStream.stream &&
    prevProps.isMuted === nextProps.isMuted
  );
});

/* ===================== COMPONENT ===================== */

const LiveTest = () => {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const testName = location.state?.testName;

  console.log("🏫 LiveTest component mounted, testId:", testId, "testName:", testName);

  /* ===================== REFS ===================== */

  const peerConnectionsRef = useRef<Record<string, RTCPeerConnection>>({});
  const pendingIceCandidatesRef = useRef<Record<string, RTCIceCandidate[]>>({});
  const processingAnswersRef = useRef<Set<string>>(new Set());

  /* ===================== STATE ===================== */

  const [studentStreams, setStudentStreams] = useState<StudentStream[]>([]);
  const [loading, setLoading] = useState(false);
  const [showEndTestModal, setShowEndTestModal] = useState(false);
  const [connectedStudents, setConnectedStudents] = useState<string[]>([]);
  const [, setStudentSocketMap] = useState<Record<string, string>>({}); // studentId -> socketId mapping
  const [mutedStudents, setMutedStudents] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  /* ===================== MEMOIZED CALLBACKS ===================== */

  const handleMuteStudent = useCallback((studentId: string) => {
    onlineTestSocketService.muteStudentAudio({ testId: testId as string, studentId });
    setMutedStudents((prev) => new Set([...prev, studentId]));
    setToast({ message: `Student muted`, type: "info" });
  }, [testId]);

  const handleUnmuteStudent = useCallback((studentId: string) => {
    onlineTestSocketService.unmuteStudentAudio({ testId: testId as string, studentId });
    setMutedStudents((prev) => {
      const newSet = new Set(prev);
      newSet.delete(studentId);
      return newSet;
    });
    setToast({ message: `Student unmuted`, type: "info" });
  }, [testId]);

  /* ===================== STREAM DEBUGGING ===================== */

  // Reduced logging - only log when count changes
  const prevStreamCountRef = useRef(0);
  useEffect(() => {
    if (studentStreams.length !== prevStreamCountRef.current) {
      console.log("📊 Student streams count changed:", prevStreamCountRef.current, "→", studentStreams.length);
      prevStreamCountRef.current = studentStreams.length;
    }
  }, [studentStreams.length]);

  /* ===================== INIT ===================== */

  useEffect(() => {
    if (!testId) return;

    console.log("🏫 Faculty initializing for test:", testId);

    const initializeFaculty = () => {
      const socket = onlineTestSocketService.getSocket();
      if (!socket || !socket.connected) {
        console.log("⏳ Socket not ready yet, waiting...");
        setTimeout(initializeFaculty, 100);
        return;
      }

      console.log("✅ Faculty socket ready:", socket.id);

      // Test: Emit a test event to verify backend connection
      socket.emit("faculty-test", { testId, facultyId: socket.id });
      console.log("📤 Faculty test event sent");

      // Request current students in the test
      socket.emit("get-current-students", { testId });
      console.log("📤 Requested current students for test:", testId);

      // Also request again after a short delay to catch any students that might have connected
      setTimeout(() => {
        console.log("🔄 Requesting current students again (delayed check)");
        socket.emit("get-current-students", { testId });
      }, 2000);

      // Set up periodic check for students every 30 seconds
      const studentCheckInterval = setInterval(() => {
        console.log("🔄 Periodic student check");
        console.log("📊 Current peer connections:", Object.keys(peerConnectionsRef.current));
        console.log("📊 Current student streams:", studentStreams.map(s => s.studentId));
        socket.emit("get-current-students", { testId });
      }, 30000);

      // Store interval for cleanup
      (window as any).studentCheckInterval = studentCheckInterval;

      // Handle test response
      socket.on("faculty-test-response", ({ message, isRegistered }) => {
        console.log("✅ Faculty test response:", message, "Registered:", isRegistered);
      });

      // Handle current students response
      socket.on("current-students", ({ students }) => {
        console.log("📋 Current students in test:", students);
        setConnectedStudents(students);

        // For each connected student, try to establish WebRTC connection
        students.forEach((student: any) => {
          const studentId = typeof student === 'string' ? student : student.studentId;
          const socketId = typeof student === 'string' ? student : student.socketId;

          console.log("🔄 Attempting to reconnect to existing student:", studentId, "socket:", socketId);

          // Update socket mapping
          setStudentSocketMap(prev => ({
            ...prev,
            [studentId]: socketId
          }));

          // Always request student to be ready again after faculty refresh
          console.log("📤 Requesting student to reconnect:", studentId);
          socket.emit("request-student-ready", {
            studentId: studentId,
            testId: testId
          });
        });
      });

      // 🎓 Student ready
      socket.on("student-ready", async ({ studentId, socketId }) => {
        console.log("🎓 Student ready:", studentId, "with socket:", socketId);
        console.log("📊 Current peer connections:", Object.keys(peerConnectionsRef.current));
        console.log("📊 Queued ICE candidates:", Object.keys(pendingIceCandidatesRef.current));

        // Validate student ID
        if (!studentId || studentId === 'undefined') {
          console.log("❌ Invalid student ID received:", studentId);
          return;
        }

        // Update student socket mapping
        setStudentSocketMap(prev => ({
          ...prev,
          [studentId]: socketId
        }));

        // Always clean up existing connection first (for reconnection cases)
        const existingConnection = peerConnectionsRef.current[studentId];
        if (existingConnection) {
          console.log("🔄 Cleaning up existing connection for student:", studentId);
          existingConnection.close();
          delete peerConnectionsRef.current[studentId];

          // Remove old stream
          setStudentStreams(prev => prev.filter(s => s.studentId !== studentId));

          // Clear any pending ICE candidates
          delete pendingIceCandidatesRef.current[studentId];

          // Clear processing state
          processingAnswersRef.current.delete(studentId);
        }

        // Small delay to ensure cleanup is complete
        setTimeout(async () => {
          console.log("🔗 Creating new peer connection for student:", studentId);
          await createPeerConnection(studentId, socketId);

          // Sync mute state if student is muted
          if (mutedStudents.has(studentId)) {
            console.log("🔇 Syncing mute state for reconnected student:", studentId);
            onlineTestSocketService.muteStudentAudio({ testId: testId as string, studentId });
          }
        }, 100);
      });

      // 📩 Student answer
      socket.on("webrtc-answer", async ({ studentId, socketId, answer }) => {
        console.log("📥 Received answer from student:", studentId, "socket:", socketId);
        const pc = peerConnectionsRef.current[studentId];
        if (!pc) {
          console.log("❌ No peer connection for answer from:", studentId);
          return;
        }

        // Update socket mapping if provided
        if (socketId) {
          setStudentSocketMap(prev => ({
            ...prev,
            [studentId]: socketId
          }));
        }

        // Check if we're already processing an answer for this student
        if (processingAnswersRef.current.has(studentId)) {
          console.log("⚠️ Already processing answer for student:", studentId, "- ignoring duplicate");
          return;
        }

        // Check if remote description is already set
        if (pc.remoteDescription) {
          console.log("⚠️ Remote description already set for student:", studentId, "- ignoring duplicate answer");
          return;
        }

        // Mark as processing
        processingAnswersRef.current.add(studentId);

        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          console.log("✅ Remote description set for student:", studentId);

          // Check if we have any receivers after setting remote description
          const receivers = pc.getReceivers();
          console.log("📡 Total receivers after answer:", receivers.length);
          receivers.forEach((receiver, index) => {
            console.log(`📡 Receiver ${index}:`, receiver.track?.kind, receiver.track?.readyState);
          });

          // Process any pending ICE candidates for this student
          const pendingCandidates = pendingIceCandidatesRef.current[studentId] || [];
          console.log(`🔄 Processing ${pendingCandidates.length} pending ICE candidates for student:`, studentId);

          for (const candidate of pendingCandidates) {
            try {
              await pc.addIceCandidate(candidate);
              console.log("✅ Added pending ICE candidate for student:", studentId);
            } catch (err) {
              console.log("❌ Failed to add pending ICE candidate:", err);
            }
          }
          // Clear pending candidates
          delete pendingIceCandidatesRef.current[studentId];
          console.log("🧹 Cleared pending ICE candidates for student:", studentId);
        } catch (err) {
          console.log("❌ Failed to set remote description for student:", studentId, err);
        } finally {
          // Remove from processing set
          processingAnswersRef.current.delete(studentId);
        }
      });

      // ❄ ICE from student  
      socket.on("webrtc-ice-candidate", ({ candidate, studentId, testId: candidateTestId }) => {
        console.log("❄ Faculty received ICE candidate from student:", studentId);
        if (!candidate) {
          console.log("❌ Empty ICE candidate received");
          return;
        }

        // Verify this ICE candidate is for the current test
        if (candidateTestId !== testId) {
          console.log("❌ ICE candidate for different test:", candidateTestId, "expected:", testId);
          return;
        }

        const pc = peerConnectionsRef.current[studentId];
        if (!pc) {
          console.log("⏳ No peer connection yet for student:", studentId, "- queuing ICE candidate");
          // Queue ICE candidate even if peer connection doesn't exist yet
          if (!pendingIceCandidatesRef.current[studentId]) {
            pendingIceCandidatesRef.current[studentId] = [];
          }
          pendingIceCandidatesRef.current[studentId].push(new RTCIceCandidate(candidate));
          return;
        }

        const iceCandidate = new RTCIceCandidate(candidate);
        console.log("❄ Processing ICE candidate:", iceCandidate.candidate);

        // Check if remote description is set
        if (pc.remoteDescription) {
          // Remote description is set, add ICE candidate immediately
          pc.addIceCandidate(iceCandidate).then(() => {
            console.log("✅ ICE candidate added successfully for student:", studentId);
          }).catch(err => {
            console.log("❌ ICE candidate error for student", studentId, err);
          });
        } else {
          // Remote description not set yet, queue the ICE candidate
          console.log("⏳ Queuing ICE candidate for student:", studentId);
          if (!pendingIceCandidatesRef.current[studentId]) {
            pendingIceCandidatesRef.current[studentId] = [];
          }
          pendingIceCandidatesRef.current[studentId].push(iceCandidate);
        }
      });

      // ❌ Student left
      socket.on("student-left-test", ({ studentId }) => {
        console.log("❌ Student left test:", studentId);
        removeStudent(studentId);
      });

      // ❌ Student leaving (intentional departure)
      socket.on("student-leaving", ({ studentId }) => {
        console.log("👋 Student leaving test:", studentId);
        removeStudent(studentId);
      });
    };

    // 🔌 Connect socket & join test room
    onlineTestSocketService.connect();
    onlineTestSocketService.joinTestRoom(testId as string, "FACULTY");

    // Initialize faculty with proper socket timing
    initializeFaculty();

    return () => {
      cleanup();
    };
  }, [testId]);

  /* ===================== WEBRTC (NO FACULTY CAMERA) ===================== */

  const createPeerConnection = async (studentId: string, socketId: string) => {
    // Always allow recreation of peer connection for reconnection scenarios
    if (peerConnectionsRef.current[studentId]) {
      console.log("🔄 Peer connection already exists for:", studentId, "- will recreate");
      peerConnectionsRef.current[studentId].close();
      delete peerConnectionsRef.current[studentId];
    }

    console.log("🔗 Creating peer connection for student:", studentId, "socket:", socketId);
    const socket = onlineTestSocketService.getSocket();
    if (!socket) {
      console.log("❌ No socket available");
      return;
    }

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun3.l.google.com:19302" },
        { urls: "stun:stun4.l.google.com:19302" },
        { urls: "stun:stun.stunprotocol.org:3478" },
        { urls: "stun:stun.cloudflare.com:3478" },
        // Add more STUN servers for better connectivity
        { urls: "stun:openrelay.metered.ca:80" },
        { urls: "stun:stun.relay.metered.ca:80" }
      ],
      iceCandidatePoolSize: 10,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require'
    });

    peerConnectionsRef.current[studentId] = pc;
    console.log("✅ Peer connection created and stored for:", studentId);

    // Add transceivers to receive audio and video
    pc.addTransceiver('video', { direction: 'recvonly' });
    pc.addTransceiver('audio', { direction: 'recvonly' });
    console.log("✅ Added transceivers for audio and video reception");

    console.log("✅ Peer connection ready to receive tracks");

    // Monitor connection state
    pc.onconnectionstatechange = () => {
      console.log("🔗 Connection state changed for student:", studentId, "→", pc.connectionState);
    };

    pc.oniceconnectionstatechange = () => {
      console.log("❄ ICE connection state changed for student:", studentId, "→", pc.iceConnectionState);
    };

    pc.onicegatheringstatechange = () => {
      console.log("🧊 ICE gathering state changed for student:", studentId, "→", pc.iceGatheringState);
    };

    // Receive student stream
    pc.ontrack = (event) => {
      console.log("🎥 Received track from student:", studentId);
      console.log("🎥 Track details:", event.track.kind, event.track.readyState, event.track.enabled);

      if (event.streams.length === 0) {
        console.log("❌ No streams in track event");
        return;
      }

      const stream = event.streams[0];
      console.log("🎥 Stream details:", stream.id, "tracks:", stream.getTracks().length);

      // Use functional update to avoid stale closure issues
      setStudentStreams((prev) => {
        // Check if student already exists
        const existingIndex = prev.findIndex((s) => s.studentId === studentId);

        if (existingIndex !== -1) {
          // Check if it's actually a different stream
          if (prev[existingIndex].stream.id === stream.id) {
            console.log("🔄 Same stream, skipping update for student:", studentId);
            return prev; // Return same reference to prevent re-render
          }

          console.log("🔄 Updating stream for student:", studentId);
          const updated = [...prev];
          updated[existingIndex] = { studentId, socketId, stream };
          return updated;
        } else {
          console.log("✅ Adding new stream for student:", studentId);
          return [...prev, { studentId, socketId, stream }];
        }
      });
    };

    // ICE → student
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("❄ Faculty sending ICE candidate to student:", studentId);
        console.log("❄ ICE candidate details:", event.candidate.candidate);
        console.log("❄ ICE candidate type:", event.candidate.type);

        socket.emit("webrtc-ice-candidate", {
          targetSocketId: socketId, // Send to current socket ID
          studentId: studentId, // Include persistent student ID
          testId: testId,
          candidate: event.candidate,
        });
      } else {
        console.log("❄ Faculty ICE gathering complete for student:", studentId);
      }
    };

    // Offer with ICE restart and proper constraints
    const offer = await pc.createOffer({
      iceRestart: true,
      offerToReceiveAudio: true,
      offerToReceiveVideo: true
    });
    await pc.setLocalDescription(offer);

    console.log("📤 Sending offer to student:", studentId, "socket:", socketId);
    console.log("🧊 ICE gathering state after offer:", pc.iceGatheringState);
    console.log("🔍 Offer SDP type:", offer.type);
    console.log("🔍 Local description set:", pc.localDescription?.type);

    // Send offer to current socket ID
    socket.emit("webrtc-offer", {
      studentId,
      socketId: socketId,
      testId,
      offer
    });

    // Enhanced connection monitoring
    let connectionCheckCount = 0;
    const connectionMonitor = setInterval(() => {
      connectionCheckCount++;
      console.log(`⏰ Connection check ${connectionCheckCount} for student ${studentId}:`);
      console.log("🔗 Connection state:", pc.connectionState);
      console.log("❄ ICE connection state:", pc.iceConnectionState);
      console.log("🧊 ICE gathering state:", pc.iceGatheringState);
      console.log("📡 Receivers:", pc.getReceivers().length);
      console.log("📤 Senders:", pc.getSenders().length);

      const receivers = pc.getReceivers();
      receivers.forEach((receiver, index) => {
        if (receiver.track) {
          console.log(`📡 Receiver ${index}: ${receiver.track.kind} - ${receiver.track.readyState} - enabled: ${receiver.track.enabled}`);
        }
      });

      // Stop monitoring after 30 seconds or when connected
      if (connectionCheckCount >= 15 || pc.connectionState === 'connected') {
        clearInterval(connectionMonitor);
        if (pc.connectionState === 'connected') {
          console.log("✅ Connection established successfully for student:", studentId);
        } else {
          console.log("⚠️ Connection monitoring timeout for student:", studentId);
        }
      }
    }, 2000);

    // Force ICE candidate generation by waiting a bit
    setTimeout(() => {
      console.log("🧊 ICE gathering state after 1 second:", pc.iceGatheringState);
      console.log("🔍 Local description:", pc.localDescription?.type);
      console.log("🔍 Connection state:", pc.connectionState);
      console.log("🔍 ICE connection state:", pc.iceConnectionState);
    }, 1000);

    // Check connection status after 5 seconds
    setTimeout(() => {
      console.log("⏰ Connection status check for student:", studentId);
      console.log("� Coonnection state:", pc.connectionState);
      console.log("❄ ICE connection state:", pc.iceConnectionState);
      console.log("📡 Receivers:", pc.getReceivers().length);
      console.log("📤 Senders:", pc.getSenders().length);

      const receivers = pc.getReceivers();
      receivers.forEach((receiver, index) => {
        if (receiver.track) {
          console.log(`📡 Receiver ${index}: ${receiver.track.kind} - ${receiver.track.readyState}`);
        }
      });
    }, 5000);

    // Process any ICE candidates that arrived before peer connection was created
    const pendingCandidates = pendingIceCandidatesRef.current[studentId] || [];
    if (pendingCandidates.length > 0) {
      console.log(`🔄 Processing ${pendingCandidates.length} queued ICE candidates for student:`, studentId);
      // Note: These will be processed after the answer is received and remote description is set
    }
  };

  const handleEndTest = async () => {
    try {
      setLoading(true);

      const res = await completeTest(testId as string);
      if (!res.success) {
        alert(res.error || "Failed to complete test");
        return;
      }

      setToast({ message: res.message as string, type: "success" });
      cleanup();

      setTimeout(() => {
        navigate("/dashboard/test-management");
      }, 100);
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  /* ===================== CLEANUP ===================== */

  const removeStudent = (studentId: string) => {
    peerConnectionsRef.current[studentId]?.close();
    delete peerConnectionsRef.current[studentId];

    // Clear pending ICE candidates
    delete pendingIceCandidatesRef.current[studentId];

    // Clear processing state
    processingAnswersRef.current.delete(studentId);

    setStudentStreams((prev) =>
      prev.filter((s) => s.studentId !== studentId)
    );
  };

  const cleanup = () => {
    // Clear periodic student check
    if ((window as any).studentCheckInterval) {
      clearInterval((window as any).studentCheckInterval);
      delete (window as any).studentCheckInterval;
    }

    onlineTestSocketService.leaveTestRoom(testId as string);

    Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
    peerConnectionsRef.current = {};

    // Clear all pending ICE candidates
    pendingIceCandidatesRef.current = {};

    // Clear all processing states
    processingAnswersRef.current.clear();

    setStudentStreams([]);
    setStudentSocketMap({});
  };

  /* ===================== UI ===================== */

  return (
    <>
      {/* END TEST MODAL */}
      {showEndTestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 p-6 rounded-xl w-full max-w-md shadow-2xl">
            <h3 className="text-xl text-gray-900 dark:text-white mb-4">
              End Live Test?
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to end this live test? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowEndTestModal(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg transition-colors"
              >
                Cancel
              </button>

              <button
                onClick={handleEndTest}
                disabled={loading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 !text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? "Ending..." : "End Test"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6 max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="flex justify-between mb-6">
          <div>
            <h2 className="text-3xl text-gray-900 dark:text-white font-bold">
              {testName}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Test ID: {testId}
            </p>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Connected Students: {connectedStudents.length} |
              Active Streams: {studentStreams.length}
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowEndTestModal(true)}
              className="bg-red-600 hover:bg-red-700 !text-white px-5 py-2 rounded-xl transition-colors flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
                />
              </svg>
              End Test
            </button>
          </div>
        </div>

        {/* STUDENTS CAMERA GRID */}
        <div className="bg-gray-50 dark:bg-black/30 border border-gray-300 dark:border-gray-700 rounded-2xl p-6">
          <h3 className="text-xl text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <svg
              className="w-6 h-6"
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
            Students Live Cameras ({studentStreams.length})
          </h3>

          {studentStreams.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                No students connected yet
              </p>
              <p className="text-gray-500 dark:text-gray-500 text-sm mt-2">
                Students will appear here when they join the test
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {studentStreams.map((studentStream) => (
                <StudentVideoCard
                  key={studentStream.studentId}
                  studentStream={studentStream}
                  isMuted={mutedStudents.has(studentStream.studentId)}
                  onMute={handleMuteStudent}
                  onUnmute={handleUnmuteStudent}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};

export default LiveTest;