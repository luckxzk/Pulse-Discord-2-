import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserPlus, Search, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../services/api.js';

export default function AddFriendModal({ onClose }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError('');
    setMessage(null);
    try {
      await api.post('/friends/request', { username: username.trim() });
      setMessage('Solicitação enviada com sucesso.');
      setUsername('');
    } catch (err) {
      setError(err.response?.data?.message || 'Não foi possível enviar a solicitação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md bg-base-900 border border-base-700 rounded-xl2 shadow-soft p-6"
        >
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <UserPlus size={18} className="text-accent-400" />
              Adicionar amigo
            </h2>
            <button onClick={onClose} className="text-base-500 hover:text-base-200 transition-colors">
              <X size={18} />
            </button>
          </div>
          <p className="text-sm text-base-500 mb-5">
            Você pode adicionar amigos pelo nome de usuário exato do Pulse.
          </p>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-500" />
              <input
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="nomedeusuario"
                className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg pl-9 pr-3 py-2.5 text-sm transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-accent-500 hover:bg-accent-600 disabled:opacity-60 transition-colors rounded-lg px-4 text-sm font-semibold flex items-center gap-1.5"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : 'Enviar'}
            </button>
          </form>

          {message && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-online text-sm mt-4"
            >
              <CheckCircle2 size={16} />
              {message}
            </motion.div>
          )}
          {error && <p className="text-danger text-sm mt-4">{error}</p>}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
