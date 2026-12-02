import * as React from "react";
import { GripVertical } from "lucide-react";
import { cn } from "../../lib/utils";

const TableDragContext = React.createContext(null);

function Table({ className, storageKey, movable = true, ...props }) {
  const [columnOrder, setColumnOrder] = React.useState(() => {
    if (!storageKey) return null;
    try {
      const saved = localStorage.getItem(`table_col_order_${storageKey}`);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [draggedIndex, setDraggedIndex] = React.useState(null);
  const [dragOverIndex, setDragOverIndex] = React.useState(null);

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
        columnOrder,
        draggedIndex,
        setDraggedIndex,
        dragOverIndex,
        setDragOverIndex,
        reorderColumns,
      }}
    >
      <div
        data-slot="table-container"
        className="relative w-full overflow-x-auto"
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom text-sm", className)}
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
      className={cn("[&_tr:last-child]:border-0", className)}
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

  // Flatten children (including React.Fragment and conditional arrays) into valid cells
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

  // Apply saved/dragged column order if cell count matches
  const orderedCells = React.useMemo(() => {
    if (
      !ctx?.movable ||
      !ctx?.columnOrder ||
      ctx.columnOrder.length !== totalCols
    ) {
      return cells.map((cell, idx) =>
        React.cloneElement(cell, {
          "data-col-idx": idx,
          "data-total-cols": totalCols,
        }),
      );
    }

    return ctx.columnOrder.map((originalIdx, visualIdx) =>
      React.cloneElement(cells[originalIdx], {
        "data-col-idx": visualIdx,
        "data-total-cols": totalCols,
      }),
    );
  }, [cells, ctx?.movable, ctx?.columnOrder, totalCols]);

  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",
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
  "data-col-idx": colIdx,
  "data-total-cols": totalCols,
  ...props
}) {
  const ctx = React.useContext(TableDragContext);
  const isMovable = ctx?.movable && typeof colIdx === "number";
  const isDragging = ctx?.draggedIndex === colIdx;
  const isDragOver =
    ctx?.dragOverIndex === colIdx &&
    ctx?.draggedIndex !== null &&
    ctx?.draggedIndex !== colIdx;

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

  return (
    <th
      data-slot="table-head"
      draggable={isMovable}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
      className={cn(
        "text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap select-none transition-colors [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        isMovable && "cursor-grab active:cursor-grabbing group",
        isDragging && "opacity-40 bg-blue-50",
        isDragOver && "border-l-2 border-l-blue-600 bg-blue-50/60",
        className,
      )}
      {...props}
    >
      <div className="inline-flex items-center gap-1">
        {isMovable && (
          <GripVertical className="h-3.5 w-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        )}
        <span>{children}</span>
      </div>
    </th>
  );
}

function TableCell({
  className,
  "data-col-idx": _colIdx,
  "data-total-cols": _totalCols,
  ...props
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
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
