import React from 'react';
import { scriptTypeLabel, scriptTypeColor } from '../../utils';

interface ScriptBadgeProps {
  type: string;
  size?: 'sm' | 'md';
}

export function ScriptBadge({ type, size = 'sm' }: ScriptBadgeProps) {
  const colors = scriptTypeColor(type);
  const label = scriptTypeLabel(type);

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded border
        ${size === 'sm' ? 'text-[10px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5'}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border,
      }}
    >
      {label}
    </span>
  );
}
