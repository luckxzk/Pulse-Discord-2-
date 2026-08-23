import Message from '../models/Message.js';
import User from '../models/User.js';

export const getConversationId = (idA, idB) => {
  return [idA.toString(), idB.toString()].sort().join('_');
};

export const getMessages = async (req, res) => {
  try {
    const { friendId } = req.params;
    const friend = await User.findById(friendId);
    if (!friend) return res.status(404).json({ message: 'Usuário não encontrado.' });

    const conversationId = getConversationId(req.user._id, friendId);
    const messages = await Message.find({ conversationId })
      .sort({ createdAt: 1 })
      .populate('sender', 'username avatar verified')
      .limit(200);

    res.json({ messages, conversationId });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar mensagens.', error: err.message });
  }
};

export const sendAttachment = async (req, res) => {
  try {
    const { friendId } = req.params;
    if (!req.file) return res.status(400).json({ message: 'Nenhum arquivo enviado.' });

    const conversationId = getConversationId(req.user._id, friendId);
    const isVideo = req.file.mimetype.startsWith('video');
    const message = await Message.create({
      conversationId,
      sender: req.user._id,
      attachment: {
        url: `/uploads/media/${req.file.filename}`,
        type: isVideo ? 'video' : 'image',
      },
    });
    const populated = await message.populate('sender', 'username avatar verified');

    const io = req.app.get('io');
    io.to(`conversation:${conversationId}`).emit('message:new', populated);

    res.status(201).json({ message: populated });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao enviar arquivo.', error: err.message });
  }
};
