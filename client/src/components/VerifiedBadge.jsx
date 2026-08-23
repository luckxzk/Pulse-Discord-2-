import React from 'react';
import { BadgeCheck } from 'lucide-react';

export default function VerifiedBadge({ size = 14 }) {
  return <BadgeCheck size={size} className="text-accent-400 shrink-0" fill="currentColor" strokeWidth={0} />;
}
