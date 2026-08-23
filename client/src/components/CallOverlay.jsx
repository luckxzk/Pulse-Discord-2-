import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Video, VideoOff, MonitorUp, MonitorX, PhoneOff, Loader2 } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { useWebRTC } from '../hooks/useWebRTC.js';
import { useAuth } from '../context/AuthContext.jsx';

function VideoTile({ stream, muted, name, avatar, videoOn, speaking, screenSharing }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [stream]);

  return (
    <div
      className={`relative rounded-xl2 overflow-hidden bg-base-850 border transition-all duration-200 ${
        speaking ? 'border-accent-400 shadow-glow' : 'border-base-700/60'
      }`}
    >
      {videoOn && stream ? (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={muted}
          className={`w-full h-full object-cover ${screenSharing ? 'object-contain bg-black' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center min-h-[140px]">
          <Avatar name={name} src={avatar} size={72} />
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-full px-2.5 py-1">
        <span className="text-xs font-medium text-white truncate max-w-[120px]">{name}</span>
      </div>
    </div>
  );
}

export default function CallOverlay({ roomId, video, friend, socket, onClose }) {
  const { user } = useAuth();
  const {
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
  } = useWebRTC({ socket, roomId, video, onLeft: () => {} });

  const peerList = Object.entries(peers);
  const totalParticipants = peerList.length + 1;

  const gridClass =
    totalParticipants === 1
      ? 'grid-cols-1'
      : totalParticipants === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : totalParticipants <= 4
      ? 'grid-cols-2'
      : 'grid-cols-2 sm:grid-cols-3';

  const handleLeave = () => {
    leaveCall();
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-base-950 flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{friend.username}</span>
            {connState === 'connecting' && (
              <span className="flex items-center gap-1 text-xs text-base-500">
                <Loader2 size={12} className="animate-spin" /> Conectando...
              </span>
            )}
          </div>
        </div>

        <div className={`flex-1 grid ${gridClass} gap-3 px-6 pb-4 auto-rows-fr overflow-y-auto`}>
          <VideoTile
            stream={localStream}
            muted
            name={`${user.username} (você)`}
            avatar={user.avatar}
            videoOn={camOn || screenSharing}
            speaking={false}
            screenSharing={screenSharing}
          />
          {peerList.map(([socketId, peer]) => (
            <VideoTile
              key={socketId}
              stream={peer.stream}
              name={peer.username || friend.username}
              avatar={friend.avatar}
              videoOn={peer.video}
              speaking={peer.speaking}
              screenSharing={peer.screenSharing}
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-3 pb-8 pt-2">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={toggleMic}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              micOn ? 'bg-base-800 hover:bg-base-700' : 'bg-danger hover:bg-danger/80'
            }`}
          >
            {micOn ? <Mic size={19} /> : <MicOff size={19} />}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={toggleCam}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              camOn ? 'bg-base-800 hover:bg-base-700' : 'bg-danger hover:bg-danger/80'
            }`}
          >
            {camOn ? <Video size={19} /> : <VideoOff size={19} />}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={toggleScreenShare}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              screenSharing ? 'bg-accent-500 hover:bg-accent-600' : 'bg-base-800 hover:bg-base-700'
            }`}
          >
            {screenSharing ? <MonitorX size={19} /> : <MonitorUp size={19} />}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={handleLeave}
            className="w-14 h-12 rounded-full bg-danger hover:bg-danger/85 flex items-center justify-center transition-colors"
          >
            <PhoneOff size={19} />
          </motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
