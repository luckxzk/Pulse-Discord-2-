import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, Settings, Check, X as XIcon, Users } from 'lucide-react';
import Avatar from './Avatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function FriendsSidebar({
  friends,
  requests,
  onSelectFriend,
  activeFriendId,
  onlineStatus,
  onOpenAddFriend,
  onOpenProfile,
  onRespondRequest,
}) {
  const { user } = useAuth();
  const [tab, setTab] = useState('chats');

  const getStatus = (friend) => onlineStatus[friend._id] || friend.status || 'offline';

  return (
    <div className="w-full sm:w-[300px] shrink-0 h-full flex flex-col bg-base-900 border-r border-base-800">
      <div className="px-4 pt-5 pb-3 flex items-center justify-between">
        <h1 className="font-display font-bold text-lg tracking-tight">Pulse Discord</h1>
        <button
          onClick={onOpenAddFriend}
          title="Adicionar amigo"
          className="w-8 h-8 rounded-lg bg-base-800 hover:bg-accent-500 flex items-center justify-center transition-colors group"
        >
          <UserPlus size={15} className="group-hover:text-white text-base-400" />
        </button>
      </div>

      <div className="px-4 flex gap-1 mb-2">
        <button
          onClick={() => setTab('chats')}
          className={`flex-1 text-xs font-semibold py-2 rounded-lg transition-colors ${
            tab === 'chats' ? 'bg-base-800 text-white' : 'text-base-500 hover:text-base-300'
          }`}
        >
          Conversas
        </button>
        <button
          onClick={() => setTab('requests')}
          className={`relative flex-1 text-xs font-semibold py-2 rounded-lg transition-colors ${
            tab === 'requests' ? 'bg-base-800 text-white' : 'text-base-500 hover:text-base-300'
          }`}
        >
          Solicitações
          {requests.length > 0 && (
            <span className="absolute top-1 right-4 w-4 h-4 bg-danger rounded-full text-[10px] flex items-center justify-center font-bold">
              {requests.length}
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-2">
        <AnimatePresence mode="wait">
          {tab === 'chats' ? (
            <motion.div key="chats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-16 text-base-500">
                  <Users size={30} className="mb-3 opacity-50" />
                  <p className="text-sm">Nenhum amigo ainda.</p>
                  <p className="text-xs mt-1">Adicione alguém para começar a conversar.</p>
                </div>
              ) : (
                friends.map((friend) => (
                  <button
                    key={friend._id}
                    onClick={() => onSelectFriend(friend)}
                    className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg mb-0.5 transition-colors text-left ${
                      activeFriendId === friend._id ? 'bg-base-800' : 'hover:bg-base-850'
                    }`}
                  >
                    <Avatar src={friend.avatar} name={friend.username} size={38} status={getStatus(friend)} showStatus />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-medium truncate">{friend.username}</span>
                        {friend.verified && <VerifiedBadge size={13} />}
                      </div>
                      <p className="text-xs text-base-500 truncate capitalize">{getStatus(friend) === 'online' ? 'Online' : 'Offline'}</p>
                    </div>
                  </button>
                ))
              )}
            </motion.div>
          ) : (
            <motion.div key="requests" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-16 text-base-500">
                  <UserPlus size={30} className="mb-3 opacity-50" />
                  <p className="text-sm">Nenhuma solicitação pendente.</p>
                </div>
              ) : (
                requests.map((req) => (
                  <div key={req._id} className="flex items-center gap-3 px-2.5 py-2.5 rounded-lg mb-0.5">
                    <Avatar src={req.from.avatar} name={req.from.username} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-medium truncate">{req.from.username}</span>
                        {req.from.verified && <VerifiedBadge size={13} />}
                      </div>
                      <p className="text-xs text-base-500">Quer ser seu amigo</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onRespondRequest(req._id, 'accept')}
                        className="w-7 h-7 rounded-full bg-online/15 hover:bg-online/30 text-online flex items-center justify-center transition-colors"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onClick={() => onRespondRequest(req._id, 'decline')}
                        className="w-7 h-7 rounded-full bg-danger/15 hover:bg-danger/30 text-danger flex items-center justify-center transition-colors"
                      >
                        <XIcon size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={onOpenProfile}
        className="flex items-center gap-2.5 px-3 py-3 border-t border-base-800 hover:bg-base-850 transition-colors"
      >
        <Avatar src={user.avatar} name={user.username} size={32} status="online" showStatus />
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium truncate">{user.username}</span>
            {user.verified && <VerifiedBadge size={12} />}
          </div>
          <p className="text-xs text-base-500">Online</p>
        </div>
        <Settings size={15} className="text-base-500" />
      </button>
    </div>
  );
}
