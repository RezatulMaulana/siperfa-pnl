"use client";

import { useState, type ChangeEvent, type FocusEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

type AuthTextFieldProps = {
  autoComplete: string;
  disabled: boolean;
  error?: string;
  hint?: string;
  id: string;
  inputMode?: "email";
  label: string;
  maxLength?: number;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  pattern?: string;
  placeholder: string;
  required?: boolean;
  type: "email" | "text";
  value: string;
};

export function AuthTextField({
  autoComplete,
  disabled,
  error,
  hint,
  id,
  inputMode,
  label,
  maxLength,
  onBlur,
  onChange,
  pattern,
  placeholder,
  required = true,
  type,
  value,
}: AuthTextFieldProps) {
  const describedBy = [
    hint ? `${id}-hint` : "",
    error ? `${id}-error` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        {label}
      </label>
      <div className="auth-input-wrap">
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? true : undefined}
          autoComplete={autoComplete}
          className="auth-input"
          disabled={disabled}
          id={id}
          inputMode={inputMode}
          maxLength={maxLength}
          onBlur={onBlur}
          onChange={onChange}
          pattern={pattern}
          placeholder={placeholder}
          required={required}
          type={type}
          value={value}
        />
      </div>
      {hint ? (
        <p
          className="auth-field-message auth-field-message--hint"
          id={`${id}-hint`}
        >
          {hint}
        </p>
      ) : null}
      <p
        aria-atomic="true"
        className="auth-field-message auth-field-message--error"
        id={`${id}-error`}
        role="alert"
      >
        {error}
      </p>
    </div>
  );
}

type AuthPasswordFieldProps = {
  autoComplete: string;
  disabled: boolean;
  error?: string;
  hint?: string;
  id: string;
  label: string;
  maxLength?: number;
  minLength?: number;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  value: string;
};

export function AuthPasswordField({
  autoComplete,
  disabled,
  error,
  hint,
  id,
  label,
  maxLength,
  minLength,
  onBlur,
  onChange,
  placeholder,
  value,
}: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const describedBy = [
    hint ? `${id}-hint` : "",
    error ? `${id}-error` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        {label}
      </label>
      <div className="auth-input-wrap auth-password-field">
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? true : undefined}
          autoComplete={autoComplete}
          className="auth-input"
          disabled={disabled}
          id={id}
          maxLength={maxLength}
          minLength={minLength}
          onBlur={onBlur}
          onChange={onChange}
          placeholder={placeholder}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          className="auth-password-toggle"
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden="true" size={18} />
          ) : (
            <Eye aria-hidden="true" size={18} />
          )}
        </button>
      </div>
      {hint ? (
        <p
          className="auth-field-message auth-field-message--hint"
          id={`${id}-hint`}
        >
          {hint}
        </p>
      ) : null}
      <p
        aria-atomic="true"
        className="auth-field-message auth-field-message--error"
        id={`${id}-error`}
        role="alert"
      >
        {error}
      </p>
    </div>
  );
}

type AuthSubmitButtonProps = {
  isLoading: boolean;
  label: string;
  loadingLabel: string;
};

export function AuthSubmitButton({
  isLoading,
  label,
  loadingLabel,
}: AuthSubmitButtonProps) {
  return (
    <button
      aria-busy={isLoading}
      className="auth-submit"
      disabled={isLoading}
      type="submit"
    >
      {isLoading ? (
        <LoaderCircle
          aria-hidden="true"
          className="auth-submit__spinner"
          size={18}
        />
      ) : null}
      <span aria-live="polite">{isLoading ? loadingLabel : label}</span>
    </button>
  );
}
