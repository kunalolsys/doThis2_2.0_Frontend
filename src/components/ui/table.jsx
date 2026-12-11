import * as React from "react";
import {
  GripVertical,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pin,
  PinOff,
} from "lucide-react";
import { cn } from "../../lib/utils";

const TableDragContext = React.createContext(null);

function Table({
  className,
  storageKey,
  movable = true,
  stickyActions = true,
  allowPinning = true,
  sortConfig,
  onSort,
  ...props
}) {
  const containerRef = React.useRef(null);
  const headerRefs = React.useRef({});
  const [colWidths, setColWidths] = React.useState({});
  const [actionColIdx, setActionColIdx] = React.useState(null);
  const [scrollState, setScrollState] = React.useState({
    canScrollLeft: false,
    canScrollRight: false,
  });

  // Saved column order
  const [columnOrder, setColumnOrder] = React.useState(() => {
    if (!storageKey) return null;
    try {
      const saved = localStorage.getItem(`table_col_order_${storageKey}`);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Saved user pins: { [originalColIdx]: "left" | "right" | null }
  const [pinnedCols, setPinnedCols] = React.useState(() => {
    if (!storageKey) return {};
    try {
      const saved = localStorage.getItem(`table_col_pins_${storageKey}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Prop-level default pins reported by TableHead: { [originalColIdx]: "left" | "right" }
  const [defaultPins, setDefaultPins] = React.useState({});

  const registerDefaultPin = React.useCallback((origIdx, side) => {
    setDefaultPins((prev) => {
      if (prev[origIdx] === side) return prev;
      const next = { ...prev };
      if (side) next[origIdx] = side;
      else delete next[origIdx];
      return next;
    });
  }, []);

  const registerActionColumn = React.useCallback((origIdx) => {
    setActionColIdx((prev) => (prev === origIdx ? prev : origIdx));
  }, []);

  const togglePinColumn = React.useCallback(
    (origIdx, side) => {
      setPinnedCols((prev) => {
        const current = prev[origIdx] ?? defaultPins[origIdx] ?? null;
        const next = { ...prev };
        if (current === side || side === null) {
          next[origIdx] = null; // explicitly unpinned
        } else {
          next[origIdx] = side;
        }
        if (storageKey) {
          try {
            localStorage.setItem(
              `table_col_pins_${storageKey}`,
              JSON.stringify(next),
            );
          } catch {
            // ignore storage errors
          }
        }
        return next;
      });
    },
    [storageKey, defaultPins],
  );

  // Effective pin state per original column index (shared identically between TableHead & TableCell)
  const getEffectivePin = React.useCallback(
    (origIdx, totalCols, isActionsCol = false) => {
      if (Object.prototype.hasOwnProperty.call(pinnedCols, origIdx)) {
        return pinnedCols[origIdx]; // "left" | "right" | null
      }
      if (defaultPins[origIdx]) {
        return defaultPins[origIdx];
      }
      if (
        stickyActions &&
        (isActionsCol || origIdx === actionColIdx) &&
        origIdx === totalCols - 1 &&
        totalCols > 2
      ) {
        return "right";
      }
      return null;
    },
    [pinnedCols, defaultPins, stickyActions, actionColIdx],
  );

  const [draggedIndex, setDraggedIndex] = React.useState(null);
  const [dragOverIndex, setDragOverIndex] = React.useState(null);

  const updateScrollAndWidths = React.useCallback(() => {
    const el = containerRef.current;
    if (el) {
      setScrollState({
        canScrollLeft: el.scrollLeft > 1,
        canScrollRight: el.scrollWidth - el.clientWidth - el.scrollLeft > 1,
      });
    }

    const nextWidths = {};
    Object.entries(headerRefs.current).forEach(([idx, node]) => {
      if (node) nextWidths[idx] = node.getBoundingClientRect().width;
    });
    setColWidths((prev) => {
      const same =
        Object.keys(nextWidths).length === Object.keys(prev).length &&
        Object.keys(nextWidths).every(
          (k) => Math.abs((prev[k] || 0) - nextWidths[k]) < 0.5,
        );
      return same ? prev : nextWidths;
    });
  }, []);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    updateScrollAndWidths();
    el.addEventListener("scroll", updateScrollAndWidths, { passive: true });
    window.addEventListener("resize", updateScrollAndWidths);

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollAndWidths);
      observer.observe(el);
      if (el.firstElementChild) observer.observe(el.firstElementChild);
    }

    return () => {
      el.removeEventListener("scroll", updateScrollAndWidths);
      window.removeEventListener("resize", updateScrollAndWidths);
      if (observer) observer.disconnect();
    };
  }, [updateScrollAndWidths]);

  const reorderColumns = React.useCallback(
    (fromIdx, toIdx, totalCols) => {
      if (
        fromIdx === null ||
        toIdx === null ||
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0
      ) {
        return;
      }

      setColumnOrder((prev) => {
        const currentOrder =
          prev && prev.length === totalCols
            ? [...prev]
            : Array.from({ length: totalCols }, (_, i) => i);

        const [moved] = currentOrder.splice(fromIdx, 1);
        currentOrder.splice(toIdx, 0, moved);

        if (storageKey) {
          try {
            localStorage.setItem(
              `table_col_order_${storageKey}`,
              JSON.stringify(currentOrder),
            );
          } catch {
            // ignore storage errors
          }
        }
        return currentOrder;
      });
    },
    [storageKey],
  );

  return (
    <TableDragContext.Provider
      value={{
        movable,
        allowPinning,
        stickyActions,
        headerRefs,
        colWidths,
        scrollState,
        columnOrder,
        getEffectivePin,
        registerDefaultPin,
        registerActionColumn,
        togglePinColumn,
        draggedIndex,
        setDraggedIndex,
        dragOverIndex,
        setDragOverIndex,
        reorderColumns,
        sortConfig,
        onSort,
      }}
    >
      <div
        ref={containerRef}
        data-slot="table-container"
        className="relative w-full overflow-x-auto"
      >
        <table
          data-slot="table"
          className={cn(
            "w-full caption-bottom text-sm border-separate border-spacing-0",
            className,
          )}
          {...props}
        />
      </div>
    </TableDragContext.Provider>
  );
}

function TableHeader({ className, ...props }) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child>td]:border-b-0", className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 border-t font-medium [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ className, children, ...props }) {
  const ctx = React.useContext(TableDragContext);

  const cells = React.useMemo(() => {
    const flat = [];
    const collect = (node) => {
      React.Children.forEach(node, (child) => {
        if (!child) return;
        if (child.type === React.Fragment) {
          collect(child.props.children);
        } else if (Array.isArray(child)) {
          collect(child);
        } else if (React.isValidElement(child)) {
          flat.push(child);
        }
      });
    };
    collect(children);
    return flat;
  }, [children]);

  const totalCols = cells.length;

  const orderedCells = React.useMemo(() => {
    // 1. Base user drag order or natural order
    const baseIndices =
      ctx?.movable &&
      ctx?.columnOrder &&
      ctx.columnOrder.length === totalCols
        ? [...ctx.columnOrder]
        : Array.from({ length: totalCols }, (_, i) => i);

    // 2. Partition into Left-Pinned -> Normal -> Right-Pinned
    const leftIndices = [];
    const middleIndices = [];
    const rightIndices = [];

    baseIndices.forEach((origIdx) => {
      const cell = cells[origIdx];
      const isActionsHeader =
        typeof cell?.props?.children === "string" &&
        cell.props.children.trim().toLowerCase() === "actions";
      const pinSide = ctx?.getEffectivePin
        ? ctx.getEffectivePin(origIdx, totalCols, isActionsHeader)
        : null;

      if (pinSide === "left") leftIndices.push(origIdx);
      else if (pinSide === "right") rightIndices.push(origIdx);
      else middleIndices.push(origIdx);
    });

    const finalIndices = [...leftIndices, ...middleIndices, ...rightIndices];

    // 3. Calculate cumulative left & right pixel offsets
    const leftOffsets = {};
    let accLeft = 0;
    leftIndices.forEach((origIdx) => {
      leftOffsets[origIdx] = accLeft;
      accLeft += ctx?.colWidths?.[origIdx] || 0;
    });

    const rightOffsets = {};
    let accRight = 0;
    [...rightIndices].reverse().forEach((origIdx) => {
      rightOffsets[origIdx] = accRight;
      accRight += ctx?.colWidths?.[origIdx] || 0;
    });

    const lastLeftOrigIdx = leftIndices[leftIndices.length - 1];
    const firstRightOrigIdx = rightIndices[0];

    return finalIndices.map((originalIdx, visualIdx) => {
      const pinSide = leftIndices.includes(originalIdx)
        ? "left"
        : rightIndices.includes(originalIdx)
          ? "right"
          : null;

      return React.cloneElement(cells[originalIdx], {
        "data-col-idx": visualIdx,
        "data-orig-idx": originalIdx,
        "data-total-cols": totalCols,
        "data-pin-side": pinSide,
        "data-pin-offset":
          pinSide === "left"
            ? leftOffsets[originalIdx]
            : pinSide === "right"
              ? rightOffsets[originalIdx]
              : undefined,
        "data-is-pin-boundary":
          (pinSide === "left" && originalIdx === lastLeftOrigIdx) ||
          (pinSide === "right" && originalIdx === firstRightOrigIdx),
      });
    });
  }, [cells, ctx, totalCols]);

  return (
    <tr
      data-slot="table-row"
      className={cn(
        "group/row hover:bg-muted/50 data-[state=selected]:bg-muted transition-colors",
        className,
      )}
      {...props}
    >
      {orderedCells}
    </tr>
  );
}

function TableHead({
  className,
  children,
  sortKey,
  pin, // Optional prop: "left" | "right"
  style,
  "data-col-idx": colIdx,
  "data-orig-idx": origIdx,
  "data-total-cols": totalCols,
  "data-pin-side": pinSide,
  "data-pin-offset": pinOffset,
  "data-is-pin-boundary": isPinBoundary,
  ...props
}) {
  const ctx = React.useContext(TableDragContext);

  const isActionHeader =
    typeof children === "string" &&
    children.trim().toLowerCase() === "actions";

  React.useEffect(() => {
    if (typeof origIdx === "number" && ctx?.registerDefaultPin) {
      ctx.registerDefaultPin(origIdx, pin || null);
    }
    if (
      typeof origIdx === "number" &&
      isActionHeader &&
      ctx?.registerActionColumn
    ) {
      ctx.registerActionColumn(origIdx);
    }
  }, [origIdx, pin, isActionHeader, ctx?.registerDefaultPin, ctx?.registerActionColumn]);

  const isPinned = pinSide === "left" || pinSide === "right";
  const isMovable = ctx?.movable && typeof colIdx === "number" && !isPinned;
  const isSortable = Boolean(sortKey && ctx?.onSort);
  const isDragging = ctx?.draggedIndex === colIdx;
  const isDragOver =
    ctx?.dragOverIndex === colIdx &&
    ctx?.draggedIndex !== null &&
    ctx?.draggedIndex !== colIdx;

  const showLeftBoundaryShadow =
    pinSide === "left" && isPinBoundary && ctx?.scrollState?.canScrollLeft;
  const showRightBoundaryShadow =
    pinSide === "right" && isPinBoundary && ctx?.scrollState?.canScrollRight;

  const activeDirection =
    isSortable && ctx?.sortConfig?.key === sortKey
      ? ctx.sortConfig.direction
      : null;

  const handleHeaderClick = () => {
    if (!isSortable) return;
    let nextDirection = "asc";
    if (activeDirection === "asc") nextDirection = "desc";
    else if (activeDirection === "desc") nextDirection = null;

    ctx.onSort(
      nextDirection ? { key: sortKey, direction: nextDirection } : null,
    );
  };

  const handleDragStart = (e) => {
    if (!isMovable) return;
    ctx.setDraggedIndex(colIdx);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(colIdx));
  };

  const handleDragOver = (e) => {
    if (!isMovable) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (ctx.dragOverIndex !== colIdx) {
      ctx.setDragOverIndex(colIdx);
    }
  };

  const handleDrop = (e) => {
    if (!isMovable) return;
    e.preventDefault();
    ctx.reorderColumns(ctx.draggedIndex, colIdx, totalCols);
    ctx.setDraggedIndex(null);
    ctx.setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    if (!isMovable) return;
    ctx.setDraggedIndex(null);
    ctx.setDragOverIndex(null);
  };

  const stickyStyle = {
    ...style,
    ...(pinSide === "left" ? { left: `${pinOffset || 0}px` } : {}),
    ...(pinSide === "right" ? { right: `${pinOffset || 0}px` } : {}),
  };

  return (
    <th
      ref={(node) => {
        if (typeof origIdx === "number" && ctx?.headerRefs) {
          ctx.headerRefs.current[origIdx] = node;
        }
      }}
      data-slot="table-head"
      draggable={isMovable}
      onClick={handleHeaderClick}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
      style={stickyStyle}
      className={cn(
        "relative text-foreground h-11 px-4 py-3 text-left align-middle font-semibold whitespace-nowrap select-none border-b border-gray-200 transition-all duration-200 group [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        (isMovable || isSortable) && "cursor-pointer",
        activeDirection && "text-blue-700 bg-blue-50/40",
        isDragging && "opacity-40 bg-blue-50",
        isDragOver && "border-l-2 border-l-blue-600 bg-blue-50/60",
        isPinned && "sticky z-20 bg-gray-100",
        pinSide === "left" && isPinBoundary && "border-r border-gray-300",
        pinSide === "right" && isPinBoundary && "border-l border-gray-300",
        showLeftBoundaryShadow &&
          "shadow-[10px_0_18px_-4px_rgba(15,23,42,0.16)] after:content-[''] after:absolute after:top-0 after:-right-4 after:w-4 after:h-full after:bg-gradient-to-l after:from-transparent after:to-slate-900/[0.08] after:pointer-events-none",
        showRightBoundaryShadow &&
          "shadow-[-10px_0_18px_-4px_rgba(15,23,42,0.16)] before:content-[''] before:absolute before:top-0 before:-left-4 before:w-4 before:h-full before:bg-gradient-to-r before:from-transparent before:to-slate-900/[0.08] before:pointer-events-none",
        className,
      )}
      {...props}
    >
      {isMovable && (
        <GripVertical className="absolute left-0.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      )}

      <div className="inline-flex items-center justify-start gap-1.5 w-full">
        <span>{children}</span>

        {isSortable && (
          <span className="inline-flex items-center text-gray-400 group-hover:text-blue-600">
            {activeDirection === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-blue-600" />
            ) : activeDirection === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5 text-blue-600" />
            ) : (
              <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
            )}
          </span>
        )}

        {/* Dynamic Pin Controls for ALL Columns (Including Actions) */}
        {ctx?.allowPinning && typeof origIdx === "number" && (
          <span
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "ml-auto inline-flex items-center gap-0.5 transition-opacity",
              isPinned ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            {isPinned ? (
              <>
                {pinSide === "right" && (
                  <button
                    type="button"
                    title="Move pin to left"
                    onClick={() => ctx.togglePinColumn(origIdx, "left")}
                    className="p-0.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600"
                  >
                    <Pin className="h-3 w-3 -rotate-45" />
                  </button>
                )}
                {pinSide === "left" && (
                  <button
                    type="button"
                    title="Move pin to right"
                    onClick={() => ctx.togglePinColumn(origIdx, "right")}
                    className="p-0.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600"
                  >
                    <Pin className="h-3 w-3 rotate-45" />
                  </button>
                )}
                <button
                  type="button"
                  title="Unpin column"
                  onClick={() => ctx.togglePinColumn(origIdx, null)}
                  className="p-0.5 rounded hover:bg-gray-200 text-blue-600"
                >
                  <PinOff className="h-3 w-3" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  title="Pin to left"
                  onClick={() => ctx.togglePinColumn(origIdx, "left")}
                  className="px-1 py-0.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600 text-[10px] font-medium flex items-center"
                >
                  <Pin className="h-3 w-3 -rotate-45" />
                </button>
                <button
                  type="button"
                  title="Pin to right"
                  onClick={() => ctx.togglePinColumn(origIdx, "right")}
                  className="px-1 py-0.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600 text-[10px] font-medium flex items-center"
                >
                  <Pin className="h-3 w-3 rotate-45" />
                </button>
              </>
            )}
          </span>
        )}
      </div>
    </th>
  );
}

function TableCell({
  className,
  style,
  "data-col-idx": _colIdx,
  "data-orig-idx": _origIdx,
  "data-total-cols": _totalCols,
  "data-pin-side": pinSide,
  "data-pin-offset": pinOffset,
  "data-is-pin-boundary": isPinBoundary,
  ...props
}) {
  const ctx = React.useContext(TableDragContext);
  const isPinned = pinSide === "left" || pinSide === "right";

  const showLeftBoundaryShadow =
    pinSide === "left" && isPinBoundary && ctx?.scrollState?.canScrollLeft;
  const showRightBoundaryShadow =
    pinSide === "right" && isPinBoundary && ctx?.scrollState?.canScrollRight;

  const stickyStyle = {
    ...style,
    ...(pinSide === "left" ? { left: `${pinOffset || 0}px` } : {}),
    ...(pinSide === "right" ? { right: `${pinOffset || 0}px` } : {}),
  };

  return (
    <td
      data-slot="table-cell"
      style={stickyStyle}
      className={cn(
        "px-4 py-3 text-left align-middle whitespace-nowrap border-b border-gray-200 transition-shadow duration-200 [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        isPinned && "sticky z-10 bg-white group-hover/row:bg-gray-50",
        pinSide === "left" && isPinBoundary && "border-r border-gray-300",
        pinSide === "right" && isPinBoundary && "border-l border-gray-300",
        showLeftBoundaryShadow &&
          "shadow-[10px_0_18px_-4px_rgba(15,23,42,0.14)] after:content-[''] after:absolute after:top-0 after:-right-4 after:w-4 after:h-full after:bg-gradient-to-l after:from-transparent after:to-slate-900/[0.07] after:pointer-events-none",
        showRightBoundaryShadow &&
          "shadow-[-10px_0_18px_-4px_rgba(15,23,42,0.14)] before:content-[''] before:absolute before:top-0 before:-left-4 before:w-4 before:h-full before:bg-gradient-to-r before:from-transparent before:to-slate-900/[0.07] before:pointer-events-none",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};