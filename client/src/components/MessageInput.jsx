import React, { useRef, useState } from 'react';
import { Send, Paperclip, Loader2, X } from 'lucide-react';

export default function MessageInput({ onSend, onSendFile, onTyping }) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef(null);
  const typingTimeout = useRef(null);

  const handleChange = (e) => {
    setText(e.target.value);
    onTyping?.(true);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => onTyping?.(false), 1200);
  };

  const handleFilePick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview({ url: URL.createObjectURL(f), isVideo: f.type.startsWith('video') });
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (file) {
      setSending(true);
      try {
        await onSendFile(file);
        clearFile();
      } finally {
        setSending(false);
      }
      return;
    }
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} className="px-4 pb-4 pt-2">
      {preview && (
        <div className="mb-2 relative inline-block">
          {preview.isVideo ? (
            <video src={preview.url} className="h-20 rounded-lg border border-base-700" />
          ) : (
            <img src={preview.url} alt="preview" className="h-20 rounded-lg border border-base-700" />
          )}
          <button
            type="button"
            onClick={clearFile}
            className="absolute -top-2 -right-2 w-5 h-5 bg-base-700 hover:bg-danger rounded-full flex items-center justify-center"
          >
            <X size={11} />
          </button>
        </div>
      )}
      <div className="flex items-center gap-2 bg-base-850 border border-base-700 focus-within:border-accent-500 rounded-xl px-2 py-1.5 transition-colors">
        <button
          type="button"
          onClick={() => fileRef.current.click()}
          className="w-8 h-8 shrink-0 rounded-lg hover:bg-base-800 flex items-center justify-center text-base-500 hover:text-accent-400 transition-colors"
        >
          <Paperclip size={17} />
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={handleFilePick} />
        <input
          value={text}
          onChange={handleChange}
          placeholder={file ? 'Enviar arquivo...' : 'Digite uma mensagem...'}
          disabled={!!file}
          className="flex-1 bg-transparent text-sm py-1.5 placeholder:text-base-500/70 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || (!text.trim() && !file)}
          className="w-8 h-8 shrink-0 rounded-lg bg-accent-500 hover:bg-accent-600 disabled:opacity-40 disabled:bg-base-700 flex items-center justify-center transition-colors"
        >
          {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        </button>
      </div>
    </form>
  );
}
