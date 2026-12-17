'use client';

import { useState, type InputHTMLAttributes } from 'react';

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { fieldLabel?: string };

export default function PasswordInput({ className = '', fieldLabel = 'kata sandi', style, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative w-full">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={className}
        style={{ ...style, paddingRight: '2.75rem' }}
      />
      <button
        type="button"
        className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-[#24333C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#F47321] cursor-pointer"
        onClick={() => setVisible((current) => !current)}
        disabled={props.disabled}
        aria-label={`${visible ? 'Sembunyikan' : 'Tampilkan'} ${fieldLabel}`}
        aria-pressed={visible}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          {visible ? (
            <>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.9 5.2A10.9 10.9 0 0112 5c5 0 8.5 4.2 9.5 7-.4 1.1-1.2 2.3-2.3 3.4M6.2 6.2C4.3 7.4 3.1 9.4 2.5 12c.4 1.1 1.2 2.3 2.3 3.4A10.8 10.8 0 0012 19c1.1 0 2.1-.2 3.1-.5" />
            </>
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7zm9.5 3a3 3 0 100-6 3 3 0 000 6z" />
          )}
        </svg>
      </button>
    </div>
  );
}
