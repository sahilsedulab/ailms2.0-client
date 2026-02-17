import React, { useEffect, useRef, useState } from 'react';
import { getQuestionsByTestId, saveStudentAnswers, markTestAttemptAsViolated } from '../../../api/onlineTestApi';
import { useParams } from 'react-router-dom';
import onlineTestSocketService from '../../../services/onlineTestSocket.service';
import { useNavigate } from 'react-router-dom';

/* ===================== TYPES ===================== */

interface QuestionOption {
  id: number;
  label: string;
}

interface TestQuestion {
  id: string;
  question: string;
  type: 'MCQ' | 'TEXT' | 'CHECKBOX';
  marks: number;
  options?: QuestionOption[];
}

/* ===================== COMPONENT ===================== */

const StudentTestLive: React.FC = () => {
  const navigate = useNavigate();
  const { testId, testname } = useParams();

  /* ---------- QUESTION STATE ---------- */
  const [loading, setLoading] = useState(false);
  const [showSubmitTestModal, setShowSubmitTestModal] = useState(false);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);

  /* ---------- FULLSCREEN & TAB SWITCH DETECTION ---------- */
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [isInFullscreen, setIsInFullscreen] = useState(false);
  const isTestSubmitted = useRef(false);

  /* ---------- VIDEO / WEBRTC ---------- */
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const hasNotifiedFaculty = useRef<boolean>(false);
  const studentId = useRef<string>(''); // Persistent student ID
  const isMutedRef = useRef<boolean>(false); // Track mute state across reconnections
  const isInitialFullscreen = useRef<boolean>(true); // Track initial fullscreen to prevent warning

  /* ===================== FULLSCREEN MANAGEMENT ===================== */

  const enterFullscreen = async () => {
    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if ((elem as any).webkitRequestFullscreen) {
        await (elem as any).webkitRequestFullscreen();
      } else if ((elem as any).msRequestFullscreen) {
        await (elem as any).msRequestFullscreen();
      }
      console.log("✅ Entered fullscreen mode");
      setIsInFullscreen(true);

      // Set flag after entering fullscreen to prevent immediate warning
      setTimeout(() => {
        isInitialFullscreen.current = false;
      }, 1000);
    } catch (err) {
      console.error("❌ Failed to enter fullscreen:", err);
      setWarningMessage("Please allow fullscreen mode to continue the test");
      setShowWarning(true);
      setIsInFullscreen(false);
    }
  };

  const exitFullscreen = async () => {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        await (document as any).webkitExitFullscreen();
      } else if ((document as any).msExitFullscreen) {
        await (document as any).msExitFullscreen();
      }
    } catch (err) {
      console.error("❌ Failed to exit fullscreen:", err);
    }
  };

  const isFullscreen = () => {
    return !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).msFullscreenElement
    );
  };

  /* ===================== TAB SWITCH DETECTION ===================== */

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !isTestSubmitted.current) {
        setTabSwitchCount(prev => {
          const newCount = prev + 1;
          setWarningMessage(`⚠️ Warning: Tab switching detected! (${newCount} time${newCount > 1 ? 's' : ''})`);
          setShowWarning(true);

          // Auto-hide warning after 3 seconds
          setTimeout(() => setShowWarning(false), 3000);

          return newCount;
        });
        console.log("⚠️ Student switched tab or minimized window");
      }
    };

    const handleFullscreenChange = () => {
      const fullscreenStatus = isFullscreen();
      setIsInFullscreen(fullscreenStatus);

      // Don't show warning during initial fullscreen entry
      if (!fullscreenStatus && !isTestSubmitted.current && !isInitialFullscreen.current) {
        console.log("⚠️ Student exited fullscreen, forcing back...");
        setWarningMessage("⚠️ You cannot exit fullscreen mode during the test!");
        setShowWarning(true);

        // Immediately force back to fullscreen
        setTimeout(() => {
          enterFullscreen();
        }, 100);

        // Hide warning after 3 seconds
        setTimeout(() => setShowWarning(false), 3000);
      }
    };

    // Prevent right-click// Prevent right-click
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // Prevent common keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent ESC key completely - this prevents fullscreen exit
      if (e.key === 'Escape' && !isTestSubmitted.current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setWarningMessage("⚠️ ESC key is disabled during the test!");
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 2000);

        // Force back to fullscreen if somehow exited
        if (!isFullscreen()) {
          enterFullscreen();
        }
        return false;
      }

      // Prevent F5 (reload)
      if (e.key === 'F5' && !isTestSubmitted.current) {
        e.preventDefault();
        setWarningMessage("⚠️ Page reload is not allowed during the test!");
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 3000);
        return false;
      }

      // Prevent Ctrl+R and Ctrl+Shift+R (reload)
      if (e.ctrlKey && e.key === 'r' && !isTestSubmitted.current) {
        e.preventDefault();
        setWarningMessage("⚠️ Page reload is not allowed during the test!");
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 3000);
        return false;
      }

      // Prevent F11 (fullscreen toggle)
      if (e.key === 'F11') {
        e.preventDefault();
      }

      // Prevent Ctrl+W, Ctrl+T, Alt+Tab, etc.
      if (
        (e.ctrlKey && (e.key === 'w' || e.key === 't' || e.key === 'n')) ||
        (e.altKey && e.key === 'Tab')
      ) {
        e.preventDefault();
        setWarningMessage("⚠️ Keyboard shortcuts are disabled during the test!");
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 2000);
      }
    };

    // Add keydown listener with capture phase to catch ESC before browser
    document.addEventListener('keydown', handleKeyDown, true);

    // Add additional ESC key blocker at window level (highest priority)
    const blockEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isTestSubmitted.current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }
    };
    window.addEventListener('keydown', blockEscKey, true);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keydown', blockEscKey, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('msfullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  /* ===================== TAB SWITCH VIOLATION HANDLER ===================== */

  useEffect(() => {
    const handleViolation = async () => {
      if (tabSwitchCount > 3 && !isTestSubmitted.current && testId) {
        console.log("🚨 Tab switch limit exceeded, marking test as violated");

        // Mark test as submitted to prevent further actions
        isTestSubmitted.current = true;

        // Show violation message
        setWarningMessage("⚠️ Test terminated due to excessive tab switching!");
        setShowWarning(true);

        try {
          // Call API to mark test as violated
          const response = await markTestAttemptAsViolated(testId);

          if (response.success) {
            console.log("✅ Test marked as violated successfully");

            // Cleanup resources
            cleanupStudent();

            // Exit fullscreen
            await exitFullscreen();

            // Redirect after 2 seconds
            setTimeout(() => {
              navigate('/dashboard/schedule');
            }, 2000);
          } else {
            console.error("❌ Failed to mark test as violated:", response.error);
            alert(response.error || "Failed to process violation");
          }
        } catch (error) {
          console.error("❌ Error marking test as violated:", error);
          alert("An error occurred while processing the violation");
        }
      }
    };

    handleViolation();
  }, [tabSwitchCount, testId, navigate]);
  /* ===================== QUESTIONS DETECTION ===================== */

  const isAnswered = (questionId: string) => {
    const ans = answers[questionId];
    if (ans === undefined || ans === null) return false;

    // TEXT ke liye empty string bhi invalid
    if (typeof ans === 'string' && ans.trim() === '') return false;

    return true;
  };


  /* ===================== FETCH QUESTIONS ===================== */

  const fetchQuestions = async () => {
    if (!testId) return;

    setLoading(true);
    const response = await getQuestionsByTestId(testId);

    if (!response.success) {
      alert(response.error || 'Failed to load questions');
      setLoading(false);
      return;
    }

    setQuestions(response.data || []);
    setLoading(false);
  };

  /* ===================== STUDENT CAMERA ===================== */

  const startStudentMedia = async (): Promise<boolean> => {
    try {
      console.log("🎥 Requesting camera and microphone access...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      localStreamRef.current = stream;
      console.log("✅ Camera and microphone access granted");

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        console.log("✅ Video element connected to stream");
      }

      setMediaReady(true);
      return true;
    } catch (err) {
      console.error("❌ Camera/Mic permission denied:", err);
      alert('Camera and Microphone access is mandatory to take this test. Please allow access and refresh the page.');

      // Redirect back to dashboard after 2 seconds
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

      setMediaReady(false);
      return false;
    }
  };

  /* ===================== WEBRTC ANSWER ===================== */

  const createAnswer = async (offer: RTCSessionDescriptionInit) => {
    console.log("📥 Received offer from faculty, creating answer");

    // Allow recreation of peer connection for reconnection scenarios
    if (peerConnectionRef.current) {
      console.log("🔄 Peer connection already exists, closing for reconnection");
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    const socket = onlineTestSocketService.getSocket();
    if (!socket || !localStreamRef.current) {
      console.log("❌ No socket or local stream available");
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
    peerConnectionRef.current = pc;
    console.log("✅ Peer connection created on student side");

    // Add tracks directly instead of using transceivers
    if (!localStreamRef.current || localStreamRef.current.getTracks().length === 0) {
      console.log("❌ No local stream or tracks available for peer connection");
      return;
    }

    localStreamRef.current.getTracks().forEach((track, index) => {
      if (track.readyState === 'live' && track.enabled) {
        // Don't add audio tracks if student is muted
        if (track.kind === 'audio' && isMutedRef.current) {
          console.log(`⏭️ Skipping audio track (student is muted)`);
          return;
        }
        const sender = pc.addTrack(track, localStreamRef.current!);
        console.log(`✅ Added track ${index} to peer connection:`, track.kind, track.readyState, track.enabled, "Sender:", sender);
      } else {
        console.log(`⚠️ Skipping inactive track ${index}:`, track.kind, track.readyState, track.enabled);
      }
    });

    const addedSenders = pc.getSenders();
    console.log("✅ Total senders added to peer connection:", addedSenders.length);
    addedSenders.forEach((sender, index) => {
      if (sender.track) {
        console.log(`📤 Sender ${index}:`, sender.track.kind, sender.track.readyState, sender.track.enabled);
      }
    });

    // Verify tracks are active
    const videoTracks = localStreamRef.current.getVideoTracks();
    const audioTracks = localStreamRef.current.getAudioTracks();
    console.log("📹 Video tracks:", videoTracks.length, videoTracks.map(t => ({ enabled: t.enabled, readyState: t.readyState })));
    console.log("🎤 Audio tracks:", audioTracks.length, audioTracks.map(t => ({ enabled: t.enabled, readyState: t.readyState })));

    // Monitor connection state
    pc.onconnectionstatechange = () => {
      console.log("🔗 Student connection state changed:", pc.connectionState);

      // When connection is established, restore mute state if needed
      if (pc.connectionState === 'connected' && isMutedRef.current) {
        console.log("🔇 Restoring mute state after reconnection");
        const senders = pc.getSenders();
        senders.forEach(sender => {
          if (sender.track && sender.track.kind === 'audio') {
            console.log("🔇 Removing audio sender to maintain mute state");
            pc.removeTrack(sender);
          }
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("❄ Student ICE connection state changed:", pc.iceConnectionState);

      // When ICE connection is established, restore mute state if needed
      if ((pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') && isMutedRef.current) {
        console.log("🔇 Restoring mute state after ICE reconnection");
        const senders = pc.getSenders();
        senders.forEach(sender => {
          if (sender.track && sender.track.kind === 'audio') {
            console.log("🔇 Removing audio sender to maintain mute state");
            pc.removeTrack(sender);
          }
        });
      }
    };

    pc.onicegatheringstatechange = () => {
      console.log("🧊 Student ICE gathering state changed:", pc.iceGatheringState);
      if (pc.iceGatheringState === 'complete') {
        console.log("✅ Student ICE gathering completed");
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("❄ Student sending ICE candidate to faculty");
        console.log("❄ ICE candidate details:", event.candidate.candidate);
        console.log("❄ ICE candidate type:", event.candidate.type);
        // Send ICE candidate with persistent student ID
        socket.emit("webrtc-ice-candidate", {
          targetSocketId: "FACULTY", // Backend will route to faculty
          studentId: studentId.current, // Use persistent student ID
          testId: testId,
          candidate: event.candidate,
        });
      } else {
        console.log("❄ Student ICE gathering complete - null candidate received");
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    console.log("✅ Remote description set from offer");

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    console.log("📤 Sending answer to faculty, socket ID:", socket.id);
    console.log("🧊 ICE gathering state after answer:", pc.iceGatheringState);
    console.log("🔍 Answer SDP type:", answer.type);
    console.log("🔍 Local description:", pc.localDescription?.type);
    console.log("🔍 Remote description:", pc.remoteDescription?.type);

    // Enhanced connection monitoring for student side
    let connectionCheckCount = 0;
    const connectionMonitor = setInterval(() => {
      connectionCheckCount++;
      console.log(`⏰ Student connection check ${connectionCheckCount}:`);
      console.log("🔗 Connection state:", pc.connectionState);
      console.log("❄ ICE connection state:", pc.iceConnectionState);
      console.log("🧊 ICE gathering state:", pc.iceGatheringState);
      console.log("📤 Senders:", pc.getSenders().length);

      const senders = pc.getSenders();
      senders.forEach((sender, index) => {
        if (sender.track) {
          console.log(`📤 Sender ${index}: ${sender.track.kind} - ${sender.track.readyState} - enabled: ${sender.track.enabled}`);
        }
      });

      // Stop monitoring after 30 seconds or when connected
      if (connectionCheckCount >= 15 || pc.connectionState === 'connected') {
        clearInterval(connectionMonitor);
        if (pc.connectionState === 'connected') {
          console.log("✅ Student connection established successfully");
        } else {
          console.log("⚠️ Student connection monitoring timeout");
        }
      }
    }, 2000);

    socket.emit("webrtc-answer", {
      studentId: studentId.current, // Use persistent student ID
      socketId: socket.id, // Include current socket ID for routing
      testId: testId,
      answer
    });
  };

  /* ===================== PAGE UNLOAD HANDLING ===================== */

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isTestSubmitted.current) {
        // Notify faculty that student is leaving
        const socket = onlineTestSocketService.getSocket();
        if (socket && studentId.current) {
          socket.emit("student-leaving", {
            studentId: studentId.current,
            testId: testId
          });
        }

        // Show warning to user - prevents reload, close, navigation
        event.preventDefault();
        event.returnValue = '⚠️ WARNING: Reloading or leaving this page during the test is not allowed! Your test progress may be lost and this action will be reported.';
        return event.returnValue;
      }
    };

    const handleUnload = () => {
      if (!isTestSubmitted.current) {
        // Final cleanup notification
        const socket = onlineTestSocketService.getSocket();
        if (socket && studentId.current) {
          socket.emit("student-leaving", {
            studentId: studentId.current,
            testId: testId
          });
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('unload', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('unload', handleUnload);
    };
  }, [testId]);

  useEffect(() => {
    if (!testId) return;

    const initializeTest = async () => {
      // Generate or retrieve persistent student ID
      const storedStudentId = sessionStorage.getItem(`student_${testId}`);
      if (storedStudentId) {
        studentId.current = storedStudentId;
        console.log("🔄 Using existing student ID:", studentId.current);
      } else {
        // Generate a unique student ID that persists across refreshes
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        const userId = userData.id || userData._id;
        if (userId) {
          studentId.current = `student_${userId}_${testId}`;
        } else {
          // Fallback to a generated ID
          studentId.current = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        sessionStorage.setItem(`student_${testId}`, studentId.current);
        console.log("🆕 Generated new student ID:", studentId.current);
      }

      // Enter fullscreen mode immediately
      await enterFullscreen();

      // 1. Fetch questions
      await fetchQuestions();

      // 2. Connect socket & join test room
      onlineTestSocketService.connect();
      onlineTestSocketService.joinTestRoom(testId as string, "STUDENT");

      // 3. Start student camera and wait for it to be ready
      const mediaStarted = await startStudentMedia();

      // If camera/mic access denied, stop initialization
      if (!mediaStarted) {
        console.log("❌ Cannot proceed without camera/mic access");
        return;
      }

      const socket = onlineTestSocketService.getSocket();
      if (!socket) {
        console.log("❌ No socket available after connection");
        return;
      }

      // 4. Setup socket listeners
      // Receive offer from faculty
      socket.on('webrtc-offer', async ({ offer, studentId: targetStudentId }) => {
        console.log("📥 Received WebRTC offer from faculty for student:", targetStudentId);
        // Only process offer if it's meant for this student
        if (targetStudentId === studentId.current) {
          console.log("✅ Offer is for this student, processing...");
          await createAnswer(offer);
        } else {
          console.log("⚠️ Offer is for different student, ignoring");
        }
      });

      // Receive ICE from faculty
      socket.on('webrtc-ice-candidate', async ({ candidate, studentId: targetStudentId }) => {
        console.log("❄ Student received ICE candidate from faculty for student:", targetStudentId);
        // Only process ICE candidate if it's meant for this student
        if (targetStudentId === studentId.current && peerConnectionRef.current && candidate) {
          try {
            // Check if remote description is set before adding ICE candidate
            if (peerConnectionRef.current.remoteDescription) {
              await peerConnectionRef.current.addIceCandidate(
                new RTCIceCandidate(candidate)
              );
              console.log("✅ Student added ICE candidate from faculty");
            } else {
              console.log("⏳ Remote description not set yet, skipping ICE candidate");
            }
          } catch (err) {
            console.log("❌ Student failed to add ICE candidate:", err);
          }
        } else {
          console.log("❌ ICE candidate not for this student or no peer connection");
        }
      });

      // 5. Notify faculty that student is ready (after camera is initialized)
      const notifyFaculty = () => {
        if (!hasNotifiedFaculty.current && socket.connected) {
          console.log("🎓 Student notifying faculty of readiness, student ID:", studentId.current, "socket ID:", socket.id);
          console.log("🔍 Socket details:", { id: socket.id, connected: socket.connected });
          // Send persistent studentId along with socket.id
          socket.emit("student-ready", {
            studentId: studentId.current,
            socketId: socket.id,
            testId
          });
          hasNotifiedFaculty.current = true;
        } else if (hasNotifiedFaculty.current) {
          console.log("⚠️ Already notified faculty, skipping duplicate notification");
        } else {
          console.log("⚠️ Socket not connected, cannot notify faculty");
        }
      };

      // Notify immediately if connected, or wait for connection
      if (socket.connected) {
        notifyFaculty();
      } else {
        socket.once('connect', notifyFaculty);
      }

      // Handle faculty requesting student to be ready again (faculty refresh case)
      socket.on('request-student-ready', ({ studentId: requestedStudentId, testId: requestedTestId }) => {
        console.log("📥 Faculty requesting student ready:", requestedStudentId, "for test:", requestedTestId);

        // Check if this request is for this student and test
        if (requestedStudentId === studentId.current && requestedTestId === testId) {
          console.log("✅ Request is for this student, preparing for reconnection");

          // Close existing peer connection if it exists
          if (peerConnectionRef.current) {
            console.log("🔄 Closing existing peer connection for reconnection");
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
          }

          // Verify local stream is still active
          if (localStreamRef.current) {
            const videoTracks = localStreamRef.current.getVideoTracks();
            const audioTracks = localStreamRef.current.getAudioTracks();
            console.log("🔍 Checking local stream before reconnection:");
            console.log("📹 Video tracks:", videoTracks.length, videoTracks.map(t => ({ enabled: t.enabled, readyState: t.readyState })));
            console.log("🎤 Audio tracks:", audioTracks.length, audioTracks.map(t => ({ enabled: t.enabled, readyState: t.readyState })));

            // Check if any tracks are ended and restart camera if needed
            const hasActiveVideo = videoTracks.some(t => t.readyState === 'live' && t.enabled);
            const hasActiveAudio = audioTracks.some(t => t.readyState === 'live' && t.enabled);

            if (!hasActiveVideo || !hasActiveAudio) {
              console.log("⚠️ Some tracks are not active, restarting camera...");
              startStudentMedia().then(() => {
                console.log("✅ Camera restarted, proceeding with reconnection");
                proceedWithReconnection();
              });
              return;
            }
          } else {
            console.log("❌ No local stream found, restarting camera...");
            startStudentMedia().then(() => {
              console.log("✅ Camera started, proceeding with reconnection");
              proceedWithReconnection();
            });
            return;
          }

          // If stream is good, proceed with reconnection
          proceedWithReconnection();

          function proceedWithReconnection() {
            // Reset notification flag to allow re-notification
            hasNotifiedFaculty.current = false;

            // Small delay to ensure cleanup, then re-notify faculty
            setTimeout(() => {
              console.log("📤 Re-notifying faculty that student is ready");
              if (socket) {
                socket.emit("student-ready", {
                  studentId: studentId.current,
                  socketId: socket.id,
                  testId
                });
                hasNotifiedFaculty.current = true;
              }
            }, 200);
          }
        } else {
          console.log("⚠️ Request not for this student, ignoring");
        }
      });

      // Handle faculty muting student audio
      socket.on('mute-audio', ({ studentId: targetStudentId }) => {
        console.log("🔇 Faculty muted student audio:", targetStudentId);
        if (targetStudentId === studentId.current && peerConnectionRef.current && localStreamRef.current) {
          // Set persistent mute state
          isMutedRef.current = true;

          // Remove audio tracks from peer connection
          const audioTracks = localStreamRef.current.getAudioTracks();
          const senders = peerConnectionRef.current.getSenders();

          senders.forEach(sender => {
            if (sender.track && sender.track.kind === 'audio') {
              console.log("🔇 Removing audio sender from peer connection");
              peerConnectionRef.current?.removeTrack(sender);
            }
          });

          // Also disable the tracks locally
          audioTracks.forEach(track => {
            track.enabled = false;
          });
          console.log("✅ Student audio muted - removed from WebRTC, mute state persisted");
        }
      });

      // Handle faculty unmuting student audio
      socket.on('unmute-audio', ({ studentId: targetStudentId }) => {
        console.log("🔊 Faculty unmuted student audio:", targetStudentId);
        if (targetStudentId === studentId.current && peerConnectionRef.current && localStreamRef.current) {
          // Clear persistent mute state
          isMutedRef.current = false;

          const audioTracks = localStreamRef.current.getAudioTracks();

          // Re-add audio tracks to peer connection
          audioTracks.forEach(track => {
            if (track.readyState === 'live') {
              console.log("🔊 Adding audio track back to peer connection");
              peerConnectionRef.current?.addTrack(track, localStreamRef.current!);
            }
          });

          // Enable the tracks
          audioTracks.forEach(track => {
            track.enabled = true;
          });
          console.log("✅ Student audio unmuted - added back to WebRTC, mute state cleared");
        }
      });

      socket.on('disconnect', () => {
        console.log("🔴 Student socket disconnected");
        hasNotifiedFaculty.current = false;
      });

      // Handle reconnection
      socket.on('connect', () => {
        console.log("🔄 Student socket reconnected:", socket.id, "for student:", studentId.current);
        // Reset notification flag on reconnection
        hasNotifiedFaculty.current = false;
        // Rejoin room and notify faculty
        onlineTestSocketService.joinTestRoom(testId as string, "STUDENT");
        notifyFaculty();
      });
    };

    initializeTest();

    return () => {
      cleanupStudent();
    };
  }, [testId]);

  /* ===================== CLEANUP ===================== */

  const cleanupStudent = () => {
    console.log("🧹 Cleaning up student resources");

    // Notify faculty that student is leaving
    const socket = onlineTestSocketService.getSocket();
    if (socket && studentId.current) {
      console.log("📤 Notifying faculty that student is leaving:", studentId.current);
      socket.emit("student-leaving", {
        studentId: studentId.current,
        testId: testId
      });
    }

    // Reset the notification flag so student can reconnect
    hasNotifiedFaculty.current = false;

    onlineTestSocketService.leaveTestRoom(testId as string);

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
      console.log("✅ Peer connection closed");
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        track.stop();
        console.log("🛑 Stopped track:", track.kind);
      });
      localStreamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    // Clear the persistent student ID from session storage only on intentional cleanup
    if (isTestSubmitted.current) {
      sessionStorage.removeItem(`student_${testId}`);
      console.log("🧹 Cleared persistent student ID from session storage");
    }
  };

  /* ===================== QUESTION LOGIC ===================== */

  const currentQuestion = questions[currentIndex];

  const handleAnswerChange = (value: string | number) => {
    if (!currentQuestion) return;

    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleSaveTest = async () => {
    setSaving(true);
    try {
      if (!testId) {
        alert('Invalid test');
        return;
      }

      const formattedAnswers = Object.entries(answers).map(
        ([questionId, answer]) => ({
          questionId,
          answer,
        })
      );

      const payload = {
        testId,
        answers: formattedAnswers,
      };

      const response = await saveStudentAnswers(payload);

      if (!response.success) {
        throw new Error(response.error || 'Failed to save answers');
      }

      // Mark test as submitted to allow fullscreen exit
      isTestSubmitted.current = true;

      cleanupStudent();

      // Exit fullscreen after submission
      await exitFullscreen();

      setTimeout(() => {
        navigate('/dashboard');
      }, 800);
    } catch (error) {
      console.error('Save test error:', error);
      alert(
        error instanceof Error
          ? error.message
          : 'Failed to submit test'
      );
    } finally {
      setSaving(false);
    }
  };

  /* ===================== UI ===================== */

  return (
    <>
      {/* ===================== FULLSCREEN REQUIRED MODAL ===================== */}
      {!isInFullscreen && mediaReady && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm">
          <div className="bg-gray-900 border border-red-500 rounded-2xl w-full max-w-md p-8 shadow-2xl">
            <div className="text-center">
              <div className="mb-6">
                <svg className="w-20 h-20 mx-auto text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>

              <h2 className="text-2xl font-bold text-red-400 mb-4">
                Fullscreen Mode Required
              </h2>

              <p className="text-gray-300 mb-6">
                You cannot take the test without fullscreen mode. Please click the button below to enter fullscreen and continue.
              </p>

              <button
                onClick={enterFullscreen}
                className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold text-lg transition-colors"
              >
                Enter Fullscreen Mode
              </button>

              <p className="text-red-400 text-sm mt-4">
                ⚠️ This is mandatory for test proctoring
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================== CAMERA/MIC PERMISSION SCREEN ===================== */}
      {!mediaReady && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900">
          <div className="text-center p-8">
            <div className="mb-6">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-500 mx-auto"></div>
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">
              Camera and Microphone Required
            </h2>
            <p className="text-gray-400 mb-2">
              Please allow access to your camera and microphone to start the test.
            </p>
            <p className="text-red-400 text-sm">
              ⚠️ This is mandatory for test proctoring
            </p>
          </div>
        </div>
      )}

      {/* ===================== WARNING MODAL ===================== */}
      {showWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-red-500 rounded-2xl w-full max-w-md p-6 shadow-xl animate-bounce-in">
            <h3 className="text-xl font-semibold text-red-400 mb-3">
              ⚠️ Warning
            </h3>

            <p className="text-white text-center mb-6 font-semibold">
              {warningMessage}
            </p>

            <div className="flex justify-center">
              <button
                onClick={() => setShowWarning(false)}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB SWITCH COUNTER ===================== */}
      {tabSwitchCount > 0 && (
        <div className="fixed top-20 right-4 z-40">
          <div className="bg-yellow-600 text-white px-4 py-2 rounded-lg shadow-lg">
            <p className="text-sm font-semibold">Tab Switches: {tabSwitchCount}</p>
          </div>
        </div>
      )}

      {/* ===================== SAVE TEST MODAL ===================== */}
      {showSubmitTestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 shadow-xl animate-bounce-in">

            <h3 className="text-xl font-semibold text-white mb-3">
              Submit Test
            </h3>

            <p className="text-gray-400 mb-4">
              Are you sure you want to submit your test?
            </p>

            <p className="text-red-400 text-sm mb-6">
              ⚠️ Once submitted, you cannot change your answers.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowSubmitTestModal(false)}
                disabled={saving}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={async () => {
                  setShowSubmitTestModal(false);
                  await handleSaveTest();
                }}
                disabled={saving}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                {saving ? 'Submitting...' : 'Yes, Submit Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== Main UI ===================== */}
      <div className="h-screen flex text-gray-900 dark:text-white bg-transparent">
        {/* LEFT: QUESTIONS */}
        <div className="flex-1 p-6 overflow-y-auto glass-effect rounded-2xl border border-white/10">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500"></div>
            </div>
          ) : !currentQuestion ? (
            <p className="text-gray-400">No questions found</p>
          ) : (
            <>
              <h2 className="text-2xl font-bold mb-2">{testname}</h2>
              <h3 className="text-sm mb-4">
                Question {currentIndex + 1} / {questions.length}
              </h3>

              <p className="text-gray-700 dark:text-gray-300 mb-6">
                {currentQuestion.question}
              </p>

              {/* TEXT */}
              {currentQuestion.type === 'TEXT' && (
                <textarea
                  value={answers[currentQuestion.id] || ''}
                  onChange={e => handleAnswerChange(e.target.value)}
                  className="w-full h-32 p-4 bg-gray-800 border border-gray-700 rounded-xl focus:outline-none focus:border-purple-500"
                  placeholder="Write your answer here..."
                />
              )}

              {/* MCQ */}
              {currentQuestion.type === 'MCQ' && (
                <div className="space-y-3">
                  {currentQuestion.options?.map(option => (
                    <label
                      key={option.id}
                      className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer
                      ${answers[currentQuestion.id] === option.id
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-800 hover:border-purple-400'
                        }`}
                    >
                      <input
                        type="radio"
                        name={currentQuestion.id}
                        checked={answers[currentQuestion.id] === option.id}
                        onChange={() => handleAnswerChange(option.id)}
                        className="accent-purple-500"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* ACTION */}
              <div className="flex justify-end mt-6">
                {currentIndex < questions.length - 1 ? (
                  <button
                    onClick={handleNext}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={() => setShowSubmitTestModal(true)}
                    disabled={saving}
                    className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
                  >
                    {saving ? 'Saving...' : 'Save Test'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* RIGHT: VIDEO */}
        <div className="w-80 border-l border-gray-800 p-4">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold">Live Camera</h3>
          </div>
          <div className="aspect-video bg-black rounded-xl overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Camera must remain ON during the test
          </p>
          {/* ===================== QUESTION INDEX ===================== */}
          <div className="flex justify-between items-center mt-6">
            <h3 className="text-lg font-semibold">Questions Numbers</h3>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {questions.map((q, index) => {
              const answered = isAnswered(q.id);
              const isActive = index === currentIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(index)}
                  className={`
          w-9 h-9 rounded-lg text-sm font-semibold
          flex items-center justify-center
          border transition-all
          ${isActive
                      ? 'border-yellow-400 bg-yellow-400/20 text-yellow-300'
                      : answered
                        ? 'border-green-500 bg-green-500/20 text-green-400'
                        : 'border-red-500 bg-red-500/20 text-red-400'
                    }
          hover:scale-105
        `}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

export default StudentTestLive;
