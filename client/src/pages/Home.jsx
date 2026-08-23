import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquareText, Zap } from 'lucide-react';
import FriendsSidebar from '../components/FriendsSidebar.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import AddFriendModal from '../components/AddFriendModal.jsx';
import ProfileModal from '../components/ProfileModal.jsx';
import CallOverlay from '../components/CallOverlay.jsx';
import IncomingCallToast from '../components/IncomingCallToast.jsx';
import api from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Home() {
  const { user } = useAuth();
  const { socket, onlineStatus } = useSocket();
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [activeCall, setActiveCall] = useState(null); // { roomId, friend, video }
  const [incomingCall, setIncomingCall] = useState(null);

  const loadData = useCallback(async () => {
    const [friendsRes, requestsRes] = await Promise.all([api.get('/friends'), api.get('/friends/requests')]);
    setFriends(friendsRes.data.friends);
    setRequests(requestsRes.data.requests);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const onNewRequest = (req) => setRequests((prev) => [...prev, req]);
    const onAccepted = ({ friend }) => {
      setFriends((prev) => [...prev, friend]);
    };
    const onDeclined = ({ requestId }) => setRequests((prev) => prev.filter((r) => r._id !== requestId));
    const onRemoved = ({ userId }) => setFriends((prev) => prev.filter((f) => f._id !== userId));
    const onIncoming = ({ roomId, callerName, callerId }) => {
      setIncomingCall({ roomId, callerName, callerId });
    };

    socket.on('friend:request:new', onNewRequest);
    socket.on('friend:request:accepted', onAccepted);
    socket.on('friend:request:declined', onDeclined);
    socket.on('friend:removed', onRemoved);
    socket.on('call:incoming', onIncoming);

    return () => {
      socket.off('friend:request:new', onNewRequest);
      socket.off('friend:request:accepted', onAccepted);
      socket.off('friend:request:declined', onDeclined);
      socket.off('friend:removed', onRemoved);
      socket.off('call:incoming', onIncoming);
    };
  }, [socket]);

  const handleRespondRequest = async (requestId, action) => {
    const { data } = await api.post(`/friends/requests/${requestId}/respond`, { action });
    setRequests((prev) => prev.filter((r) => r._id !== requestId));
    if (action === 'accept' && data.friend) {
      setFriends((prev) => [...prev, data.friend]);
    }
  };

  const beginCall = (friend, video) => {
    const roomId = `call_${friend._id}_${Date.now()}`;
    socket?.emit('call:invite', { friendId: friend._id, roomId, callerName: user.username });
    setActiveCall({ roomId, friend, video });
  };

  const acceptIncoming = () => {
    const friend = friends.find((f) => f._id === incomingCall.callerId) || {
      _id: incomingCall.callerId,
      username: incomingCall.callerName,
    };
    setActiveCall({ roomId: incomingCall.roomId, friend, video: true });
    setIncomingCall(null);
  };

  const declineIncoming = () => setIncomingCall(null);

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-base-950">
      <div className={`${selectedFriend ? 'hidden sm:flex' : 'flex'} h-full`}>
        <FriendsSidebar
          friends={friends}
          requests={requests}
          onSelectFriend={setSelectedFriend}
          activeFriendId={selectedFriend?._id}
          onlineStatus={onlineStatus}
          onOpenAddFriend={() => setShowAddFriend(true)}
          onOpenProfile={() => setShowProfile(true)}
          onRespondRequest={handleRespondRequest}
        />
      </div>

      {selectedFriend ? (
        <div className="flex-1 flex min-w-0">
          <ChatWindow
            friend={selectedFriend}
            onStartCall={beginCall}
            onlineStatus={onlineStatus}
            onBack={() => setSelectedFriend(null)}
          />
        </div>
      ) : (
        <div className="flex-1 hidden sm:flex flex-col items-center justify-center text-base-500">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-16 h-16 rounded-2xl bg-base-900 border border-base-800 flex items-center justify-center mb-4"
          >
            <MessageSquareText size={26} className="opacity-50" />
          </motion.div>
          <p className="text-sm">Selecione uma conversa para começar</p>
        </div>
      )}

      <AnimatePresence>
        {showAddFriend && <AddFriendModal onClose={() => setShowAddFriend(false)} />}
        {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      </AnimatePresence>

      <IncomingCallToast call={incomingCall} onAccept={acceptIncoming} onDecline={declineIncoming} />

      {activeCall && (
        <CallOverlay
          roomId={activeCall.roomId}
          video={activeCall.video}
          friend={activeCall.friend}
          socket={socket}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
}
