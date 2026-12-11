import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

// Label + input + error message. Use as="textarea" or as="select" (with children) for other controls.
// Password fields automatically get a show/hide toggle.
export default function FormField({ label, id, error, as: Tag = 'input', type = 'text', children, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <Tag
          id={id}
          type={Tag === 'input' ? (isPassword && show ? 'text' : type) : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`input ${isPassword ? 'pr-10' : ''} ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30' : ''}`}
          {...props}
        >
          {children}
        </Tag>
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
          >
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
