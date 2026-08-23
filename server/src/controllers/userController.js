import User from '../models/User.js';
import bcrypt from 'bcryptjs';

export const updateProfile = async (req, res) => {
  try {
    const { username, bio } = req.body;
    const user = req.user;
    if (username && username !== user.username) {
      const taken = await User.findOne({ username, _id: { $ne: user._id } });
      if (taken) return res.status(409).json({ message: 'Nome de usuário já em uso.' });
      user.username = username;
    }
    if (typeof bio === 'string') user.bio = bio.slice(0, 190);
    if (req.file) {
      user.avatar = `/uploads/avatars/${req.file.filename}`;
    }
    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao atualizar perfil.', error: err.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Dados inválidos para troca de senha.' });
    }
    const match = await bcrypt.compare(currentPassword, req.user.password);
    if (!match) return res.status(401).json({ message: 'Senha atual incorreta.' });
    req.user.password = await bcrypt.hash(newPassword, 10);
    await req.user.save();
    res.json({ message: 'Senha alterada com sucesso.' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao trocar senha.' });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) return res.json({ users: [] });
    const users = await User.find({
      username: { $regex: q, $options: 'i' },
      _id: { $ne: req.user._id },
    })
      .limit(10)
      .select('username avatar verified status');
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Erro na busca.' });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Usuário não encontrado.' });
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar usuário.' });
  }
};

// Preparado para futura área administrativa
export const setVerified = async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: 'Acesso negado.' });
    const { verified } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Usuário não encontrado.' });
    user.verified = !!verified;
    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao atualizar verificação.' });
  }
};
