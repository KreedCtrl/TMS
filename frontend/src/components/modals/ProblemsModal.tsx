import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { formatDateDdMmYy, formatTimeHhMm } from '../../utils/scheduleShortcuts';

export interface OrderProblemItem {
    id: number;
    category: string;
    description: string;
    status: 'OPEN' | 'RESOLVED';
    createdAt: string;
}

const PROBLEM_CATEGORIES = [
    'Delay / Waiting Time',
    'Shortage / Missing Units',
    'Over / Extra Units',
    'Damaged Cargo',
    'CMR / POD Missing',
    'Customs / Border Hold',
    'Other',
];

interface ProblemsModalProps {
    isOpen: boolean;
    onClose: () => void;
    orderNumber: string;
    problems: OrderProblemItem[];
    onSave: (nextProblems: OrderProblemItem[]) => Promise<void> | void;
}

export function ProblemsModal({ isOpen, onClose, orderNumber, problems, onSave }: ProblemsModalProps) {
    const [category, setCategory] = useState(PROBLEM_CATEGORIES[0]);
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);

    const handleAdd = async () => {
        if (!description.trim()) return;
        const now = new Date();
        const item: OrderProblemItem = {
            id: Date.now(),
            category,
            description: description.trim(),
            status: 'OPEN',
            createdAt: `${formatDateDdMmYy(now)} ${formatTimeHhMm(now)}`,
        };
        setSaving(true);
        try {
            await onSave([item, ...problems]);
            setDescription('');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (id: number) => {
        const next = problems.map((p) =>
            p.id === id ? { ...p, status: p.status === 'OPEN' ? ('RESOLVED' as const) : ('OPEN' as const) } : p
        );
        setSaving(true);
        try {
            await onSave(next);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        setSaving(true);
        try {
            await onSave(problems.filter((p) => p.id !== id));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Order Exceptions & Problems — #${orderNumber}`} size="lg">
            <div className="p-5 flex flex-col gap-5 max-h-[75vh]">
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Report Exception / Cargo Discrepancy
                    </div>
                    <div className="flex gap-3">
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="h-9 px-3 border border-slate-300 rounded text-xs font-bold bg-white w-56"
                        >
                            {PROBLEM_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            placeholder="Describe exception (e.g. 2 damaged pallets noted on CMR box 18)..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                            className="h-9 px-3 border border-slate-300 rounded text-xs flex-1"
                        />
                        <button
                            type="button"
                            disabled={saving || !description.trim()}
                            onClick={handleAdd}
                            className="h-9 px-4 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                        >
                            <Plus size={14} /> Add Issue
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 min-h-[200px]">
                    {problems.length === 0 ? (
                        <div className="py-12 text-center text-sm text-slate-400 italic">
                            No open or historical problems recorded on this order.
                        </div>
                    ) : (
                        problems.map((p) => (
                            <div
                                key={p.id}
                                className={`p-3.5 rounded-lg border flex items-start justify-between gap-4 ${
                                    p.status === 'OPEN'
                                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-75'
                                }`}
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        {p.status === 'OPEN' ? (
                                            <AlertTriangle size={14} className="text-amber-600" />
                                        ) : (
                                            <CheckCircle2 size={14} className="text-emerald-600" />
                                        )}
                                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                            {p.category}
                                        </span>
                                        <span
                                            className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                                p.status === 'OPEN'
                                                    ? 'bg-amber-200/80 text-amber-900'
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            {p.status}
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-400">{p.createdAt}</span>
                                    </div>
                                    <p className="text-xs text-slate-700 dark:text-slate-300">{p.description}</p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleToggleStatus(p.id)}
                                        className="px-2.5 py-1 border border-slate-300 rounded text-[11px] font-bold bg-white hover:bg-slate-50"
                                    >
                                        {p.status === 'OPEN' ? 'Mark Resolved' : 'Reopen'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleDelete(p.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                                        title="Delete entry"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </Modal>
    );
}
