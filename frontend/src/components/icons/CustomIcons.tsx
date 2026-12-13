'use client';

import React from 'react';

export function LeonCrestIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L14.3 7.8L19.8 6.4L16.7 11.4L21.5 14.4L15.9 15.8L17.1 21.5L12 18.2L6.9 21.5L8.1 15.8L2.5 14.4L7.3 11.4L4.2 6.4L9.7 7.8L12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function HandDrawnTicketIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 8.2C3.5 7.1 4.4 6.2 5.5 6.2H18.5C19.6 6.2 20.5 7.1 20.5 8.2V10.1C19.3 10.4 18.5 11.2 18.5 12.2C18.5 13.2 19.3 14 20.5 14.3V16.2C20.5 17.3 19.6 18.2 18.5 18.2H5.5C4.4 18.2 3.5 17.3 3.5 16.2V14.3C4.7 14 5.5 13.2 5.5 12.2C5.5 11.2 4.7 10.4 3.5 10.1V8.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.5 9.8V14.6M13 10.5H16M13 13.8H15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ContainerStackIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M4 9.5H20" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 13.5H13.5M7.5 16.5H11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="15.2" y="12.6" width="3" height="4.2" rx="0.8" fill="currentColor" />
    </svg>
  );
}

export function DiscordMarkIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.54 5.33A16.7 16.7 0 0 0 15.4 4c-.18.32-.39.75-.53 1.09a15.4 15.4 0 0 0-5.74 0C8.99 4.75 8.78 4.32 8.6 4a16.7 16.7 0 0 0-4.14 1.33C1.84 9.35 1.13 13.27 1.48 17.13a16.9 16.9 0 0 0 5.07 2.58c.41-.56.78-1.15 1.09-1.78-.6-.23-1.17-.51-1.71-.84.14-.11.28-.22.41-.34 3.3 1.54 6.89 1.54 10.16 0 .14.12.27.23.41.34-.54.33-1.11.61-1.71.84.31.63.68 1.22 1.09 1.78a16.8 16.8 0 0 0 5.07-2.58c.42-4.47-.72-8.35-2.82-11.8ZM8.95 14.75c-.99 0-1.8-.92-1.8-2.05s.79-2.05 1.8-2.05c1.01 0 1.82.92 1.8 2.05 0 1.13-.79 2.05-1.8 2.05Zm6.1 0c-.99 0-1.8-.92-1.8-2.05s.79-2.05 1.8-2.05c1.01 0 1.82.92 1.8 2.05 0 1.13-.79 2.05-1.8 2.05Z" />
    </svg>
  );
}
