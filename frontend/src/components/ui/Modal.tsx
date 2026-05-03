import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
    if (!isOpen) return null;

    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-4xl'
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className={`bg-white rounded-lg shadow-2xl w-full ${sizeClasses[size]} flex flex-col max-h-[90vh]`}>
                <div className="flex justify-between items-center p-3 border-b border-gray-200 bg-[#f4f5f7] rounded-t-lg shrink-0">
                    <h3 className="text-sm font-bold text-[#172b4d] uppercase tracking-wide">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1 rounded transition-colors">
                        <X size={18} />
                    </button>
                </div>
                <div className="p-0 overflow-hidden flex flex-col flex-1">
                    {children}
                </div>
            </div>
        </div>
    );
}