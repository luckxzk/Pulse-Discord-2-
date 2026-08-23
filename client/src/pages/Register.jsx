import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Mail, Lock, User, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Não foi possível criar sua conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-base-950 relative overflow-hidden px-4">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-accent-600/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-sm bg-base-900/80 backdrop-blur-xl border border-base-700/60 rounded-xl2 shadow-soft p-8"
      >
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-400 to-accent-700 flex items-center justify-center shadow-glow">
            <Zap size={18} className="text-white" strokeWidth={2.4} />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">Pulse</span>
        </div>

        <h1 className="font-display text-2xl font-bold mb-1">Criar conta</h1>
        <p className="text-sm text-base-500 mb-6">Leva menos de um minuto.</p>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex items-center gap-2 bg-danger/10 border border-danger/30 text-danger text-sm rounded-lg px-3 py-2 mb-4"
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-base-500 mb-1.5 block">Nome de usuário</label>
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-500" />
              <input
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="seunome"
                className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg pl-9 pr-3 py-2.5 text-sm transition-colors placeholder:text-base-500/70"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-base-500 mb-1.5 block">E-mail</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg pl-9 pr-3 py-2.5 text-sm transition-colors placeholder:text-base-500/70"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-base-500 mb-1.5 block">Senha</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="mínimo 6 caracteres"
                className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg pl-9 pr-9 py-2.5 text-sm transition-colors placeholder:text-base-500/70"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-500 hover:text-base-300 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full bg-accent-500 hover:bg-accent-600 disabled:opacity-60 transition-colors rounded-lg py-2.5 text-sm font-semibold shadow-glow flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Criar conta'}
          </motion.button>
        </form>

        <p className="text-sm text-base-500 mt-6 text-center">
          Já tem uma conta?{' '}
          <Link to="/login" className="text-accent-400 hover:text-accent-300 font-medium">
            Entrar
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
