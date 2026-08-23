import { useCallback, useEffect, useRef, useState } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// hook responsável por toda a lógica de WebRTC de uma chamada
export function useWebRTC({ socket, roomId, video: initialVideo, onLeft }) {
  const [localStream, setLocalStream] = useState(null);
  const [peers, setPeers] = useState({}); // socketId -> { stream, userId, username, audio, video, screenSharing, speaking }
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(initialVideo);
  const [screenSharing, setScreenSharing] = useState(false);
  const [connState, setConnState] = useState('connecting');

  const pcsRef = useRef({}); // socketId -> RTCPeerConnection
  const localStreamRef = useRef(null);
  const cameraTrackRef = useRef(null);
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;

  const createPeerConnection = useCallback(
    (peerSocketId) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('call:signal', { to: peerSocketId, signal: { type: 'candidate', candidate: e.candidate } });
        }
      };

      pc.ontrack = (e) => {
        setPeers((prev) => ({
          ...prev,
          [peerSocketId]: { ...prev[peerSocketId], stream: e.streams[0] },
        }));
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setConnState('connected');
      };

      pcsRef.current[peerSocketId] = pc;
      return pc;
    },
    [socket]
  );

  const removePeer = useCallback((peerSocketId) => {
    const pc = pcsRef.current[peerSocketId];
    if (pc) {
      pc.close();
      delete pcsRef.current[peerSocketId];
    }
    setPeers((prev) => {
      const next = { ...prev };
      delete next[peerSocketId];
      return next;
    });
  }, []);

  // inicializa mídia local e entra na sala
  useEffect(() => {
    let mounted = true;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: initialVideo ? { width: 640, height: 480 } : false,
        });
        if (!mounted) return;
        localStreamRef.current = stream;
        cameraTrackRef.current = stream.getVideoTracks()[0] || null;
        setLocalStream(stream);
        socket.emit('call:join', { roomId });
      } catch (err) {
        console.error('Erro ao acessar câmera/microfone:', err);
        setConnState('error');
      }
    };

    start();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleExistingPeers = (others) => {
      others.forEach(async ({ socketId, userId, username }) => {
        setPeers((prev) => ({ ...prev, [socketId]: { ...prev[socketId], userId, username, audio: true, video: initialVideo } }));
        const pc = createPeerConnection(socketId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:signal', { to: socketId, signal: { type: 'offer', sdp: offer } });
      });
    };

    const handlePeerJoined = ({ socketId, userId, username }) => {
      setPeers((prev) => ({ ...prev, [socketId]: { ...prev[socketId], userId, username, audio: true, video: initialVideo } }));
    };

    const handleSignal = async ({ from, signal, userId, username }) => {
      let pc = pcsRef.current[from];
      if (!pc) {
        pc = createPeerConnection(from);
        setPeers((prev) => ({ ...prev, [from]: { ...prev[from], userId, username } }));
      }
      if (signal.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:signal', { to: from, signal: { type: 'answer', sdp: answer } });
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      } else if (signal.type === 'candidate') {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch (err) {
          console.warn('Erro ao adicionar ICE candidate', err);
        }
      }
    };

    const handlePeerLeft = ({ socketId }) => {
      removePeer(socketId);
      onLeft?.(socketId);
    };

    const handleMediaState = ({ socketId, audio, video, screenSharing: peerScreen }) => {
      setPeers((prev) => ({
        ...prev,
        [socketId]: { ...prev[socketId], audio, video, screenSharing: peerScreen },
      }));
    };

    const handleSpeaking = ({ socketId, speaking }) => {
      setPeers((prev) => ({ ...prev, [socketId]: { ...prev[socketId], speaking } }));
    };

    socket.on('call:existing-peers', handleExistingPeers);
    socket.on('call:peer-joined', handlePeerJoined);
    socket.on('call:signal', handleSignal);
    socket.on('call:peer-left', handlePeerLeft);
    socket.on('call:media-state', handleMediaState);
    socket.on('call:speaking', handleSpeaking);

    return () => {
      socket.off('call:existing-peers', handleExistingPeers);
      socket.off('call:peer-joined', handlePeerJoined);
      socket.off('call:signal', handleSignal);
      socket.off('call:peer-left', handlePeerLeft);
      socket.off('call:media-state', handleMediaState);
      socket.off('call:speaking', handleSpeaking);
    };
  }, [socket, createPeerConnection, removePeer, initialVideo, onLeft]);

  // detecção simples de fala via AnalyserNode
  useEffect(() => {
    if (!localStream) return;
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    const source = audioCtx.createMediaStreamSource(localStream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf;
    let wasSpeaking = false;

    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      const speaking = avg > 18 && micOn;
      if (speaking !== wasSpeaking) {
        wasSpeaking = speaking;
        socket?.emit('call:speaking', { roomId: roomIdRef.current, speaking });
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      audioCtx.close();
    };
  }, [localStream, micOn, socket]);

  const toggleMic = useCallback(() => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMicOn(track.enabled);
      socket.emit('call:media-state', { roomId, audio: track.enabled, video: camOn, screenSharing });
    }
  }, [socket, roomId, camOn, screenSharing]);

  const toggleCam = useCallback(async () => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamOn(track.enabled);
      socket.emit('call:media-state', { roomId, audio: micOn, video: track.enabled, screenSharing });
    }
  }, [socket, roomId, micOn, screenSharing]);

  const toggleScreenShare = useCallback(async () => {
    if (screenSharing) {
      const camTrack = cameraTrackRef.current;
      Object.values(pcsRef.current).forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender && camTrack) sender.replaceTrack(camTrack);
      });
      if (camTrack && localStreamRef.current) {
        const oldTrack = localStreamRef.current.getVideoTracks()[0];
        if (oldTrack && oldTrack !== camTrack) localStreamRef.current.removeTrack(oldTrack);
        if (!localStreamRef.current.getVideoTracks().includes(camTrack)) localStreamRef.current.addTrack(camTrack);
      }
      setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      setScreenSharing(false);
      socket.emit('call:media-state', { roomId, audio: micOn, video: camOn, screenSharing: false });
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = displayStream.getVideoTracks()[0];
      Object.values(pcsRef.current).forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender) sender.replaceTrack(screenTrack);
      });
      const oldVideo = localStreamRef.current.getVideoTracks()[0];
      if (oldVideo) localStreamRef.current.removeTrack(oldVideo);
      localStreamRef.current.addTrack(screenTrack);
      setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      setScreenSharing(true);
      socket.emit('call:media-state', { roomId, audio: micOn, video: camOn, screenSharing: true });

      screenTrack.onended = () => {
        toggleScreenShare();
      };
    } catch (err) {
      console.warn('Compartilhamento de tela cancelado', err);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenSharing, socket, roomId, micOn, camOn]);

  const leaveCall = useCallback(() => {
    socket?.emit('call:leave', { roomId });
    Object.values(pcsRef.current).forEach((pc) => pc.close());
    pcsRef.current = {};
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
  }, [socket, roomId]);

  return {
    localStream,
    peers,
    micOn,
    camOn,
    screenSharing,
    connState,
    toggleMic,
    toggleCam,
    toggleScreenShare,
    leaveCall,
  };
}
