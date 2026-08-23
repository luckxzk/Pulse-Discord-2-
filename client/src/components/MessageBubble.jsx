import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import Avatar from './Avatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

const formatTime = (date) =>
  new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function MessageBubble({ message, isOwn, showAvatar }) {
  const [imgOpen, setImgOpen] = useState(false);
  const sender = message.sender;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''} mb-1.5`}
    >
      <div className="w-7 shrink-0">
        {!isOwn && showAvatar && <Avatar src={sender?.avatar} name={sender?.username} size={28} />}
      </div>

      <div className={`max-w-[68%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
        {showAvatar && !isOwn && (
          <div className="flex items-center gap-1 mb-1 px-1">
            <span className="text-xs font-medium text-base-400">{sender?.username}</span>
            {sender?.verified && <VerifiedBadge size={11} />}
          </div>
        )}

        {message.text && (
          <div
            className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${
              isOwn
                ? 'bg-accent-500 text-white rounded-br-md'
                : 'bg-base-800 text-base-100 rounded-bl-md'
            }`}
          >
            {message.text}
          </div>
        )}

        {message.attachment?.url && (
          <div className="mt-1 rounded-xl overflow-hidden border border-base-700 max-w-xs cursor-pointer" onClick={() => setImgOpen(true)}>
            {message.attachment.type === 'video' ? (
              <video src={message.attachment.url} controls className="max-w-full max-h-64 bg-black" />
            ) : (
              <img src={message.attachment.url} alt="anexo" className="max-w-full max-h-64 object-cover" />
            )}
          </div>
        )}

        <span className="text-[10px] text-base-500 mt-1 px-1">{formatTime(message.createdAt)}</span>
      </div>

      {imgOpen && message.attachment?.type === 'image' && (
        <div
          className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-6"
          onClick={() => setImgOpen(false)}
        >
          <img src={message.attachment.url} alt="anexo" className="max-w-full max-h-full rounded-lg" />
        </div>
      )}
    </motion.div>
  );
}
