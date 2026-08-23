import FriendRequest from '../models/FriendRequest.js';
import User from '../models/User.js';

export const sendRequest = async (req, res) => {
  try {
    const { username } = req.body;
    const target = await User.findOne({ username });
    if (!target) return res.status(404).json({ message: 'Usuário não encontrado.' });
    if (target._id.equals(req.user._id)) {
      return res.status(400).json({ message: 'Você não pode adicionar a si mesmo.' });
    }
    if (req.user.friends.includes(target._id)) {
      return res.status(409).json({ message: 'Vocês já são amigos.' });
    }
    const existing = await FriendRequest.findOne({
      $or: [
        { from: req.user._id, to: target._id },
        { from: target._id, to: req.user._id },
      ],
      status: 'pending',
    });
    if (existing) return res.status(409).json({ message: 'Solicitação já enviada.' });

    const request = await FriendRequest.create({ from: req.user._id, to: target._id });
    const populated = await request.populate('from to', 'username avatar verified status');

    const io = req.app.get('io');
    io.to(`user:${target._id}`).emit('friend:request:new', populated);

    res.status(201).json({ request: populated });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao enviar solicitação.', error: err.message });
  }
};

export const respondRequest = async (req, res) => {
  try {
    const { action } = req.body; // 'accept' | 'decline'
    const request = await FriendRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Solicitação não encontrada.' });
    if (!request.to.equals(req.user._id)) return res.status(403).json({ message: 'Acesso negado.' });
    if (request.status !== 'pending') return res.status(409).json({ message: 'Solicitação já respondida.' });

    const io = req.app.get('io');

    if (action === 'accept') {
      request.status = 'accepted';
      await request.save();
      await User.findByIdAndUpdate(request.from, { $addToSet: { friends: request.to } });
      await User.findByIdAndUpdate(request.to, { $addToSet: { friends: request.from } });
      const fromUser = await User.findById(request.from).select('username avatar verified status');
      const toUser = await User.findById(request.to).select('username avatar verified status');
      io.to(`user:${request.from}`).emit('friend:request:accepted', { friend: toUser });
      res.json({ friend: fromUser });
    } else {
      request.status = 'declined';
      await request.save();
      io.to(`user:${request.from}`).emit('friend:request:declined', { requestId: request._id });
      res.json({ message: 'Solicitação recusada.' });
    }
  } catch (err) {
    res.status(500).json({ message: 'Erro ao responder solicitação.', error: err.message });
  }
};

export const listFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('friends', 'username avatar verified status bio');
    res.json({ friends: user.friends });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao listar amigos.' });
  }
};

export const listPendingRequests = async (req, res) => {
  try {
    const requests = await FriendRequest.find({ to: req.user._id, status: 'pending' }).populate(
      'from',
      'username avatar verified status'
    );
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao listar solicitações.' });
  }
};

export const removeFriend = async (req, res) => {
  try {
    const { id } = req.params;
    await User.findByIdAndUpdate(req.user._id, { $pull: { friends: id } });
    await User.findByIdAndUpdate(id, { $pull: { friends: req.user._id } });
    const io = req.app.get('io');
    io.to(`user:${id}`).emit('friend:removed', { userId: req.user._id.toString() });
    res.json({ message: 'Amigo removido.' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao remover amigo.' });
  }
};
