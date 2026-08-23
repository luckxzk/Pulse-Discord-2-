import React from 'react';

const statusColor = {
  online: 'bg-online',
  idle: 'bg-idle',
  offline: 'bg-base-500',
};

export default function Avatar({ src, name = '', size = 40, status, showStatus = false }) {
  const initial = name?.[0]?.toUpperCase() || '?';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {src ? (
        <img
          src={src}
          alt={name}
          className="w-full h-full rounded-full object-cover border border-base-700/60"
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center bg-gradient-to-br from-accent-500 to-accent-700 text-white font-semibold border border-base-700/60"
          style={{ fontSize: size * 0.4 }}
        >
          {initial}
        </div>
      )}
      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-base-900 ${statusColor[status] || statusColor.offline}`}
          style={{ width: size * 0.32, height: size * 0.32 }}
        />
      )}
    </div>
  );
}
