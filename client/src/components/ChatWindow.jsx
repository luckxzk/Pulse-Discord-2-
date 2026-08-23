import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Video, MoreVertical, MessageSquare, ArrowLeft } from 'lucide-react';
import Avatar from './Avatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';
import MessageBubble from './MessageBubble.jsx';
import MessageInput from './MessageInput.jsx';
import api from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ChatWindow({ friend, onStartCall, onlineStatus, onBack }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  const status = onlineStatus[friend._id] || friend.status || 'offline';

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/messages/${friend._id}`).then(({ data }) => {
      if (active) {
        setMessages(data.messages);
        setLoading(false);
      }
    });
    if (socket) socket.emit('conversation:join', friend._id);
    return () => {
      active = false;
      if (socket) socket.emit('conversation:leave', friend._id);
    };
  }, [friend._id, socket]);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (msg) => {
      const senderId = msg.sender?._id || msg.sender;
      if (senderId === friend._id || senderId === user.id) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    const handleTyping = ({ userId, typing: t }) => {
      if (userId === friend._id) setTyping(t);
    };
    socket.on('message:new', handleNew);
    socket.on('typing:update', handleTyping);
    return () => {
      socket.off('message:new', handleNew);
      socket.off('typing:update', handleTyping);
    };
  }, [socket, friend._id, user.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  const handleSend = (text) => {
    socket?.emit('message:send', { friendId: friend._id, text });
  };

  const handleSendFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    await api.post(`/messages/${friend._id}/attachment`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  const handleTyping = useCallback(
    (isTyping) => {
      socket?.emit(isTyping ? 'typing:start' : 'typing:stop', { friendId: friend._id });
    },
    [socket, friend._id]
  );

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-base-950">
      <div className="h-16 shrink-0 flex items-center justify-between px-5 border-b border-base-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="sm:hidden w-8 h-8 -ml-1 rounded-lg hover:bg-base-800 flex items-center justify-center text-base-400 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <Avatar src={friend.avatar} name={friend.username} size={36} status={status} showStatus />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-sm truncate">{friend.username}</span>
              {friend.verified && <VerifiedBadge size={13} />}
            </div>
            <p className="text-xs text-base-500 capitalize">{typing ? 'Digitando...' : status === 'online' ? 'Online' : 'Offline'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onStartCall(friend, false)}
            className="w-9 h-9 rounded-lg hover:bg-base-800 flex items-center justify-center text-base-400 hover:text-accent-400 transition-colors"
            title="Chamada de voz"
          >
            <Phone size={17} />
          </button>
          <button
            onClick={() => onStartCall(friend, true)}
            className="w-9 h-9 rounded-lg hover:bg-base-800 flex items-center justify-center text-base-400 hover:text-accent-400 transition-colors"
            title="Chamada de vídeo"
          >
            <Video size={17} />
          </button>
          <button className="w-9 h-9 rounded-lg hover:bg-base-800 flex items-center justify-center text-base-400 transition-colors">
            <MoreVertical size={17} />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="w-7 h-7 rounded-full border-2 border-base-700 border-t-accent-500 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-base-500">
            <MessageSquare size={32} className="mb-3 opacity-40" />
            <p className="text-sm">Nenhuma mensagem ainda.</p>
            <p className="text-xs mt-1">Diga oi para {friend.username}!</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => {
              const prev = messages[i - 1];
              const senderId = msg.sender?._id || msg.sender;
              const prevSenderId = prev?.sender?._id || prev?.sender;
              const showAvatar = !prev || prevSenderId !== senderId;
              return (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  isOwn={senderId === user.id}
                  showAvatar={showAvatar}
                />
              );
            })}
          </AnimatePresence>
        )}
      </div>

      <MessageInput onSend={handleSend} onSendFile={handleSendFile} onTyping={handleTyping} />
    </div>
  );
}
