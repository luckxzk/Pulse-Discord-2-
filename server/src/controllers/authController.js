import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 30 * 24 * 60 * 60 * 1000,
});

export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Preencha todos os campos.' });
    }
    if (username.length < 3) {
      return res.status(400).json({ message: 'O nome de usuário deve ter pelo menos 3 caracteres.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter pelo menos 6 caracteres.' });
    }
    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existing) {
      return res.status(409).json({ message: 'Usuário ou e-mail já cadastrado.' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email: email.toLowerCase(), password: hashed });
    const token = signToken(user._id);
    res.cookie('token', token, cookieOptions());
    res.status(201).json({ user: user.toSafeObject(), token });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao criar conta.', error: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Informe e-mail e senha.' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }
    user.status = 'online';
    await user.save();
    const token = signToken(user._id);
    res.cookie('token', token, cookieOptions());
    res.json({ user: user.toSafeObject(), token });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao entrar.', error: err.message });
  }
};

export const logout = async (req, res) => {
  try {
    if (req.user) {
      req.user.status = 'offline';
      await req.user.save();
    }
    res.clearCookie('token');
    res.json({ message: 'Sessão encerrada.' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao sair.' });
  }
};

export const me = async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
};
