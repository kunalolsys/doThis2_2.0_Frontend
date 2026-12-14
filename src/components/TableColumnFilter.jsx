import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { SlidersHorizontal, Plus, X, RotateCcw, Check } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

const OPERATORS_BY_TYPE = {
  text: [
    { value: "contains", label: "Contains" },
    { value: "equals", label: "Equals" },
    { value: "startsWith", label: "Starts with" },
  ],
  select: [
    { value: "equals", label: "Is" },
    { value: "notEquals", label: "Is not" },
  ],
  date: [
    { value: "on", label: "On date" },
    { value: "before", label: "Before" },
    { value: "after", label: "After" },
  ],
};

const getDefaultOperator = (type) => {
  if (type === "select") return "equals";
  if (type === "date") return "on";
  return "contains";
};

const TableColumnFilter = ({
  columns = [],
  activeFilters = [],
  onApplyFilters,
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 620 });

  const createEmptyRow = useCallback(() => {
    const firstCol = columns[0] || { key: "", label: "", type: "text" };
    return {
      id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      key: firstCol.key,
      operator: getDefaultOperator(firstCol.type),
      value: "",
    };
  }, [columns]);

  const [draftRows, setDraftRows] = useState(() =>
    activeFilters.length > 0
      ? activeFilters.map((f) => ({
          id: f.id,
          key: f.key,
          operator: f.operator,
          value: f.value,
        }))
      : [createEmptyRow()],
  );

  const updatePanelPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const panelWidth = Math.min(620, window.innerWidth - 24);
    const left = Math.min(
      Math.max(12, rect.left),
      window.innerWidth - panelWidth - 12,
    );
    const estimatedHeight = 360;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < estimatedHeight && rect.top > estimatedHeight
        ? Math.max(12, rect.top - estimatedHeight - 8)
        : rect.bottom + 8;

    setCoords({ top, left, width: panelWidth });
  }, []);

  useEffect(() => {
    if (!open) return;

    setDraftRows(
      activeFilters.length > 0
        ? activeFilters.map((f) => ({
            id: f.id,
            key: f.key,
            operator: f.operator,
            value: f.value,
          }))
        : [createEmptyRow()],
    );

    updatePanelPosition();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, activeFilters, createEmptyRow, updatePanelPosition]);

  const updateRow = (rowId, patch) => {
    setDraftRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const updated = { ...row, ...patch };
        if (patch.key && patch.key !== row.key) {
          const col = columns.find((c) => c.key === patch.key);
          updated.operator = getDefaultOperator(col?.type);
          updated.value = "";
        }
        return updated;
      }),
    );
  };

  const addRow = () => {
    const usedKeys = new Set(draftRows.map((r) => r.key));
    const nextCol =
      columns.find((c) => !usedKeys.has(c.key)) || columns[0] || {};
    setDraftRows((prev) => [
      ...prev,
      {
        id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        key: nextCol.key || "",
        operator: getDefaultOperator(nextCol.type),
        value: "",
      },
    ]);
  };

  const removeRow = (rowId) => {
    setDraftRows((prev) => {
      const next = prev.filter((r) => r.id !== rowId);
      return next.length > 0 ? next : [createEmptyRow()];
    });
  };

  const handleApply = () => {
    const validFilters = draftRows
      .filter((r) => r.key && String(r.value).trim() !== "")
      .map((r) => {
        const col = columns.find((c) => c.key === r.key) || {};
        const displayVal =
          col.type === "select"
            ? col.options?.find((o) => o.value === r.value)?.label || r.value
            : r.value;

        return {
          id: r.id,
          key: r.key,
          label: col.label || r.key,
          type: col.type || "text",
          operator: r.operator,
          value: String(r.value).trim(),
          displayValue: displayVal,
        };
      });

    onApplyFilters(validFilters);
    setOpen(false);
  };

  const handleResetAll = () => {
    setDraftRows([createEmptyRow()]);
    onApplyFilters([]);
    setOpen(false);
  };

  const handleRemoveChip = (key) => {
    onApplyFilters(activeFilters.filter((f) => f.key !== key));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Trigger Button */}
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 px-3.5 rounded-lg gap-2 cursor-pointer transition-all shadow-2xs ${
          open || activeFilters.length > 0
            ? "bg-blue-50/80 border-blue-300 text-blue-700 hover:bg-blue-50"
            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
        <span className="font-medium text-sm">Column Filter</span>
        {activeFilters.length > 0 && (
          <Badge className="ml-0.5 bg-blue-600 text-white px-1.5 py-0 text-[11px] rounded-full">
            {activeFilters.length}
          </Badge>
        )}
      </Button>

      {/* Active Filter Chips */}
      {activeFilters.map((f) => (
        <Badge
          key={f.id}
          variant="secondary"
          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-700 border border-slate-200 text-xs rounded-lg shadow-2xs"
        >
          <span className="font-semibold text-slate-800">{f.label}</span>
          <span className="text-slate-400">{f.operator}</span>
          <span className="font-medium text-blue-700">{f.displayValue}</span>
          <button
            type="button"
            onClick={() => handleRemoveChip(f.key)}
            className="text-slate-400 hover:text-red-600 ml-1 cursor-pointer transition-colors"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {/* Portal Filter Panel */}
      {open &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 1100,
            }}
            className="rounded-xl border border-slate-200 bg-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50/70 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 leading-tight">
                    Filter Table Columns
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Select column, condition, and value to filter records
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Rows */}
            <div className="p-4 space-y-2.5 max-h-[230px] overflow-y-auto">
              {draftRows.map((row) => {
                const col =
                  columns.find((c) => c.key === row.key) || columns[0] || {};
                const colType = col.type || "text";
                const operators =
                  OPERATORS_BY_TYPE[colType] || OPERATORS_BY_TYPE.text;

                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50/60 p-2 rounded-lg border border-slate-200/70"
                  >
                    {/* Column Select */}
                    <div className="col-span-4">
                      <Select
                        value={row.key}
                        onValueChange={(val) => updateRow(row.id, { key: val })}
                      >
                        <SelectTrigger className="w-full h-8.5 bg-white border-slate-200 text-xs font-medium text-slate-700 rounded-md">
                          <SelectValue placeholder="Column" />
                        </SelectTrigger>
                        <SelectContent className="z-[9999]">
                          {columns.map((c) => (
                            <SelectItem
                              key={c.key}
                              value={c.key}
                              className="text-xs"
                            >
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Operator Select */}
                    <div className="col-span-3">
                      <Select
                        value={row.operator}
                        onValueChange={(val) =>
                          updateRow(row.id, { operator: val })
                        }
                      >
                        <SelectTrigger className="w-full h-8.5 bg-white border-slate-200 text-xs text-slate-600 rounded-md">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="z-[9999]">
                          {operators.map((op) => (
                            <SelectItem
                              key={op.value}
                              value={op.value}
                              className="text-xs"
                            >
                              {op.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Value Input */}
                    <div className="col-span-4">
                      {colType === "select" ? (
                        <Select
                          value={row.value}
                          onValueChange={(val) =>
                            updateRow(row.id, { value: val })
                          }
                        >
                          <SelectTrigger className="w-full h-8.5 bg-white border-slate-200 text-xs text-slate-700 rounded-md">
                            <SelectValue placeholder={`Select ${col.label}`} />
                          </SelectTrigger>
                          <SelectContent className="z-[9999]">
                            {(col.options || []).map((opt) => (
                              <SelectItem
                                key={opt.value}
                                value={opt.value}
                                className="text-xs"
                              >
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : colType === "date" ? (
                        <Input
                          type="date"
                          className="h-8.5 bg-white border-slate-200 text-xs text-slate-700 rounded-md"
                          value={row.value}
                          onChange={(e) =>
                            updateRow(row.id, { value: e.target.value })
                          }
                        />
                      ) : (
                        <Input
                          placeholder={`Enter ${col.label}...`}
                          className="h-8.5 bg-white border-slate-200 text-xs text-slate-700 rounded-md"
                          value={row.value}
                          onChange={(e) =>
                            updateRow(row.id, { value: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleApply();
                          }}
                        />
                      )}
                    </div>

                    {/* Remove Row */}
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer transition-colors"
                        title="Remove condition"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50/70 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={addRow}
                className="h-8 px-2.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 text-xs font-medium gap-1.5 rounded-lg cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Condition
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetAll}
                  className="h-8 px-3 text-xs font-medium text-slate-600 border-slate-200 hover:bg-slate-100 gap-1.5 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleApply}
                  className="h-8 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium gap-1.5 rounded-lg shadow-2xs cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" /> Apply Filters
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default TableColumnFilter;
