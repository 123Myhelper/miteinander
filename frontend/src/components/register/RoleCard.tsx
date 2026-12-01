'use client';

import { FC, useState } from 'react';
import Tooltip from '@/components/shared/Tooltip';

interface RoleCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick?: () => void;
  /** Not available yet: shown greyed out with `badge` and a tooltip saying why. */
  disabled?: boolean;
  disabledHint?: string;
  badge?: string;
}

const CheckMark = () => (
  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
  </svg>
);

const RoleCard: FC<RoleCardProps> = ({
  title, description, icon, isSelected, onClick, disabled = false, disabledHint, badge,
}) => {
  // On touch screens there is no hover, so a tap shows the hint instead.
  const [hintOpen, setHintOpen] = useState(false);

  const card = (describedBy?: string) => (
    <button
      type="button"
      onClick={disabled ? () => setHintOpen((open) => !open) : onClick}
      onBlur={() => setHintOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setHintOpen(false); }}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      className={`
        w-full p-6 rounded-2xl border-2 transition-all duration-300 text-left
        ${disabled
          ? 'border-dashed border-gray-200 bg-gray-50 cursor-not-allowed'
          : isSelected
            ? 'border-amber-500 bg-amber-50 shadow-lg scale-[1.02] cursor-pointer'
            : 'border-gray-200 bg-white hover:border-amber-300 hover:shadow-md cursor-pointer'
        }
      `}
    >
      <div className={`flex items-start gap-4 ${disabled ? 'opacity-60' : ''}`}>
        <div className={`
          p-3 rounded-xl transition-colors duration-300
          ${isSelected ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600'}
        `}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`
            text-lg font-semibold mb-1 transition-colors duration-300
            ${isSelected ? 'text-amber-700' : 'text-gray-900'}
          `}>
            {title}
          </h3>
          <p className="text-sm text-gray-600">{description}</p>
          {badge && (
            <span className="mt-2 inline-block rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-medium text-gray-700">
              {badge}
            </span>
          )}
        </div>
        {!disabled && (
          <div className={`
            w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300
            ${isSelected ? 'border-amber-500 bg-amber-500' : 'border-gray-300 bg-white'}
          `}>
            {isSelected && <CheckMark />}
          </div>
        )}
      </div>
    </button>
  );

  if (!disabled || !disabledHint) return card();
  return <Tooltip text={disabledHint} open={hintOpen}>{(id) => card(id)}</Tooltip>;
};

export default RoleCard;
