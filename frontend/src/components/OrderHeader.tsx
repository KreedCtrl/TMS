import {
    AlertOctagon, User, Building2,
    Timer, Truck, CheckCircle2, Ban, XCircle, FileText, DollarSign,
    Calendar, UserPlus,
} from 'lucide-react';

import { FieldError } from './ui/Field';
import type { IssueMap } from '../utils/orderValidation';

interface OrderHeaderProps {
    mode: string;
    data: any;
    setData: (field: string, value: any) => void;
    onToggleHold: () => void;
    onOpenCustomer?: () => void;
    onOpenDispatch?: () => void;
    isRefDuplicate?: boolean;
    issues: IssueMap;
}

const INVOICE_STATUS_OPTIONS = [
    { value: 'UNBILLABLE', label: 'Unbillable' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SENT', label: 'Sent' },
    { value: 'PARTIAL', label: 'Partial' },
    { value: 'INVOICED', label: 'Invoiced' },
    { value: 'PAID', label: 'Paid' },
    { value: 'OVERDUE', label: 'Overdue' },
    { value: 'CLAIM', label: 'Claim' },
    { value: 'REJECTED', label: 'Rejected' },
];

export function OrderHeader({
    mode,
    data,
    setData,
    onToggleHold,
    onOpenCustomer,
    onOpenDispatch,
    isRefDuplicate,
    issues,
}: OrderHeaderProps) {
    const isEditing = mode === 'EDIT' || mode === 'CREATE';
    const isSearchMode = mode === 'SEARCH';
    // Se facturează doar comenzile livrate; o valoare veche greșită poate fi încă readusă la UNBILLABLE.
    const canEditInvoice =
        mode === 'EDIT' && (data?.status === 'DELIVERED' || (data?.invoiceStatus || 'UNBILLABLE') !== 'UNBILLABLE');

    const labelClass = 'block text-[11px] text-[#5e6c84] font-bold uppercase tracking-wider mb-1';
    const baseInput =
        'h-9 px-2 border rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none transition-colors w-full';
    const inputClass = `${baseInput} border-gray-400 bg-white disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300`;
    const searchInputClass = `${baseInput} ${
        isSearchMode ? 'bg-white border-gray-400' : 'bg-[#f0f2f5] border-gray-300 text-gray-700'
    }`;
    const innerBtnClass =
        'absolute right-1 top-1 bottom-1 aspect-square flex items-center justify-center bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 text-[#0052cc] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
    const holdReasonClass = `${baseInput} ${
        data?.isHold
            ? 'border-red-500 bg-red-50 text-red-600 disabled:text-red-600 disabled:border-red-500 disabled:bg-red-50 font-bold'
            : 'border-gray-400 disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300'
    }`;

    const getStatusIcon = (status: string) => {
        if (!status) return null;
        switch (status) {
            case 'AVAILABLE':
            case 'PREASSIGNED':
                return <Timer size={14} />;
            case 'IN PROGRESS':
            case 'TONU':
                return <Truck size={14} />;
            case 'DELIVERED':
                return <CheckCircle2 size={14} />;
            case 'VOID':
                return <Ban size={14} />;
            default:
                return <Timer size={14} />;
        }
    };

    const getInvoiceIcon = (status: string) => {
        if (!status) return null;
        switch (status) {
            case 'UNBILLABLE':
            case 'OVERDUE':
                return <XCircle size={14} />;
            case 'PARTIAL':
            case 'PAID':
                return <DollarSign size={14} />;
            case 'CLAIM':
                return <AlertOctagon size={14} />;
            case 'REJECTED':
                return <Ban size={14} />;
            default:
                return <FileText size={14} />;
        }
    };

    return (
        <div className="bg-[#f4f5f7] border-b border-gray-300 px-6 py-4 shrink-0 z-10">
            <div className="flex gap-6 w-full">
                <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
                    <div>
                        <label className={labelClass}>Order #</label>
                        <input
                            type="text"
                            value={data?.orderNumber === 'NEW' ? '' : data?.orderNumber || ''}
                            placeholder={mode === 'CREATE' ? 'Auto-generated (NEW)' : isSearchMode ? 'e.g. 000012 or *12*' : ''}
                            readOnly={!isSearchMode}
                            onChange={(e) => setData('orderNumber', e.target.value)}
                            className={searchInputClass}
                        />
                    </div>
                    <div className={issues.refNumber ? 'tms-invalid' : undefined}>
                        <label className={labelClass}>Customer Order (Ref) *</label>
                        <div className="relative w-full">
                            <input
                                data-field="refNumber"
                                type="text"
                                value={data?.refNumber || ''}
                                onChange={(e) => setData('refNumber', e.target.value)}
                                disabled={mode === 'VIEW'}
                                placeholder={isSearchMode ? 'Filter reference...' : 'Customer PO / Ref #'}
                                className={`${inputClass} ${isRefDuplicate ? 'border-red-500 bg-red-50 text-red-600 pr-8' : ''}`}
                            />
                            {!!isRefDuplicate && (
                                <span title="Warning: Duplicate Customer Reference detected!">
                                    <AlertOctagon size={16} className="absolute right-2 top-2.5 text-red-600 animate-pulse" />
                                </span>
                            )}
                        </div>
                        <FieldError message={issues.refNumber} />
                    </div>
                </div>

                <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
                    <div className={issues.dispatcher ? 'tms-invalid' : undefined}>
                        <label className={labelClass}>Dispatch *</label>
                        <div className="relative w-full">
                            <input
                                data-field="dispatcher"
                                type="text"
                                value={data?.dispatcher || ''}
                                readOnly
                                onClick={() => (isEditing || isSearchMode) && onOpenDispatch && onOpenDispatch()}
                                disabled={mode === 'VIEW'}
                                className={`${inputClass} pr-10 ${
                                    isEditing || isSearchMode ? 'cursor-pointer hover:bg-gray-50' : ''
                                }`}
                                placeholder={isEditing || isSearchMode ? 'Select dispatcher...' : ''}
                            />
                            <button
                                type="button"
                                disabled={mode === 'VIEW'}
                                className={innerBtnClass}
                                onClick={() => onOpenDispatch && onOpenDispatch()}
                            >
                                <User size={16} strokeWidth={2.5} />
                            </button>
                        </div>
                        <FieldError message={issues.dispatcher} />
                    </div>

                    <div className={issues.customer ? 'tms-invalid' : undefined}>
                        <label className={labelClass}>Customer *</label>
                        <div className="relative w-full">
                            <input
                                data-field="customer"
                                type="text"
                                value={data?.customer || ''}
                                readOnly
                                onClick={() => (isEditing || isSearchMode) && onOpenCustomer && onOpenCustomer()}
                                disabled={mode === 'VIEW'}
                                className={`${inputClass} pr-10 ${
                                    isEditing || isSearchMode ? 'cursor-pointer hover:bg-gray-50' : ''
                                }`}
                                placeholder={isEditing || isSearchMode ? 'Select customer...' : ''}
                            />
                            <button
                                type="button"
                                disabled={mode === 'VIEW'}
                                className={innerBtnClass}
                                onClick={() => onOpenCustomer && onOpenCustomer()}
                            >
                                <Building2 size={16} strokeWidth={2.5} />
                            </button>
                        </div>
                        <FieldError message={issues.customer} />
                    </div>
                </div>

                <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
                    <div>
                        <label className={labelClass}>Added By</label>
                        <div className="relative">
                            {isSearchMode ? (
                                <input
                                    type="text"
                                    className={inputClass}
                                    placeholder="Search user..."
                                    value={data?.addedBy || ''}
                                    onChange={(e) => setData('addedBy', e.target.value)}
                                />
                            ) : (
                                <input
                                    type="text"
                                    className={searchInputClass}
                                    value={data?.addedBy || ''}
                                    readOnly
                                />
                            )}
                            {!isSearchMode && <UserPlus size={14} className="absolute right-2 top-2.5 text-gray-400" />}
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>{isSearchMode ? 'Added Date' : 'Added At'}</label>
                        <div className="relative">
                            {isSearchMode ? (
                                <input
                                    type="date"
                                    className={inputClass}
                                    value={data?.searchAddedDate || ''}
                                    onChange={(e) => setData('searchAddedDate', e.target.value)}
                                />
                            ) : (
                                <input
                                    type="text"
                                    className={searchInputClass}
                                    value={data?.addedAtDisplay || ''}
                                    readOnly
                                />
                            )}
                            {!isSearchMode && <Calendar size={14} className="absolute right-2 top-2.5 text-gray-400" />}
                        </div>
                    </div>
                </div>

                <div className="flex-1 flex flex-col justify-between border-r border-gray-300 pr-6">
                    <div>
                        <label className={labelClass}>Load Status</label>
                        {isSearchMode ? (
                            <select
                                className={inputClass}
                                value={data?.status || ''}
                                onChange={(e) => setData('status', e.target.value)}
                            >
                                <option value="">Any Status</option>
                                <option value="AVAILABLE">Available</option>
                                <option value="PREASSIGNED">Preassigned</option>
                                <option value="IN PROGRESS">In Progress</option>
                                <option value="DELIVERED">Delivered</option>
                                <option value="TONU">TONU</option>
                                <option value="VOID">Void</option>
                            </select>
                        ) : (
                            <div
                                className={`h-9 px-3 max-w-[160px] flex items-center justify-center gap-2 text-xs font-bold rounded-[3px] border ${
                                    data?.status === 'VOID'
                                        ? 'bg-red-100 text-red-700 border-red-300'
                                        : data?.status === 'DELIVERED'
                                          ? 'bg-green-100 text-green-800 border-green-300'
                                          : 'bg-blue-50 text-[#0052cc] border-blue-300'
                                }`}
                            >
                                {getStatusIcon(data?.status)}
                                {data?.status || 'N/A'}
                            </div>
                        )}
                    </div>
                    <div>
                        <label className={labelClass}>Invoice Status</label>
                        {isSearchMode || canEditInvoice ? (
                            <select
                                className={inputClass}
                                value={data?.invoiceStatus || ''}
                                onChange={(e) => setData('invoiceStatus', e.target.value)}
                            >
                                {isSearchMode && <option value="">Any Status</option>}
                                {INVOICE_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <div className="h-9 px-3 max-w-[160px] flex items-center justify-center gap-2 text-xs font-bold text-gray-700 bg-white rounded-[3px] border border-gray-400">
                                {getInvoiceIcon(data?.invoiceStatus)}
                                {data?.invoiceStatus || 'N/A'}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex-1 flex flex-col gap-4">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label
                                className={`${labelClass} ${isEditing ? 'cursor-pointer' : ''}`}
                                onClick={() => isEditing && onToggleHold()}
                            >
                                Hold Status
                            </label>
                            <div className="h-9 flex items-center">
                                <div className="flex items-center gap-2">
                                    <div
                                        className={`w-10 h-5 rounded-full relative transition-colors border ${
                                            data?.isHold ? 'bg-red-600 border-red-700' : 'bg-gray-300 border-gray-400'
                                        } ${!isEditing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                        onClick={() => isEditing && onToggleHold()}
                                    >
                                        <div
                                            className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-transform ${
                                                data?.isHold ? 'translate-x-5' : ''
                                            }`}
                                        />
                                    </div>
                                    <span className={`text-xs font-bold ${data?.isHold ? 'text-red-600' : 'text-gray-400'}`}>
                                        {data?.isHold ? 'ON' : 'OFF'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1">
                            <label className={labelClass}>Hold By</label>
                            <input
                                type="text"
                                value={data?.isHold ? data?.holdBy || 'Admin' : ''}
                                disabled
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className={issues.holdReason ? 'tms-invalid' : undefined}>
                        <label className={labelClass}>Hold Reason {data?.isHold ? '*' : ''}</label>
                        <input
                                data-field="holdReason"
                            type="text"
                            placeholder={data?.isHold ? 'Mandatory hold reason...' : ''}
                            value={data?.holdReason || ''}
                            onChange={(e) => setData('holdReason', e.target.value)}
                            disabled={!isEditing || !data?.isHold}
                            className={holdReasonClass}
                        />
                        <FieldError message={issues.holdReason} />
                    </div>
                </div>
            </div>
        </div>
    );
}
