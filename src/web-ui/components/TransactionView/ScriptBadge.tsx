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
      className={`group inline-flex items-center font-mono font-medium rounded border transition-all duration-200
        ${size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-1'}
        hover:shadow-[0_0_8px]`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border,
        '--tw-shadow-color': colors.text,
      } as React.CSSProperties}
    >
      {label}
    </span>
  );
}
