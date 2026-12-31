import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeChoice = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
    choice: ThemeChoice;
    resolved: ResolvedTheme;
    systemTheme: ResolvedTheme;
    setChoice: (next: ThemeChoice) => void;
    toggleQuickTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'color-scheme';

function getSystemTheme(): ResolvedTheme {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredChoice(): ThemeChoice {
    try {
        const val = localStorage.getItem(STORAGE_KEY);
        if (val === 'light' || val === 'dark') return val;
    } catch {
        // ignore storage errors
    }
    return 'system';
}

function applySchemeToDom(choice: ThemeChoice, systemTheme: ResolvedTheme) {
    const resolved: ResolvedTheme = choice === 'system' ? systemTheme : choice;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.setAttribute('content', choice === 'system' ? 'light dark' : choice);
    }
    document.documentElement.classList.toggle('dark', resolved === 'dark');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [choice, setChoiceState] = useState<ThemeChoice>(readStoredChoice);
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

    const resolved: ResolvedTheme = choice === 'system' ? systemTheme : choice;

    useEffect(() => {
        applySchemeToDom(choice, systemTheme);
    }, [choice, systemTheme]);

    useEffect(() => {
        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        const onSystemChange = (e: MediaQueryListEvent) => {
            setSystemTheme(e.matches ? 'dark' : 'light');
        };
        mql.addEventListener('change', onSystemChange);

        const onStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                const next: ThemeChoice =
                    e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
                setChoiceState(next);
            }
        };
        window.addEventListener('storage', onStorage);

        return () => {
            mql.removeEventListener('change', onSystemChange);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const setChoice = (next: ThemeChoice) => {
        try {
            if (next === 'system') {
                localStorage.removeItem(STORAGE_KEY);
            } else {
                localStorage.setItem(STORAGE_KEY, next);
            }
        } catch {
            // ignore storage errors
        }
        setChoiceState(next);
    };

    const toggleQuickTheme = () => {
        // Target is the opposite of what is currently rendered; remove stored value if matching OS default
        const target: ResolvedTheme = resolved === 'dark' ? 'light' : 'dark';
        if (target === systemTheme) {
            setChoice('system');
        } else {
            setChoice(target);
        }
    };

    return (
        <ThemeContext.Provider value={{ choice, resolved, systemTheme, setChoice, toggleQuickTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}
