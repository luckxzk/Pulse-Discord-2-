import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';
import { getConversationId } from '../controllers/messageController.js';

// mapa em memória: userId -> Set de socketIds (permite múltiplas abas)
const onlineUsers = new Map();

const addOnlineSocket = (userId, socketId) => {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
};

const removeOnlineSocket = (userId, socketId) => {
  const set = onlineUsers.get(userId);
  if (!set) return false;
  set.delete(socketId);
  if (set.size === 0) {
    onlineUsers.delete(userId);
    return true; // ficou totalmente offline
  }
  return false;
};

export const initSockets = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Sem token'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error('Usuário inválido'));
      socket.userId = user._id.toString();
      socket.username = user.username;
      next();
    } catch (err) {
      next(new Error('Autenticação falhou'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);
    addOnlineSocket(userId, socket.id);

    try {
      const user = await User.findById(userId);
      if (user && user.status !== 'online') {
        user.status = 'online';
        await user.save();
      }
    } catch {}

    io.emit('presence:update', { userId, status: 'online' });

    // ----- CHAT -----
    socket.on('conversation:join', (friendId) => {
      const conversationId = getConversationId(userId, friendId);
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('conversation:leave', (friendId) => {
      const conversationId = getConversationId(userId, friendId);
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('message:send', async ({ friendId, text }, callback) => {
      try {
        if (!text || !text.trim()) return;
        const conversationId = getConversationId(userId, friendId);
        const message = await Message.create({ conversationId, sender: userId, text: text.trim() });
        const populated = await message.populate('sender', 'username avatar verified');
        io.to(`conversation:${conversationId}`).emit('message:new', populated);
        io.to(`user:${friendId}`).emit('message:notify', { conversationId, from: userId });
        if (callback) callback({ ok: true });
      } catch (err) {
        if (callback) callback({ ok: false, error: err.message });
      }
    });

    socket.on('typing:start', ({ friendId }) => {
      const conversationId = getConversationId(userId, friendId);
      socket.to(`conversation:${conversationId}`).emit('typing:update', { userId, typing: true });
    });

    socket.on('typing:stop', ({ friendId }) => {
      const conversationId = getConversationId(userId, friendId);
      socket.to(`conversation:${conversationId}`).emit('typing:update', { userId, typing: false });
    });

    // ----- CHAMADA DE VÍDEO (WebRTC signaling) -----
    // roomId = conversationId (1:1) ou id de grupo customizado
    socket.on('call:join', ({ roomId }) => {
      socket.join(`call:${roomId}`);
      socket.callRoom = roomId;
      const others = Array.from(io.sockets.adapter.rooms.get(`call:${roomId}`) || [])
        .filter((id) => id !== socket.id)
        .map((id) => io.sockets.sockets.get(id))
        .filter(Boolean)
        .map((s) => ({ socketId: s.id, userId: s.userId, username: s.username }));

      socket.emit('call:existing-peers', others);
      socket.to(`call:${roomId}`).emit('call:peer-joined', {
        socketId: socket.id,
        userId: socket.userId,
        username: socket.username,
      });
    });

    socket.on('call:signal', ({ to, signal }) => {
      io.to(to).emit('call:signal', { from: socket.id, signal, userId: socket.userId, username: socket.username });
    });

    socket.on('call:leave', ({ roomId }) => {
      socket.leave(`call:${roomId}`);
      socket.to(`call:${roomId}`).emit('call:peer-left', { socketId: socket.id, userId: socket.userId });
    });

    socket.on('call:media-state', ({ roomId, audio, video, screenSharing }) => {
      socket.to(`call:${roomId}`).emit('call:media-state', {
        socketId: socket.id,
        userId: socket.userId,
        audio,
        video,
        screenSharing,
      });
    });

    socket.on('call:speaking', ({ roomId, speaking }) => {
      socket.to(`call:${roomId}`).emit('call:speaking', { socketId: socket.id, speaking });
    });

    socket.on('call:invite', ({ friendId, roomId, callerName }) => {
      io.to(`user:${friendId}`).emit('call:incoming', { roomId, callerName, callerId: userId });
    });

    socket.on('disconnect', async () => {
      if (socket.callRoom) {
        socket.to(`call:${socket.callRoom}`).emit('call:peer-left', { socketId: socket.id, userId });
      }
      const wentOffline = removeOnlineSocket(userId, socket.id);
      if (wentOffline) {
        try {
          const user = await User.findById(userId);
          if (user) {
            user.status = 'offline';
            await user.save();
          }
        } catch {}
        io.emit('presence:update', { userId, status: 'offline' });
      }
    });
  });
};
