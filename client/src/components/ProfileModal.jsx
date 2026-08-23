import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import Avatar from './Avatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

export default function ProfileModal({ onClose }) {
  const { user, updateUser, logout } = useAuth();
  const fileRef = useRef(null);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio || '');
  const [avatarPreview, setAvatarPreview] = useState(user.avatar);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess(false);
    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('bio', bio);
      if (avatarFile) formData.append('avatar', avatarFile);
      const { data } = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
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
          className="w-full max-w-md bg-base-900 border border-base-700 rounded-xl2 shadow-soft overflow-hidden"
        >
          <div className="h-20 bg-gradient-to-r from-accent-700 via-accent-500 to-accent-600 relative">
            <button
              onClick={onClose}
              className="absolute top-3 right-3 text-white/80 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 pb-6">
            <div className="-mt-10 mb-4 relative w-fit">
              <Avatar src={avatarPreview} name={username} size={80} />
              <button
                onClick={() => fileRef.current.click()}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-base-800 border border-base-700 flex items-center justify-center hover:bg-base-700 transition-colors"
              >
                <Camera size={13} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
            </div>

            <div className="flex items-center gap-1.5 mb-4">
              <h2 className="font-display text-lg font-bold">{username}</h2>
              {user.verified && <VerifiedBadge size={16} />}
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-base-500 mb-1.5 block">Nome de usuário</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={24}
                  className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg px-3 py-2.5 text-sm transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-base-500 mb-1.5 block">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={190}
                  rows={3}
                  placeholder="Conte um pouco sobre você..."
                  className="w-full bg-base-850 border border-base-700 focus:border-accent-500 rounded-lg px-3 py-2.5 text-sm transition-colors resize-none"
                />
                <p className="text-xs text-base-500 mt-1 text-right">{bio.length}/190</p>
              </div>
            </div>

            {error && <p className="text-danger text-sm mt-3">{error}</p>}

            <div className="flex items-center gap-2 mt-5">
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-accent-500 hover:bg-accent-600 disabled:opacity-60 transition-colors rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : success ? 'Salvo!' : 'Salvar alterações'}
              </motion.button>
              <button
                onClick={logout}
                className="bg-base-800 hover:bg-danger/20 hover:text-danger transition-colors rounded-lg px-4 py-2.5 text-sm font-medium flex items-center gap-1.5"
              >
                <LogOut size={15} />
                Sair
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
