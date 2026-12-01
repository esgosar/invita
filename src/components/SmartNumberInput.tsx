import React, { useEffect, useRef, useState } from 'react';

interface SmartNumberInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange'
  > {
  value: number;
  onChangeNumber: (nextValue: number) => void;
  allowDecimal?: boolean;
}

export const SmartNumberInput: React.FC<SmartNumberInputProps> = ({
  value,
  onChangeNumber,
  allowDecimal = false,
  onFocus,
  onMouseUp,
  onBlur,
  ...rest
}) => {
  const [draft, setDraft] = useState<string>(() =>
    Number.isFinite(value) ? String(value) : '',
  );
  const isFocusedRef = useRef(false);
  const shouldSelectOnMouseUpRef = useRef(false);

  useEffect(() => {
    if (isFocusedRef.current) return;
    setDraft(Number.isFinite(value) ? String(value) : '');
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      setDraft('');
      onChangeNumber(Number.NaN);
      return;
    }

    if (allowDecimal) {
      const sanitized = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
      const parts = sanitized.split('.');
      const normalized =
        parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : sanitized;
      setDraft(normalized);
      if (normalized === '' || normalized === '.') {
        onChangeNumber(Number.NaN);
      } else {
        const parsed = Number(normalized);
        onChangeNumber(Number.isFinite(parsed) ? parsed : Number.NaN);
      }
      return;
    }

    const digitsOnly = raw.replace(/\D/g, '');
    setDraft(digitsOnly);
    if (digitsOnly === '') {
      onChangeNumber(Number.NaN);
    } else {
      const parsed = Number(digitsOnly);
      onChangeNumber(Number.isFinite(parsed) ? parsed : Number.NaN);
    }
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      value={draft}
      onChange={handleChange}
      onFocus={(e) => {
        isFocusedRef.current = true;
        shouldSelectOnMouseUpRef.current = true;
        e.currentTarget.select();
        onFocus?.(e);
      }}
      onMouseUp={(e) => {
        if (shouldSelectOnMouseUpRef.current) {
          e.preventDefault();
          e.currentTarget.select();
          shouldSelectOnMouseUpRef.current = false;
        }
        onMouseUp?.(e);
      }}
      onBlur={(e) => {
        isFocusedRef.current = false;
        shouldSelectOnMouseUpRef.current = false;
        onBlur?.(e);
      }}
    />
  );
};
