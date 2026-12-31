import type { ReactNode } from 'react';

interface FieldProps {
    label: string;
    error?: string;
    className?: string;
    children: ReactNode;
}

/** Etichetă, control și mesajul de eroare de sub el. */
export function Field({ label, error, className = '', children }: FieldProps) {
    return (
        <div className={`min-w-0 ${error ? 'tms-invalid' : ''} ${className}`}>
            <span className="block mb-1 text-[11px] font-semibold text-slate-500">{label}</span>
            {children}
            <FieldError message={error} />
        </div>
    );
}

export function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return <p className="mt-1 text-[11px] font-semibold leading-snug text-red-600">{message}</p>;
}
