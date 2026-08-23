import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff } from 'lucide-react';

export default function IncomingCallToast({ call, onAccept, onDecline }) {
  if (!call) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -30, x: '-50%' }}
        animate={{ opacity: 1, y: 0, x: '-50%' }}
        exit={{ opacity: 0, y: -30, x: '-50%' }}
        className="fixed top-5 left-1/2 z-[60] bg-base-900 border border-base-700 rounded-xl2 shadow-soft px-5 py-3.5 flex items-center gap-4"
      >
        <div>
          <p className="text-sm font-semibold">{call.callerName}</p>
          <p className="text-xs text-base-500">Chamada recebida</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onAccept}
            className="w-9 h-9 rounded-full bg-online/20 hover:bg-online/35 text-online flex items-center justify-center transition-colors"
          >
            <Phone size={15} />
          </button>
          <button
            onClick={onDecline}
            className="w-9 h-9 rounded-full bg-danger/20 hover:bg-danger/35 text-danger flex items-center justify-center transition-colors"
          >
            <PhoneOff size={15} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
