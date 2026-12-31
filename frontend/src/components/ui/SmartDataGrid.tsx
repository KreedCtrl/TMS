import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { GripVertical } from 'lucide-react';

export interface SmartColumnDef<T> {
    id: string;
    label: string;
    defaultWidth: number;
    minWidth?: number;
    dataType?: 'text' | 'number';
    sortable?: boolean;
    align?: 'left' | 'right' | 'center';
    sortValue?: (row: T) => string | number;
    render: (row: T) => ReactNode;
}

interface PersistedGridState {
    order: string[];
    widths: Record<string, number>;
}

export interface SmartDataGridHandle {
    resetLayout: () => void;
}

interface SmartDataGridProps<T> {
    storageKey: string;
    caption: string;
    columns: SmartColumnDef<T>[];
    rows: T[];
    getRowKey: (row: T) => string | number;
    selectedKey?: string | number | null;
    isRowHold?: (row: T) => boolean;
    onRowClick?: (row: T) => void;
    onRowDoubleClick?: (row: T) => void;
    emptyMessage?: string;
    defaultSort?: { columnId: string; direction: 'ascending' | 'descending' } | null;
    resetTrigger?: number;
}

const textCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function loadPersistedState<T>(storageKey: string, columns: SmartColumnDef<T>[]): PersistedGridState {
    const defaultOrder = columns.map((c) => c.id);
    const defaultWidths: Record<string, number> = {};
    for (const col of columns) {
        defaultWidths[col.id] = col.defaultWidth;
    }

    try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return { order: defaultOrder, widths: defaultWidths };
        const parsed = JSON.parse(raw) as Partial<PersistedGridState>;
        const validSavedOrder = Array.isArray(parsed.order)
            ? parsed.order.filter((id) => defaultOrder.includes(id))
            : [];
        const missingIds = defaultOrder.filter((id) => !validSavedOrder.includes(id));
        const mergedOrder = [...validSavedOrder, ...missingIds];

        const mergedWidths = { ...defaultWidths };
        if (parsed.widths && typeof parsed.widths === 'object') {
            for (const col of columns) {
                const savedW = parsed.widths[col.id];
                if (typeof savedW === 'number' && Number.isFinite(savedW)) {
                    mergedWidths[col.id] = Math.max(col.minWidth ?? 68, savedW);
                }
            }
        }
        return { order: mergedOrder, widths: mergedWidths };
    } catch {
        return { order: defaultOrder, widths: defaultWidths };
    }
}

export function SmartDataGrid<T>({
    storageKey,
    caption,
    columns,
    rows,
    getRowKey,
    selectedKey,
    isRowHold,
    onRowClick,
    onRowDoubleClick,
    emptyMessage = 'Nicio înregistrare găsită.',
    defaultSort = null,
    resetTrigger = 0,
}: SmartDataGridProps<T>) {
    const captionId = useId();
    const [gridState, setGridState] = useState<PersistedGridState>(() => loadPersistedState(storageKey, columns));
    const [sortState, setSortState] = useState<{ columnId: string; direction: 'ascending' | 'descending' } | null>(
        defaultSort
    );
    const [statusMessage, setStatusMessage] = useState('');
    const [dragOverColId, setDragOverColId] = useState<string | null>(null);
    const draggedColIdRef = useRef<string | null>(null);
    const isResizingRef = useRef(false);

    useEffect(() => {
        if (resetTrigger > 0) {
            try {
                localStorage.removeItem(storageKey);
            } catch {
                // ignore storage restrictions
            }
            const defaultOrder = columns.map((c) => c.id);
            const defaultWidths: Record<string, number> = {};
            for (const col of columns) {
                defaultWidths[col.id] = col.defaultWidth;
            }
            setGridState({ order: defaultOrder, widths: defaultWidths });
            setSortState(defaultSort);
            setStatusMessage('Configurația coloanelor a fost resetată.');
        }
    }, [resetTrigger, storageKey, columns, defaultSort]);

    const persist = useCallback(
        (next: PersistedGridState) => {
            setGridState(next);
            try {
                localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // ignore storage restrictions
            }
        },
        [storageKey]
    );

    const orderedColumns = useMemo(() => {
        const colMap = new Map(columns.map((c) => [c.id, c]));
        return gridState.order.map((id) => colMap.get(id)).filter((c): c is SmartColumnDef<T> => Boolean(c));
    }, [columns, gridState.order]);

    const sortedRows = useMemo(() => {
        if (!sortState) return rows;
        const col = columns.find((c) => c.id === sortState.columnId);
        if (!col || col.sortable === false || !col.sortValue) return rows;

        const factor = sortState.direction === 'ascending' ? 1 : -1;
        const isNumeric = col.dataType === 'number';
        const decorated = rows.map((row) => ({
            row,
            val: col.sortValue!(row),
        }));

        decorated.sort((a, b) => {
            if (isNumeric) {
                const numA = typeof a.val === 'number' ? a.val : Number(a.val) || 0;
                const numB = typeof b.val === 'number' ? b.val : Number(b.val) || 0;
                return factor * (numA - numB);
            }
            return factor * textCollator.compare(String(a.val ?? ''), String(b.val ?? ''));
        });

        return decorated.map((d) => d.row);
    }, [rows, sortState, columns]);

    const handleSortClick = (col: SmartColumnDef<T>) => {
        if (col.sortable === false || !col.sortValue) return;
        const nextDirection: 'ascending' | 'descending' =
            sortState?.columnId === col.id && sortState.direction === 'ascending' ? 'descending' : 'ascending';
        setSortState({ columnId: col.id, direction: nextDirection });
        setStatusMessage(`Sortat după ${col.label}, ${nextDirection}, ${rows.length} rânduri`);
    };

    const handleResizeStart = (e: React.MouseEvent, col: SmartColumnDef<T>) => {
        e.preventDefault();
        e.stopPropagation();
        isResizingRef.current = true;
        const startX = e.clientX;
        const startWidth = gridState.widths[col.id] ?? col.defaultWidth;
        const minW = col.minWidth ?? 68;

        const onMouseMove = (moveEvent: MouseEvent) => {
            const delta = moveEvent.clientX - startX;
            const nextWidth = Math.max(minW, Math.round(startWidth + delta));
            setGridState((prev) => ({
                ...prev,
                widths: { ...prev.widths, [col.id]: nextWidth },
            }));
        };

        const onMouseUp = (upEvent: MouseEvent) => {
            const delta = upEvent.clientX - startX;
            const finalWidth = Math.max(minW, Math.round(startWidth + delta));
            setGridState((prev) => {
                const updated: PersistedGridState = {
                    ...prev,
                    widths: { ...prev.widths, [col.id]: finalWidth },
                };
                try {
                    localStorage.setItem(storageKey, JSON.stringify(updated));
                } catch {
                    // ignore
                }
                return updated;
            });
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            setTimeout(() => {
                isResizingRef.current = false;
            }, 0);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    };

    const handleDragStart = (e: React.DragEvent, colId: string) => {
        if (isResizingRef.current) {
            e.preventDefault();
            return;
        }
        draggedColIdRef.current = colId;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', colId);
    };

    const handleDragOver = (e: React.DragEvent, targetColId: string) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (draggedColIdRef.current && draggedColIdRef.current !== targetColId) {
            setDragOverColId(targetColId);
        }
    };

    const handleDrop = (e: React.DragEvent, targetColId: string) => {
        e.preventDefault();
        setDragOverColId(null);
        const sourceId = draggedColIdRef.current || e.dataTransfer.getData('text/plain');
        draggedColIdRef.current = null;
        if (!sourceId || sourceId === targetColId) return;

        const nextOrder = [...gridState.order];
        const fromIdx = nextOrder.indexOf(sourceId);
        const toIdx = nextOrder.indexOf(targetColId);
        if (fromIdx === -1 || toIdx === -1) return;

        nextOrder.splice(fromIdx, 1);
        nextOrder.splice(toIdx, 0, sourceId);
        persist({ ...gridState, order: nextOrder });
    };

    const totalMinWidth = useMemo(
        () => orderedColumns.reduce((acc, col) => acc + (gridState.widths[col.id] ?? col.defaultWidth), 0),
        [orderedColumns, gridState.widths]
    );

    return (
        <div className="flex flex-col flex-1 min-h-0 relative">
            <div role="status" className="tms-sr-only">
                {statusMessage}
            </div>

            <div
                role="region"
                aria-labelledby={captionId}
                tabIndex={0}
                className="flex-1 overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
            >
                <table
                    className="w-full text-left text-xs border-collapse whitespace-nowrap table-fixed"
                    style={{ minWidth: `${totalMinWidth}px` }}
                >
                    <caption id={captionId} className="tms-sr-only">
                        {caption}
                    </caption>
                    <colgroup>
                        {orderedColumns.map((col) => (
                            <col key={col.id} style={{ width: `${gridState.widths[col.id] ?? col.defaultWidth}px` }} />
                        ))}
                    </colgroup>
                    <thead className="sticky top-0 z-10 bg-slate-100 border-b border-gray-300 shadow-sm select-none">
                        <tr>
                            {orderedColumns.map((col) => {
                                const isSorted = sortState?.columnId === col.id;
                                const canSort = col.sortable !== false && Boolean(col.sortValue);
                                const alignClass =
                                    col.align === 'right'
                                        ? 'justify-end text-right'
                                        : col.align === 'center'
                                          ? 'justify-center text-center'
                                          : 'justify-start text-left';

                                return (
                                    <th
                                        key={col.id}
                                        scope="col"
                                        data-type={col.dataType ?? 'text'}
                                        aria-sort={isSorted ? sortState.direction : undefined}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, col.id)}
                                        onDragOver={(e) => handleDragOver(e, col.id)}
                                        onDragLeave={() => setDragOverColId((prev) => (prev === col.id ? null : prev))}
                                        onDrop={(e) => handleDrop(e, col.id)}
                                        onDragEnd={() => {
                                            draggedColIdRef.current = null;
                                            setDragOverColId(null);
                                        }}
                                        className={`relative border-r border-gray-300/80 last:border-r-0 p-0 font-bold text-slate-700 uppercase tracking-wider text-[11px] transition-colors ${
                                            dragOverColId === col.id ? 'bg-blue-100/80' : ''
                                        }`}
                                    >
                                        <div className="flex items-center min-h-[32px] pr-2">
                                            <span
                                                className="pl-1.5 pr-0.5 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing shrink-0"
                                                title="Trageți pentru a reordona coloana"
                                                aria-hidden="true"
                                            >
                                                <GripVertical size={12} />
                                            </span>
                                            {canSort ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSortClick(col)}
                                                    className={`flex-1 min-h-[30px] px-1.5 py-1 flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-slate-700 hover:text-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500 truncate ${alignClass}`}
                                                >
                                                    <span className="truncate">{col.label}</span>
                                                    <svg
                                                        aria-hidden="true"
                                                        viewBox="0 0 12 12"
                                                        className="w-3 h-3 shrink-0 tms-sort-icon"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M6 9.5V2.5M6 2.5L2.8 5.7M6 2.5L9.2 5.7" />
                                                    </svg>
                                                </button>
                                            ) : (
                                                <span
                                                    className={`flex-1 min-h-[30px] px-1.5 py-1 flex items-center font-bold uppercase tracking-wider text-[11px] text-slate-700 truncate ${alignClass}`}
                                                >
                                                    {col.label}
                                                </span>
                                            )}
                                        </div>

                                        <div
                                            onMouseDown={(e) => handleResizeStart(e, col)}
                                            title="Trageți marginea pentru redimensionare"
                                            aria-hidden="true"
                                            className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-blue-500/60 active:bg-blue-600 z-20"
                                        />
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {sortedRows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={orderedColumns.length}
                                    className="px-4 py-8 text-center text-xs text-gray-500 italic bg-white"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            sortedRows.map((row, idx) => {
                                const rowKey = getRowKey(row);
                                const isSelected = selectedKey !== null && selectedKey !== undefined && rowKey === selectedKey;
                                const hold = isRowHold ? isRowHold(row) : false;
                                const stripeClass = hold
                                    ? 'tms-grid-row-hold'
                                    : idx % 2 === 1
                                      ? 'tms-grid-row-even'
                                      : 'tms-grid-row-odd';

                                return (
                                    <tr
                                        key={rowKey}
                                        aria-selected={isSelected}
                                        onClick={() => onRowClick && onRowClick(row)}
                                        onDoubleClick={() => onRowDoubleClick && onRowDoubleClick(row)}
                                        className={`tms-grid-row cursor-pointer border-b border-gray-200/80 transition-colors ${stripeClass} ${
                                            isSelected ? 'tms-grid-row-selected' : ''
                                        }`}
                                    >
                                        {orderedColumns.map((col, colIdx) => {
                                            const cellAlign =
                                                col.align === 'right'
                                                    ? 'text-right'
                                                    : col.align === 'center'
                                                      ? 'text-center'
                                                      : 'text-left';
                                            return (
                                                <td
                                                    key={col.id}
                                                    className={`border-r border-gray-200/70 last:border-r-0 px-2.5 py-2 truncate ${cellAlign}`}
                                                >
                                                    {colIdx === 0 && isSelected ? (
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <span
                                                                aria-hidden="true"
                                                                className="w-2 h-2 rounded-full bg-blue-600 dark:bg-sky-400 shrink-0 shadow-sm"
                                                            />
                                                            {col.render(row)}
                                                        </span>
                                                    ) : (
                                                        col.render(row)
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
