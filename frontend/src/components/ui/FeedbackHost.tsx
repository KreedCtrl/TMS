import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';
import {
    answerConfirm,
    dismissNotice,
    getFeedbackState,
    subscribeFeedback,
    type ConfirmRequest,
    type NoticeKind,
} from '../../utils/feedback';

const NOTICE_STYLE: Record<NoticeKind, { bar: string; icon: typeof Info; iconClass: string }> = {
    error: { bar: 'border-l-red-600', icon: AlertOctagon, iconClass: 'text-red-600' },
    success: { bar: 'border-l-emerald-600', icon: CheckCircle2, iconClass: 'text-emerald-600' },
    info: { bar: 'border-l-blue-600', icon: Info, iconClass: 'text-blue-600' },
};

export function FeedbackHost() {
    const { notices, confirms } = useSyncExternalStore(subscribeFeedback, getFeedbackState);

    return (
        <>
            <div className="fixed bottom-4 right-4 z-[70] w-[380px] max-w-[calc(100vw-2rem)] space-y-2">
                {notices.map((notice) => {
                    const style = NOTICE_STYLE[notice.kind];
                    const Icon = style.icon;
                    return (
                        <div
                            key={notice.id}
                            role={notice.kind === 'error' ? 'alert' : 'status'}
                            className={`flex items-start gap-2.5 p-3 bg-white border border-gray-300 border-l-4 ${style.bar} rounded-md shadow-lg`}
                        >
                            <Icon size={18} className={`${style.iconClass} shrink-0 mt-px`} />
                            <p className="flex-1 text-[13px] leading-snug text-slate-900 whitespace-pre-line break-words">
                                {notice.message}
                            </p>
                            <button
                                type="button"
                                aria-label="Dismiss notification"
                                onClick={() => dismissNotice(notice.id)}
                                className="text-gray-400 hover:text-slate-900 rounded shrink-0"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
            {confirms[0] && <ConfirmDialog key={confirms[0].id} request={confirms[0]} />}
        </>
    );
}

function ConfirmDialog({ request }: { request: ConfirmRequest }) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog
            ref={ref}
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onCancel={(e) => {
                e.preventDefault();
                answerConfirm(request.id, false);
            }}
            // Escape închide doar confirmarea, nu și fereastra de sub ea.
            onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
            className="m-auto w-[440px] max-w-[calc(100vw-2rem)] bg-white rounded-lg border border-gray-300 shadow-2xl backdrop:bg-black/50"
        >
            <div className="p-5">
                <h2 id="confirm-title" className="text-base font-bold text-slate-900">
                    {request.title}
                </h2>
                <p id="confirm-message" className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                    {request.message}
                </p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 bg-gray-50 border-t border-gray-200">
                <button
                    type="button"
                    autoFocus
                    onClick={() => answerConfirm(request.id, false)}
                    className="h-9 px-4 text-xs font-bold rounded-md border border-gray-300 bg-white text-slate-800 hover:bg-gray-100"
                >
                    {request.cancelLabel ?? 'Cancel'}
                </button>
                <button
                    type="button"
                    onClick={() => answerConfirm(request.id, true)}
                    className={`h-9 px-4 text-xs font-bold rounded-md text-white ${
                        request.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                >
                    {request.confirmLabel}
                </button>
            </div>
        </dialog>
    );
}
