// Notificări și confirmări în pagină. Funcțiile pot fi apelate și din afara componentelor React
// (ex. services/api.ts); afișarea o face <FeedbackHost /> din App.tsx.

export type NoticeKind = 'error' | 'success' | 'info';

export interface Notice {
    id: number;
    kind: NoticeKind;
    message: string;
}

export interface ConfirmOptions {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string;
    danger?: boolean;
}

export interface ConfirmRequest extends ConfirmOptions {
    id: number;
    resolve: (accepted: boolean) => void;
}

export interface FeedbackState {
    notices: Notice[];
    confirms: ConfirmRequest[];
}

const NOTICE_MS: Record<NoticeKind, number> = { error: 10000, success: 4000, info: 6000 };
const MAX_NOTICES = 4;

let state: FeedbackState = { notices: [], confirms: [] };
let nextId = 1;
const listeners = new Set<() => void>();

function setState(next: FeedbackState) {
    state = next;
    listeners.forEach((listener) => listener());
}

export function subscribeFeedback(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export const getFeedbackState = (): FeedbackState => state;

export function dismissNotice(id: number) {
    setState({ ...state, notices: state.notices.filter((n) => n.id !== id) });
}

/** Erorile vechi nu mai spun nimic după ce utilizatorul trece la altă acțiune. */
export function clearErrors() {
    if (state.notices.some((n) => n.kind === 'error')) {
        setState({ ...state, notices: state.notices.filter((n) => n.kind !== 'error') });
    }
}

export function notify(message: string, kind: NoticeKind = 'info') {
    const id = nextId++;
    // Același mesaj nu se adună de mai multe ori, doar își reia timpul.
    const others = state.notices.filter((n) => n.message !== message);
    setState({ ...state, notices: [...others, { id, kind, message }].slice(-MAX_NOTICES) });
    setTimeout(() => dismissNotice(id), NOTICE_MS[kind]);
}

export const notifyError = (message: string) => notify(message, 'error');
export const notifySuccess = (message: string) => notify(message, 'success');

export function askConfirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
        setState({ ...state, confirms: [...state.confirms, { ...options, id: nextId++, resolve }] });
    });
}

export function answerConfirm(id: number, accepted: boolean) {
    const request = state.confirms.find((c) => c.id === id);
    if (!request) return;
    setState({ ...state, confirms: state.confirms.filter((c) => c.id !== id) });
    request.resolve(accepted);
}
