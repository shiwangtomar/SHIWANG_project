import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Copy,
  Hand,
  Link2,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Plus,
  Send,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import {
  createMeetRoom,
  endMeetRoom,
  fetchMeetRooms,
  fetchMeetRoomState,
  heartbeatMeetRoom,
  leaveMeetRoom,
  sendMeetRoomMessage,
  sendMeetSignal,
  type MeetRoomSummary,
} from '../../lib/api.ts';
import type {
  MeetMessage,
  MeetParticipant,
  StudentProfile,
} from '../../types/opportunity.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';

interface StudyMeetViewProps {
  profile: StudentProfile;
  initialRoomCode?: string | null;
  onClearInitialRoomCode?: () => void;
  onShowToast: (msg: string) => void;
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
  ],
};

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function extractRoomCode(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]meet=([a-zA-Z0-9_-]+)/);
  if (match?.[1]) return match[1];
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function StudyMeetView({
  profile,
  initialRoomCode,
  onClearInitialRoomCode,
  onShowToast,
}: StudyMeetViewProps) {
  const [rooms, setRooms] = useState<MeetRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  // Create & Join inputs
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Mock Interview & DSA Practice');
  const [creating, setCreating] = useState(false);
  const [joinInput, setJoinInput] = useState('');

  // Active Room State
  const [activeRoom, setActiveRoom] = useState<MeetRoomSummary | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [roomExpiredMessage, setRoomExpiredMessage] = useState<string | null>(null);
  const [participants, setParticipants] = useState<MeetParticipant[]>([]);
  const [messages, setMessages] = useState<MeetMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Local media & WebRTC controls
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<number, MediaStream>>({});

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<number, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<number, RTCIceCandidateInit[]>>(new Map());
  const lastSignalIdRef = useRef<number>(0);
  const mediaStateRef = useRef({ micOn: true, camOn: true, handRaised: false });

  useEffect(() => {
    mediaStateRef.current = { micOn, camOn, handRaised };
  }, [micOn, camOn, handRaised]);

  const loadRooms = useCallback(async () => {
    try {
      const res = await fetchMeetRooms();
      setRooms(res.rooms);
    } catch {
      // Non-blocking
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const closePeerConnection = useCallback((peerUserId: number) => {
    const pc = peersRef.current.get(peerUserId);
    if (pc) {
      try {
        pc.close();
      } catch {
        // Ignore close errors
      }
      peersRef.current.delete(peerUserId);
    }
    pendingIceRef.current.delete(peerUserId);
    setRemoteStreams((prev) => {
      if (!(peerUserId in prev)) return prev;
      const next = { ...prev };
      delete next[peerUserId];
      return next;
    });
  }, []);

  const stopAllMediaAndPeers = useCallback(() => {
    peersRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch {
        // Ignore close errors
      }
    });
    peersRef.current.clear();
    pendingIceRef.current.clear();
    setRemoteStreams({});

    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, []);

  const initLocalMedia = useCallback(async () => {
    setMediaWarning(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaWarning('Camera/mic capture unavailable in this browser. Room chat & presence remain active.');
      setCamOn(false);
      setMicOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamOn(true);
      setMicOn(true);
    } catch {
      setMediaWarning(
        'Camera or microphone permission was not granted. You are connected in Audio/Chat Studio Mode.'
      );
      setCamOn(false);
      setMicOn(false);
    }
  }, []);

  const ensurePeerConnection = useCallback(
    (roomCode: string, peerUserId: number): RTCPeerConnection => {
      const existing = peersRef.current.get(peerUserId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_CONFIG);
      const localStream = localStreamRef.current;
      if (localStream) {
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendMeetSignal(roomCode, {
            toUserId: peerUserId,
            signalType: 'ice',
            payload: JSON.stringify(event.candidate),
          }).catch(() => {});
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({ ...prev, [peerUserId]: stream }));
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeerConnection(peerUserId);
        }
      };

      peersRef.current.set(peerUserId, pc);
      return pc;
    },
    [closePeerConnection]
  );

  const flushPendingIce = useCallback(async (peerUserId: number, pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(peerUserId);
    if (!queued || queued.length === 0) return;
    pendingIceRef.current.delete(peerUserId);
    for (const candidate of queued) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
  }, []);

  const openRoomByCode = useCallback(
    async (rawCode: string) => {
      const code = extractRoomCode(rawCode);
      if (!code) {
        onShowToast('Enter a valid Study Meet code or invite link.');
        return;
      }

      setRoomExpiredMessage(null);
      lastSignalIdRef.current = 0;

      try {
        const state = await fetchMeetRoomState(code, 0);
        setActiveRoom(state.room);
        setRemainingSeconds(state.room.remainingSeconds);
        setParticipants(state.participants);
        setMessages(state.messages);

        // Update browser URL cleanly so user can copy/share directly
        const url = new URL(window.location.href);
        url.searchParams.set('meet', state.room.roomCode);
        window.history.replaceState({}, '', url.toString());

        await initLocalMedia();
        await heartbeatMeetRoom(state.room.roomCode, {
          micOn: Boolean(localStreamRef.current),
          camOn: Boolean(localStreamRef.current),
          handRaised: false,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to join Study Meet room.';
        setRoomExpiredMessage(msg);
        onShowToast(msg);
      }
    },
    [initLocalMedia, onShowToast]
  );

  // Auto-open room if navigated with ?meet=<code>
  useEffect(() => {
    if (initialRoomCode && !activeRoom) {
      void openRoomByCode(initialRoomCode);
      onClearInitialRoomCode?.();
    }
  }, [initialRoomCode, activeRoom, openRoomByCode, onClearInitialRoomCode]);

  // Attach local video element whenever ref mounts
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current && !screenSharing) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [activeRoom, camOn, screenSharing]);

  // Strict 1-second local countdown aligned with server expiresAt
  useEffect(() => {
    if (!activeRoom) return;
    const timer = window.setInterval(() => {
      const secs = Math.max(
        0,
        Math.floor((new Date(activeRoom.expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(secs);
      if (secs === 0) {
        stopAllMediaAndPeers();
        setRoomExpiredMessage('Your free 1-hour Study Meet session has ended (60:00 limit reached).');
        setActiveRoom(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeRoom, stopAllMediaAndPeers]);

  // Poll room state (participants, messages, WebRTC signals) + send heartbeat every 4s
  const activeRoomCode = activeRoom?.roomCode ?? null;
  useEffect(() => {
    if (!activeRoomCode) return;
    const code = activeRoomCode;
    let cancelled = false;

    const poll = async () => {
      try {
        const { micOn: curMic, camOn: curCam, handRaised: curHand } = mediaStateRef.current;
        await heartbeatMeetRoom(code, { micOn: curMic, camOn: curCam, handRaised: curHand });
        const state = await fetchMeetRoomState(code, lastSignalIdRef.current);
        if (cancelled) return;

        setRemainingSeconds(state.room.remainingSeconds);
        setParticipants(state.participants);
        setMessages(state.messages);

        // Clean up peer connections for participants who have left the room
        const activeUserIds = new Set(state.participants.map((p) => p.userId));
        for (const existingPeerId of Array.from(peersRef.current.keys())) {
          if (!activeUserIds.has(existingPeerId)) {
            closePeerConnection(existingPeerId);
          }
        }

        // Initiate WebRTC offers deterministically when our userId < remote userId
        if (typeof RTCPeerConnection !== 'undefined' && typeof profile.id === 'number') {
          for (const p of state.participants) {
            if (p.userId !== profile.id && profile.id < p.userId && !peersRef.current.has(p.userId)) {
              const pc = ensurePeerConnection(code, p.userId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await sendMeetSignal(code, {
                toUserId: p.userId,
                signalType: 'offer',
                payload: JSON.stringify(offer),
              });
            }
          }

          // Process incoming WebRTC signals
          for (const sig of state.signals) {
            if (sig.id > lastSignalIdRef.current) {
              lastSignalIdRef.current = sig.id;
            }
            const pc = ensurePeerConnection(code, sig.fromUserId);
            if (sig.signalType === 'offer') {
              const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              if (pc.signalingState !== 'stable') {
                await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
              }
              await pc.setRemoteDescription(new RTCSessionDescription(desc));
              await flushPendingIce(sig.fromUserId, pc);
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await sendMeetSignal(code, {
                toUserId: sig.fromUserId,
                signalType: 'answer',
                payload: JSON.stringify(answer),
              });
            } else if (sig.signalType === 'answer') {
              const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              if (pc.signalingState === 'have-local-offer') {
                await pc.setRemoteDescription(new RTCSessionDescription(desc));
                await flushPendingIce(sig.fromUserId, pc);
              }
            } else if (sig.signalType === 'ice') {
              const candidate = JSON.parse(sig.payload) as RTCIceCandidateInit;
              if (pc.remoteDescription && pc.remoteDescription.type) {
                await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
              } else {
                const queue = pendingIceRef.current.get(sig.fromUserId) ?? [];
                queue.push(candidate);
                pendingIceRef.current.set(sig.fromUserId, queue);
              }
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('expired')) {
          stopAllMediaAndPeers();
          setRoomExpiredMessage(msg);
          setActiveRoom(null);
          void loadRooms();
        }
      }
    };

    void poll();
    const interval = window.setInterval(() => {
      void poll();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [
    activeRoomCode,
    closePeerConnection,
    ensurePeerConnection,
    flushPendingIce,
    loadRooms,
    profile.id,
    stopAllMediaAndPeers,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllMediaAndPeers();
    };
  }, [stopAllMediaAndPeers]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { room } = await createMeetRoom({
        title: title.trim() || undefined,
        topic: topic.trim() || undefined,
      });
      setTitle('');
      onShowToast(`Created 1-hour Study Meet (${room.roomCode})! Link ready to share.`);
      await loadRooms();
      await openRoomByCode(room.roomCode);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to create Study Meet.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    mediaStateRef.current.micOn = next;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    if (activeRoom) {
      void heartbeatMeetRoom(activeRoom.roomCode, {
        micOn: next,
        camOn: mediaStateRef.current.camOn,
        handRaised: mediaStateRef.current.handRaised,
      }).catch(() => {});
    }
  };

  const handleToggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    mediaStateRef.current.camOn = next;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    if (activeRoom) {
      void heartbeatMeetRoom(activeRoom.roomCode, {
        micOn: mediaStateRef.current.micOn,
        camOn: next,
        handRaised: mediaStateRef.current.handRaised,
      }).catch(() => {});
    }
  };

  const handleToggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    mediaStateRef.current.handRaised = next;
    if (activeRoom) {
      void heartbeatMeetRoom(activeRoom.roomCode, {
        micOn: mediaStateRef.current.micOn,
        camOn: mediaStateRef.current.camOn,
        handRaised: next,
      }).catch(() => {});
    }
  };

  const handleToggleScreenShare = async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      onShowToast('Screen sharing is not supported in this browser.');
      return;
    }

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = screen;
      setScreenSharing(true);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screen;
      }
      const [screenTrack] = screen.getVideoTracks();
      if (screenTrack) {
        peersRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) {
            void sender.replaceTrack(screenTrack);
          }
        });
        screenTrack.onended = () => {
          setScreenSharing(false);
          if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
          }
        };
      }
    } catch {
      onShowToast('Screen share cancelled.');
    }
  };

  const handleCopyInviteLink = async (roomCode: string) => {
    const shareUrl = `${window.location.origin}/?meet=${encodeURIComponent(roomCode)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      onShowToast('1-Hour Study Meet link copied! Share it with friends or teammates.');
    } catch {
      onShowToast(`Share code: ${roomCode}`);
    }
  };

  const handleLeaveRoom = async () => {
    if (activeRoom) {
      await leaveMeetRoom(activeRoom.roomCode).catch(() => {});
    }
    stopAllMediaAndPeers();
    setActiveRoom(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('meet');
    window.history.replaceState({}, '', url.toString());
    void loadRooms();
  };

  const handleEndForAll = async () => {
    if (!activeRoom) return;
    try {
      await endMeetRoom(activeRoom.roomCode);
      onShowToast('Meeting ended for all participants.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to end room.');
    }
    stopAllMediaAndPeers();
    setActiveRoom(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('meet');
    window.history.replaceState({}, '', url.toString());
    void loadRooms();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !chatInput.trim()) return;
    setSendingChat(true);
    try {
      const { message } = await sendMeetRoomMessage(activeRoom.roomCode, chatInput.trim());
      setMessages((prev) => [...prev, message]);
      setChatInput('');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSendingChat(false);
    }
  };

  // LIVE MEETING ROOM VIEW
  if (activeRoom) {
    const isHost = activeRoom.hostUserId === profile.id;
    const shareLink = `${window.location.origin}/?meet=${activeRoom.roomCode}`;

    return (
      <div className="space-y-5">
        {/* Top Meeting Bar with 1-Hour Countdown */}
        <div className="bg-white/95 dark:bg-slate-900/95 border border-sky-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
              <Video className="w-4 h-4" aria-hidden="true" />
              <span>UTSARANG Study Meet · Free 60-Min Room</span>
              <span className="font-mono text-slate-500 dark:text-slate-400">({activeRoom.roomCode})</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white truncate">
              {activeRoom.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-mono tabular-nums text-xs font-bold border ${
                remainingSeconds <= 300
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{formatCountdown(remainingSeconds)} left</span>
            </div>

            <button
              type="button"
              onClick={() => handleCopyInviteLink(activeRoom.roomCode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-bold whitespace-nowrap transition-colors"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy Invite Link</span>
            </button>
          </div>
        </div>

        {/* Shareable Link Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" aria-hidden="true" />
            <span className="font-mono text-slate-700 dark:text-slate-200 truncate">{shareLink}</span>
          </div>
          <span className="text-slate-500 dark:text-slate-400 shrink-0">
            Valid free for 1 hour · {participants.length} online
          </span>
        </div>

        {mediaWarning && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            {mediaWarning}
          </div>
        )}

        {/* Main Video Stage + Live Chat Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Video Tiles */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Self Video Tile */}
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 to-sky-100 dark:from-slate-900 dark:to-indigo-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${
                    camOn || screenSharing ? 'block' : 'hidden'
                  }`}
                />
                {!camOn && !screenSharing && (
                  <div className="text-center space-y-2 p-4">
                    <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 font-display text-xl font-extrabold flex items-center justify-center mx-auto">
                      {(profile.displayName || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Camera Off
                    </p>
                  </div>
                )}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900/75 text-white font-semibold">
                    {profile.displayName || 'You'} (You) {handRaised ? '✋' : ''}
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-slate-900/70 text-white">
                    {micOn ? 'Mic On' : 'Muted'}
                  </span>
                </div>
              </div>

              {/* Other Connected Participants */}
              {participants
                .filter((p) => p.userId !== profile.id)
                .map((p) => {
                  const remoteStream = remoteStreams[p.userId];
                  return (
                    <div
                      key={p.userId}
                      className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-50 to-emerald-50 dark:from-slate-900 dark:to-emerald-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center"
                    >
                      {remoteStream ? (
                        <RemoteVideo stream={remoteStream} />
                      ) : (
                        <div className="text-center space-y-2 p-4">
                          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 font-display text-xl font-extrabold flex items-center justify-center mx-auto">
                            {p.displayName.slice(0, 2).toUpperCase()}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {p.branch} · Year {p.btechYear}
                          </p>
                        </div>
                      )}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-900/75 text-white font-semibold">
                          {p.displayName} {p.isHost ? '(Host)' : ''} {p.handRaised ? '✋' : ''}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-slate-900/70 text-white">
                          {p.micOn ? 'Audio' : 'Muted'}
                        </span>
                      </div>
                    </div>
                  );
                })}

              {participants.filter((p) => p.userId !== profile.id).length === 0 && (
                <div className="aspect-video rounded-2xl border border-dashed border-sky-300 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-900/60 flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <Users className="w-7 h-7 text-sky-500" aria-hidden="true" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Waiting for teammates to join
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                    Copy the invite link above and share it—anyone signed in can join your free 1-hour room instantly.
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Call Control Dock */}
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-center gap-2.5 shadow-xs">
              <button
                type="button"
                onClick={handleToggleMic}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  micOn
                    ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                <span>{micOn ? 'Mute' : 'Unmute'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleCam}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  camOn
                    ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                <span>{camOn ? 'Camera On' : 'Camera Off'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleScreenShare}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  screenSharing
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                }`}
              >
                <MonitorUp className="w-4 h-4" />
                <span>{screenSharing ? 'Stop Share' : 'Share Screen'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleHand}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  handRaised
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                }`}
              >
                <Hand className="w-4 h-4" />
                <span>{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
              </button>

              <button
                type="button"
                onClick={handleLeaveRoom}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Leave</span>
              </button>

              {isHost && (
                <button
                  type="button"
                  onClick={handleEndForAll}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-bold"
                >
                  End for All
                </button>
              )}
            </div>
          </div>

          {/* Live Room Chat Panel */}
          <div className="lg:col-span-4 bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl flex flex-col h-[420px] lg:h-auto lg:min-h-[420px] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <MessageSquare className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>In-Call Messages</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {participants.length} active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl text-xs ${
                    m.userId === profile.id
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 ml-4'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-slate-900 dark:text-white">{m.senderName}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                    {m.content}
                  </p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Send a message or link..."
                maxLength={800}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatInput.trim()}
                aria-label="Send chat message"
                className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // STUDY MEET LOBBY VIEW
  return (
    <div className="space-y-7">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400">
            <Video className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Instant Peer Meetings · Free for 1 Full Hour (60 Minutes)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
            UTSARANG Study Meet
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Create an instant Google Meet-style video, screen-share, and chat link in one click—free for
            60 minutes. Built for peer mock interviews, hackathon squad standups, and late-night DSA study groups.
          </p>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.meet}
        variant="gallery"
        heading="1-Hour Study Meet & Mock Interview Rooms Slides"
      />

      {roomExpiredMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-sm text-amber-950 dark:text-amber-200"
        >
          {roomExpiredMessage}
        </div>
      )}

      {/* Create & Join Split Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreateRoom}
          className="lg:col-span-7 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-neutral-500" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Create Instant 1-Hour Meet Link
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="meet-title"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
              >
                Meeting Title
              </label>
              <input
                id="meet-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SIH Team Sync or DSA Mock"
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
              />
            </div>

            <div>
              <label
                htmlFor="meet-topic"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
              >
                Session Topic
              </label>
              <input
                id="meet-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Mock Interview & DSA Practice"
                maxLength={160}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>60:00 countdown starts automatically · 100% Free</span>
            </span>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-60 text-sm font-semibold transition-colors"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Video className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{creating ? 'Creating Room...' : 'Create Free 1-Hr Meet'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Join with Code or Link
              </h2>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Have a friend&rsquo;s UTSARANG Study Meet link or room code? Paste it below to enter immediately.
            </p>
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              placeholder="Paste link or code (e.g. abc-defg-hij)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            />
          </div>
          <button
            type="button"
            onClick={() => openRoomByCode(joinInput)}
            disabled={!joinInput.trim()}
            className="w-full px-4 py-2.5 rounded-lg border border-neutral-900 dark:border-neutral-200 bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-40 text-sm font-semibold transition-colors"
          >
            Join Study Meet
          </button>
        </div>
      </div>

      {/* Active & Recent 1-Hour Study Rooms */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          Active Campus Study Rooms
        </h2>
        {loadingRooms ? (
          <div className="p-8 text-center text-sm text-neutral-500">Loading active rooms...</div>
        ) : rooms.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
            No active Study Meet rooms right now. Create one above to get a shareable 1-hour link.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <article
                key={room.id}
                className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                    {room.roomCode}
                  </span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      room.expired
                        ? 'text-neutral-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {room.expired ? 'Expired' : `${formatCountdown(room.remainingSeconds)} left`}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white truncate">
                    {room.title}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                    Host: {room.hostName} · {room.topic}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(room.roomCode)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Link</span>
                  </button>
                  <button
                    type="button"
                    disabled={room.expired}
                    onClick={() => openRoomByCode(room.roomCode)}
                    className="px-3.5 py-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 disabled:opacity-40 text-xs font-semibold transition-colors"
                  >
                    {room.expired ? 'Ended' : 'Join Now'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <TopRatedResourcesSection featureKey="meet" />
    </div>
  );
}

function RemoteVideo({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream;
    }
  }, [stream]);
  return <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />;
}
