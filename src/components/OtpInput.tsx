import React, { useId, useRef } from 'react';

interface OtpInputProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  autoFocus?: boolean;
  className?: string;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  id,
  label = 'Enter 6 digit OTP',
  value,
  onChange,
  length = 6,
  autoFocus = false,
  className = '',
}) => {
  const generatedId = useId();
  const groupId = id || generatedId;
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const clean = value.replace(/\D/g, '').slice(0, length);

  const setDigit = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      const next = clean.split('');
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    const chars = clean.padEnd(length, ' ').split('');
    for (let i = 0; i < digits.length && index + i < length; i++) {
      chars[index + i] = digits[i];
    }
    const next = chars.join('').replace(/\s/g, '').slice(0, length);
    onChange(next);
    const focusIdx = Math.min(length - 1, index + digits.length);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (clean[index]) {
        const next = clean.split('');
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        const next = clean.split('');
        next[index - 1] = '';
        onChange(next.join(''));
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    inputRefs.current[Math.min(length - 1, pasted.length)]?.focus();
  };

  const slotClass =
    'h-10 w-10 rounded-lg border border-[#EFE9DE]/15 bg-[#161513] text-center text-sm font-semibold text-[#EFE9DE] outline-none transition-all shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.14),inset_0px_-1px_0px_0px_rgba(0,0,0,0.6),0px_2px_4px_0px_rgba(0,0,0,0.3)] focus:border-[#FF4D1C]/70 focus:ring-2 focus:ring-[#FF4D1C]/25';

  const firstGroup = Array.from({ length: Math.min(3, length) }, (_, i) => i);
  const secondGroup = Array.from({ length: Math.max(0, length - 3) }, (_, i) => i + 3);

  return (
    <div className={`max-w-md space-y-2 ${className}`}>
      {label && (
        <div className="text-center">
          <label htmlFor={`${groupId}-0`} className="text-xs font-semibold text-[#EFE9DE]">
            {label}
          </label>
        </div>
      )}

      <div className="flex items-center justify-center gap-2">
        <div className="flex gap-1.5">
          {firstGroup.map((i) => (
            <input
              key={i}
              id={`${groupId}-${i}`}
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={length}
              autoFocus={autoFocus && i === 0}
              value={clean[i] ?? ''}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              aria-label={`Digit ${i + 1}`}
              className={slotClass}
            />
          ))}
        </div>

        {secondGroup.length > 0 && (
          <>
            <span className="text-[#8A847A] text-base select-none" aria-hidden="true">
              —
            </span>
            <div className="flex gap-1.5">
              {secondGroup.map((i) => (
                <input
                  key={i}
                  id={`${groupId}-${i}`}
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={length}
                  value={clean[i] ?? ''}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                  aria-label={`Digit ${i + 1}`}
                  className={slotClass}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OtpInput;
