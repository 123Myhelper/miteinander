'use client';

import { FC, ReactNode, useId } from 'react';

interface TooltipProps {
  text: string;
  /** Shown regardless of hover/focus (e.g. after a tap on a touch screen). */
  open?: boolean;
  /** Renders the trigger; receives the id to put in the trigger's aria-describedby. */
  children: (tooltipId: string) => ReactNode;
}

/**
 * A small tooltip above its trigger. It appears on hover and on keyboard focus, and when
 * `open` is set, which callers use for taps on touch screens where hover does not exist.
 */
const Tooltip: FC<TooltipProps> = ({ text, open = false, children }) => {
  const id = useId();
  return (
    <div className="relative group">
      {children(id)}
      <div
        id={id}
        role="tooltip"
        className={`
          pointer-events-none absolute left-1/2 bottom-full z-20 mb-2 w-max max-w-[min(18rem,calc(100vw-2rem))]
          -translate-x-1/2 rounded-xl bg-gray-900 px-3 py-2 text-center text-sm text-white shadow-lg
          transition-opacity duration-200
          group-hover:opacity-100 group-focus-within:opacity-100
          ${open ? 'opacity-100' : 'opacity-0'}
        `}
      >
        {text}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-8 border-transparent border-t-gray-900" />
      </div>
    </div>
  );
};

export default Tooltip;
