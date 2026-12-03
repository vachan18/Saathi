import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from 'react';
import { cn } from '@/utils/cn';

interface BaseFieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly surface?: 'light' | 'dark';
}

export interface TextFieldProps
  extends BaseFieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {}

export function TextField({
  label,
  hint,
  error,
  surface = 'light',
  className,
  required,
  ...props
}: TextFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const isDark = surface === 'dark' || Boolean(className?.includes('bg-navy'));

  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className={cn(
          'block text-sm font-semibold',
          isDark ? 'text-white/90' : 'text-navy'
        )}
      >
        {label}
        {required ? (
          <span className="ml-1 text-emergency-red" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-11 w-full rounded-[var(--radius-md)] border px-3.5 py-2 text-[15px] transition-[border-color,box-shadow,background-color] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] disabled:cursor-not-allowed disabled:opacity-60',
          isDark
            ? 'bg-navy text-white placeholder:text-secondary'
            : 'bg-white text-navy placeholder:text-secondary',
          error
            ? 'border-emergency-red focus-visible:outline-emergency-red'
            : isDark
              ? 'border-navy-border'
              : 'border-border-light',
          className
        )}
        {...props}
      />
      {hint && !error ? (
        <p
          id={hintId}
          className={cn(
            'text-[13px]',
            isDark ? 'text-secondary' : 'text-secondary-accessible'
          )}
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="animate-saathi-fade-up text-[13px] font-medium text-emergency-red-hover"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectFieldProps
  extends BaseFieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  readonly options: readonly SelectOption[];
}

export function SelectField({
  label,
  hint,
  error,
  surface = 'light',
  options,
  className,
  required,
  ...props
}: SelectFieldProps) {
  const selectId = useId();
  const hintId = useId();
  const errorId = useId();
  const isDark = surface === 'dark' || Boolean(className?.includes('bg-navy'));

  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={selectId}
        className={cn(
          'block text-sm font-semibold',
          isDark ? 'text-white/90' : 'text-navy'
        )}
      >
        {label}
      </label>
      <select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-11 w-full rounded-[var(--radius-md)] border px-3.5 py-2 text-[15px] transition-[border-color,box-shadow,background-color] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] disabled:cursor-not-allowed disabled:opacity-60',
          isDark ? 'bg-navy text-white' : 'bg-white text-navy',
          error
            ? 'border-emergency-red'
            : isDark
              ? 'border-navy-border'
              : 'border-border-light',
          className
        )}
        {...props}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className={isDark ? 'bg-navy text-white' : undefined}
          >
            {option.label}
          </option>
        ))}
      </select>
      {hint && !error ? (
        <p
          id={hintId}
          className={cn(
            'text-[13px]',
            isDark ? 'text-secondary' : 'text-secondary-accessible'
          )}
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="animate-saathi-fade-up text-[13px] font-medium text-emergency-red-hover"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface SwitchFieldProps {
  readonly label: string;
  readonly description?: string;
  readonly checked: boolean;
  readonly onCheckedChange: (nextValue: boolean) => void;
}

export function SwitchField({
  label,
  description,
  checked,
  onCheckedChange,
}: SwitchFieldProps) {
  const labelId = useId();
  const descId = useId();

  return (
    <div className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-border-light bg-white p-4">
      <div>
        <span id={labelId} className="block text-sm font-semibold text-navy">
          {label}
        </span>
        {description ? (
          <span
            id={descId}
            className="mt-0.5 block text-[13px] text-secondary-accessible"
          >
            {description}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        onClick={() => {
          onCheckedChange(!checked);
        }}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]',
          checked ? 'bg-success-green' : 'bg-secondary/50'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );
}
