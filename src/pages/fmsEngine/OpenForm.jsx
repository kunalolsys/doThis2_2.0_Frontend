import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Plus,
  Trash2,
  GripVertical,
  Eye,
  Settings2,
  Zap,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  FileText,
  Type,
  Hash,
  Mail,
  Phone,
  Link,
  Calendar,
  List,
  CheckSquare,
  AlignLeft,
  RadioIcon,
  Loader2,
  RefreshCw,
  X,
  Check,
  Edit,
  Save,
  FileEdit,
  Paperclip,
  FileSpreadsheet,
} from "lucide-react";
import { Modal, Select ,Tooltip} from "antd";

const { Option } = Select;
import { fetchTemplates } from "../../redux/slices/fms/fmsSlice";
import { useDispatch, useSelector } from "react-redux";
import api from "../../lib/api";
import { getSubmodulePermissions } from "../../utils/permissionUtils";

/* ─── Design tokens ──────────────────────────────────────────────────────── */
const T = {
  bg: "#F1F5F9",
  card: "#FFFFFF",
  surf: "#F8FAFC",
  border: "#E2E8F0",
  border2: "#CBD5E1",
  accent: "#2563EB",
  accentL: "#EFF6FF",
  accentB: "#BFDBFE",
  green: "#059669",
  greenL: "#ECFDF5",
  greenB: "#A7F3D0",
  amber: "#D97706",
  amberL: "#FFFBEB",
  amberB: "#FDE68A",
  red: "#DC2626",
  redL: "#FEF2F2",
  redB: "#FECACA",
  purple: "#7C3AED",
  purpleL: "#F5F3FF",
  text: "#0F172A",
  text2: "#334155",
  muted: "#64748B",
  muted2: "#94A3B8",
};

/* ─── Field type registry ──────────────────────────────────────────────────── */
const FIELD_TYPES = [
  { type: "text", label: "Short Text", icon: Type, color: T.accent },
  { type: "textarea", label: "Long Text", icon: AlignLeft, color: T.purple },
  { type: "number", label: "Number", icon: Hash, color: T.green },
  { type: "email", label: "Email", icon: Mail, color: T.amber },
  { type: "phone", label: "Phone", icon: Phone, color: T.green },
  { type: "date", label: "Date", icon: Calendar, color: T.red },
  { type: "url", label: "URL", icon: Link, color: T.purple },
  { type: "select", label: "Dropdown", icon: List, color: T.accent },
  { type: "radio", label: "Radio", icon: RadioIcon, color: T.amber },
  { type: "checkbox", label: "Checkbox", icon: CheckSquare, color: T.green },
  {
    type: "file",
    label: "Attachment (≤1MB)",
    icon: Paperclip,
    color: T.accent,
  },
  {
    type: "csv",
    label: "CSV Bulk Trigger",
    icon: FileSpreadsheet,
    color: T.green,
  },
];
const typeInfo = (t) => FIELD_TYPES.find((f) => f.type === t) || FIELD_TYPES[0];

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

// Simple CSV Header & Row count parser for UI preview
const parseCsvPreview = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], rowCount: 0 };

  const parseLine = (line) => {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.filter(Boolean);
  };

  const headers = parseLine(lines[0]);
  return { headers, rowCount: Math.max(0, lines.length - 1) };
};

/* ─── Shared UI atoms ──────────────────────────────────────────────────────── */
const Label = ({ children, required }) => (
  <label
    style={{
      display: "block",
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: "0.6px",
      textTransform: "uppercase",
      color: T.muted,
      marginBottom: 6,
    }}
  >
    {children}
    {required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
  </label>
);

const Field = ({
  value,
  onChange,
  placeholder,
  type = "text",
  rows,
  disabled,
  onFocus,
  onBlur,
  focused,
}) => {
  const base = {
    width: "100%",
    border: `1px solid ${focused ? T.accent : T.border2}`,
    borderRadius: 10,
    padding: rows ? "10px 12px" : "9px 12px",
    fontSize: 13,
    color: T.text,
    fontFamily: "inherit",
    outline: "none",
    background: disabled ? T.surf : T.card,
    boxShadow: focused ? `0 0 0 3px ${T.accentB}55` : "none",
    transition: "all 0.15s",
    boxSizing: "border-box",
    resize: rows ? "vertical" : "none",
  };
  if (rows)
    return (
      <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        style={base}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    );
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      style={base}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
};

const FocusField = (props) => {
  const [focused, setFocused] = useState(false);
  return (
    <Field
      {...props}
      focused={focused}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
};

const Btn = ({
  children,
  onClick,
  disabled,
  variant = "primary",
  size = "md",
  style: extra,
}) => {
  const [hov, setHov] = useState(false);
  const styles = {
    primary: {
      bg: hov && !disabled ? "#1D4ED8" : T.accent,
      color: "#fff",
      border: "none",
    },
    secondary: {
      bg: hov && !disabled ? T.border : "transparent",
      color: T.muted,
      border: `1px solid ${T.border2}`,
    },
    danger: {
      bg: hov && !disabled ? "rgba(220,38,38,0.15)" : "rgba(220,38,38,0.08)",
      color: T.red,
      border: `1px solid ${T.redB}`,
    },
    ghost: {
      bg: hov && !disabled ? T.surf : "transparent",
      color: T.muted,
      border: `1px solid ${hov ? T.border2 : T.border}`,
    },
    success: {
      bg: hov && !disabled ? "#047857" : T.green,
      color: "#fff",
      border: "none",
    },
  };
  const s = styles[variant] || styles.primary;
  const pad =
    size === "sm" ? "6px 12px" : size === "lg" ? "12px 24px" : "9px 16px";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: pad,
        borderRadius: 10,
        fontSize: size === "lg" ? "14px" : "13px",
        fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        fontFamily: "inherit",
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.15s",
        whiteSpace: "nowrap",
        background: s.bg,
        color: s.color,
        border: s.border,
        ...extra,
      }}
    >
      {children}
    </button>
  );
};

const Toggle = ({ checked, onChange, label, sub }) => (
  <div
    onClick={() => onChange(!checked)}
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "12px 14px",
      background: checked ? T.accentL : T.surf,
      border: `1px solid ${checked ? T.accentB : T.border}`,
      borderRadius: 12,
      cursor: "pointer",
      transition: "all 0.2s",
    }}
  >
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>
        {label}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{sub}</div>
      )}
    </div>
    <div
      style={{
        width: 36,
        height: 20,
        borderRadius: 10,
        flexShrink: 0,
        background: checked ? T.accent : T.border2,
        position: "relative",
        transition: "background 0.2s",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 3,
          borderRadius: "50%",
          left: checked ? 19 : 3,
          width: 14,
          height: 14,
          background: "#fff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
          transition: "left 0.2s",
        }}
      />
    </div>
  </div>
);

const Pill = ({
  children,
  color = T.accent,
  bg = T.accentL,
  border = T.accentB,
  dot,
}) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "3px 9px",
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 600,
      color,
      background: bg,
      border: `1px solid ${border}`,
    }}
  >
    {dot && (
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: dot,
          flexShrink: 0,
        }}
      />
    )}
    {children}
  </span>
);

const SectionCard = ({
  title,
  subtitle,
  icon: Icon,
  color = T.accent,
  children,
  action,
}) => (
  <div
    style={{
      background: T.card,
      border: `1px solid ${T.border}`,
      borderRadius: 18,
      overflow: "hidden",
      boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
      marginBottom: 16,
    }}
  >
    <div
      style={{
        padding: "16px 22px",
        borderBottom: `1px solid ${T.border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {Icon && (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: `${color}12`,
              border: `1px solid ${color}25`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon size={15} color={color} />
          </div>
        )}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, color: T.muted }}>{subtitle}</div>
          )}
        </div>
      </div>
      {action}
    </div>
    <div style={{ padding: "18px 22px" }}>{children}</div>
  </div>
);

/* ─── Field card in builder ────────────────────────────────────────────────── */
const FieldCard = ({
  field,
  index,
  total,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}) => {
  const [expanded, setExpanded] = useState(true);
  const info = typeInfo(field.fieldType);
  const Icon = info.icon;

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        overflow: "hidden",
        transition: "box-shadow 0.15s",
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
      }}
    >
      {/* Card header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 16px",
          background: T.surf,
          borderBottom: expanded ? `1px solid ${T.border}` : "none",
          cursor: "pointer",
        }}
        onClick={() => setExpanded((e) => !e)}
      >
        <GripVertical
          size={15}
          color={T.muted2}
          style={{ flexShrink: 0, cursor: "grab" }}
        />

        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            flexShrink: 0,
            background: `${info.color}12`,
            border: `1px solid ${info.color}25`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={13} color={info.color} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: T.text,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {field.label || (
              <span style={{ color: T.muted2 }}>Untitled field</span>
            )}
          </div>
          <div
            style={{
              fontSize: 11,
              color: T.muted,
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginTop: 1,
            }}
          >
            <span>{info.label}</span>
            {field.optionType === "MASTER" && (
              <Pill color={T.purple} bg={T.purpleL} border="#DDD6FE">
                Master: {field.masterSource}
              </Pill>
            )}
            {field.fieldType === "file" && (
              <Pill color={T.accent} bg={T.accentL} border={T.accentB}>
                Max 1MB • Auto-Compressed
              </Pill>
            )}
            {field.fieldType === "csv" && (
              <Pill color={T.green} bg={T.greenL} border={T.greenB}>
                Row-Wise FMS Trigger
              </Pill>
            )}
            {field.isRequired && (
              <Pill color={T.red} bg={T.redL} border={T.redB}>
                Required
              </Pill>
            )}
          </div>
        </div>

        <div
          style={{ display: "flex", alignItems: "center", gap: 6 }}
          onClick={(e) => e.stopPropagation()}
        >
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <input
              type="checkbox"
              checked={field.isTableColumn}
              onChange={(e) =>
                onChange(index, "isTableColumn", e.target.checked)
              }
            />
            Show in Table
          </label>
          <Btn
            variant="ghost"
            size="sm"
            onClick={() => onMoveUp(index)}
            disabled={index === 0}
            style={{ padding: "4px 6px" }}
          >
            ↑
          </Btn>
          <Btn
            variant="ghost"
            size="sm"
            onClick={() => onMoveDown(index)}
            disabled={index === total - 1}
            style={{ padding: "4px 6px" }}
          >
            ↓
          </Btn>
          <Btn
            variant="danger"
            size="sm"
            onClick={() => onRemove(index)}
            style={{ padding: "4px 8px" }}
          >
            <Trash2 size={12} />
          </Btn>
          <div style={{ color: T.muted2, fontSize: 16 }}>
            {expanded ? "∧" : "∨"}
          </div>
        </div>
      </div>

      {/* Card body */}
      {expanded && (
        <div
          style={{
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
          >
            <div>
              <Label>
                Label <span style={{ color: T.red }}>*</span>
              </Label>
              <FocusField
                value={field.label}
                onChange={(e) => onChange(index, "label", e.target.value)}
                placeholder={
                  field.fieldType === "csv"
                    ? "e.g. Upload Bulk Orders CSV"
                    : field.fieldType === "file"
                      ? "e.g. Upload ID Proof (Max 1MB)"
                      : "e.g. Full Name"
                }
              />
            </div>
            <div>
              <Label>Placeholder</Label>
              <FocusField
                value={field.placeholder || ""}
                onChange={(e) => onChange(index, "placeholder", e.target.value)}
                placeholder="Hint text for the user"
              />
            </div>
          </div>

          {field.fieldType === "csv" && (
            <div
              style={{
                padding: "10px 14px",
                background: T.greenL,
                border: `1px solid ${T.greenB}`,
                borderRadius: 10,
                fontSize: 12,
                color: T.green,
              }}
            >
              When submitted with a CSV, the user will select which columns to
              import, and the linked FMS workflow will trigger once per CSV row
              along with all other form fields.
            </div>
          )}

          {/* Options logic for Select field */}
          {field.fieldType === "select" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 14,
                }}
              >
                <div>
                  <Label>Option Source Type</Label>
                  <Select
                    value={field.optionType || "STATIC"}
                    onChange={(val) => {
                      onChange(index, "optionType", val);
                      if (val === "MASTER" && !field.masterSource) {
                        onChange(index, "masterSource", "VENDOR");
                      }
                    }}
                    style={{ width: "100%" }}
                  >
                    <Option value="STATIC">Static Manual Options</Option>
                    <Option value="MASTER">Fetch From Master API</Option>
                  </Select>
                </div>

                {field.optionType === "MASTER" && (
                  <div>
                    <Label>Select Master Source</Label>
                    <Select
                      value={field.masterSource || "VENDOR"}
                      onChange={(val) => onChange(index, "masterSource", val)}
                      style={{ width: "100%" }}
                    >
                      <Option value="VENDOR">Vendor Master</Option>
                    </Select>
                  </div>
                )}
              </div>

              {(field.optionType === "STATIC" || !field.optionType) && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <Label>Manual Options</Label>
                    <Btn
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const opts = [...(field.options || []), ""];
                        onChange(index, "options", opts);
                      }}
                    >
                      <Plus size={12} /> Add option
                    </Btn>
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                  >
                    {(field.options || []).map((opt, oi) => (
                      <div
                        key={oi}
                        style={{
                          display: "flex",
                          gap: 6,
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: "5px",
                            border: `2px solid ${T.border2}`,
                            flexShrink: 0,
                          }}
                        />
                        <FocusField
                          value={opt}
                          onChange={(e) => {
                            const opts = [...(field.options || [])];
                            opts[oi] = e.target.value;
                            onChange(index, "options", opts);
                          }}
                          placeholder={`Option ${oi + 1}`}
                        />
                        <button
                          onClick={() => {
                            const opts = (field.options || []).filter(
                              (_, i) => i !== oi,
                            );
                            onChange(index, "options", opts);
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: T.muted2,
                            padding: 4,
                            display: "flex",
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Options logic for Radio field */}
          {field.fieldType === "radio" && (
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <Label>Options</Label>
                <Btn
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const opts = [...(field.options || []), ""];
                    onChange(index, "options", opts);
                  }}
                >
                  <Plus size={12} /> Add option
                </Btn>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {(field.options || []).map((opt, oi) => (
                  <div
                    key={oi}
                    style={{ display: "flex", gap: 6, alignItems: "center" }}
                  >
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        border: `2px solid ${T.border2}`,
                        flexShrink: 0,
                      }}
                    />
                    <FocusField
                      value={opt}
                      onChange={(e) => {
                        const opts = [...(field.options || [])];
                        opts[oi] = e.target.value;
                        onChange(index, "options", opts);
                      }}
                      placeholder={`Option ${oi + 1}`}
                    />
                    <button
                      onClick={() => {
                        const opts = (field.options || []).filter(
                          (_, i) => i !== oi,
                        );
                        onChange(index, "options", opts);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: T.muted2,
                        padding: 4,
                        display: "flex",
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Required toggle */}
          <Toggle
            checked={!!field.isRequired}
            onChange={(v) => onChange(index, "isRequired", v)}
            label="Required field"
            sub="Form cannot be submitted without this field"
          />
        </div>
      )}
    </div>
  );
};

/* ─── Public form preview renderer ────────────────────────────────────────── */
const PublicFormField = ({ field, value, onChange, showToast }) => {
  const [f, setF] = useState(false);
  const [masterOptions, setMasterOptions] = useState([]);
  const [loadingMaster, setLoadingMaster] = useState(false);

  // CSV Column Selection State
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [selectedHeaders, setSelectedHeaders] = useState([]);
  const [csvRowCount, setCsvRowCount] = useState(0);

  const info = typeInfo(field.fieldType);
  const Icon = info.icon;
  const inputStyle = {
    width: "100%",
    border: `1px solid ${f ? T.accent : T.border2}`,
    borderRadius: 10,
    padding: "10px 14px",
    fontSize: 13,
    color: T.text,
    fontFamily: "inherit",
    outline: "none",
    background: T.card,
    boxShadow: f ? `0 0 0 3px ${T.accentB}55` : "none",
    transition: "all 0.15s",
    boxSizing: "border-box",
  };

  useEffect(() => {
    if (
      field.fieldType === "select" &&
      field.optionType === "MASTER" &&
      field.masterSource
    ) {
      setLoadingMaster(true);
      api
        .get(`/open-forms/master-options/${field.masterSource}`)
        .then((res) => {
          setMasterOptions(res.data?.data || []);
        })
        .catch((err) => console.error("Failed to fetch master options", err))
        .finally(() => setLoadingMaster(false));
    }
  }, [field.fieldType, field.optionType, field.masterSource]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      onChange(null);
      return;
    }
    if (file.size > 1 * 1024 * 1024) {
      if (showToast) {
        showToast("Attachment size cannot exceed 1MB!", "error");
      }
      e.target.value = "";
      onChange(null);
      return;
    }
    onChange(file);
  };

  const handleCsvChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setCsvHeaders([]);
      setSelectedHeaders([]);
      setCsvRowCount(0);
      onChange(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result || "";
      const { headers, rowCount } = parseCsvPreview(text);
      setCsvHeaders(headers);
      setSelectedHeaders(headers); // Select all headers by default
      setCsvRowCount(rowCount);
      onChange({ file, selectedHeaders: headers, rowCount });
    };
    reader.readAsText(file);
  };

  const toggleCsvHeader = (header) => {
    const updated = selectedHeaders.includes(header)
      ? selectedHeaders.filter((h) => h !== header)
      : [...selectedHeaders, header];
    setSelectedHeaders(updated);
    if (value?.file) {
      onChange({ ...value, selectedHeaders: updated });
    }
  };

  const inner = () => {
    switch (field.fieldType) {
      case "file":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "18px 16px",
                border: `2px dashed ${value ? T.greenB : T.border2}`,
                borderRadius: 12,
                background: value ? T.greenL : T.surf,
                cursor: "pointer",
                transition: "all 0.15s",
                textAlign: "center",
              }}
            >
              <Paperclip size={20} color={value ? T.green : T.accent} />
              <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>
                {value instanceof File
                  ? value.name
                  : "Click to upload attachment"}
              </div>
              <div style={{ fontSize: 11, color: T.muted }}>
                {value instanceof File
                  ? `${(value.size / 1024).toFixed(1)} KB • Ready to upload`
                  : "Max file size: 1MB (Images are auto-compressed on server)"}
              </div>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                onChange={handleFileChange}
                style={{ display: "none" }}
              />
            </label>

            {value instanceof File && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 12px",
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 8,
                  fontSize: 12,
                }}
              >
                <span style={{ color: T.green, fontWeight: 600 }}>
                  ✓ File attached
                </span>
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  style={{
                    background: "none",
                    border: "none",
                    color: T.red,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontSize: 12,
                  }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        );

      case "csv":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvChange}
              style={{ ...inputStyle, padding: "8px 12px" }}
            />
            {csvHeaders.length > 0 && (
              <div
                style={{
                  background: T.surf,
                  border: `1px solid ${T.border}`,
                  borderRadius: 10,
                  padding: "12px 14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{ fontSize: 12, fontWeight: 700, color: T.text }}
                  >
                    Select CSV Columns to Import:
                  </span>
                  <Pill color={T.green} bg={T.greenL} border={T.greenB}>
                    {csvRowCount} Rows → {csvRowCount} FMS Triggers
                  </Pill>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  {csvHeaders.map((header) => {
                    const isChecked = selectedHeaders.includes(header);
                    return (
                      <label
                        key={header}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 10px",
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          background: isChecked ? T.accentL : T.card,
                          border: `1px solid ${isChecked ? T.accentB : T.border2}`,
                          color: isChecked ? T.accent : T.text2,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCsvHeader(header)}
                          style={{ accentColor: T.accent }}
                        />
                        {header}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );

      case "textarea":
        return (
          <textarea
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            style={{ ...inputStyle, resize: "vertical" }}
            onFocus={() => setF(true)}
            onBlur={() => setF(false)}
          />
        );
      case "select":
        return (
          <select
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
            onFocus={() => setF(true)}
            onBlur={() => setF(false)}
            disabled={loadingMaster}
          >
            <option value="">
              {loadingMaster
                ? `Loading ${field.masterSource}s...`
                : "— Select an option —"}
            </option>

            {field.optionType === "MASTER"
              ? masterOptions.map((opt, i) => (
                  <option key={opt.value || i} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : (field.options || []).map((o, i) => (
                  <option key={i} value={o}>
                    {o}
                  </option>
                ))}
          </select>
        );
      case "radio":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(field.options || []).map((o, i) => (
              <label
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  cursor: "pointer",
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: `1px solid ${value === o ? T.accentB : T.border}`,
                  background: value === o ? T.accentL : T.surf,
                  transition: "all 0.15s",
                }}
              >
                <input
                  type="radio"
                  name={field.fieldId}
                  value={o}
                  checked={value === o}
                  onChange={() => onChange(o)}
                  style={{ accentColor: T.accent }}
                />
                <span
                  style={{
                    fontSize: 13,
                    color: T.text,
                    fontWeight: value === o ? 600 : 400,
                  }}
                >
                  {o}
                </span>
              </label>
            ))}
          </div>
        );
      case "checkbox":
        return (
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => onChange(e.target.checked)}
              style={{ accentColor: T.accent, width: 16, height: 16 }}
            />
            <span style={{ fontSize: 13, color: T.text }}>
              {field.placeholder || "Check this option"}
            </span>
          </label>
        );
      default:
        return (
          <input
            type={field.fieldType === "phone" ? "text" : field.fieldType}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            style={inputStyle}
            onFocus={() => setF(true)}
            onBlur={() => setF(false)}
          />
        );
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            background: `${info.color}12`,
            border: `1px solid ${info.color}25`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={12} color={info.color} />
        </div>
        <label style={{ fontSize: 13, fontWeight: 600, color: T.text }}>
          {field.label}
          {field.isRequired && (
            <span style={{ color: T.red, marginLeft: 3 }}>*</span>
          )}
        </label>
      </div>
      {inner()}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════════ */
export default function OpenFormBuilder() {
  const dispatch = useDispatch();
  const [tab, setTab] = useState("builder");
  const [templates, setTemplates] = useState([]);
  const [forms, setForms] = useState([]);
  const [loadingTpl, setLoadingTpl] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [editingFormId, setEditingFormId] = useState(null);
  const currentUser = useSelector((state) => state.users.currentUser);
  const { permissions, isSuper } = useSelector((state) => state.permissions);

  const { canCreate, canRead, canUpdate, canDelete } = getSubmodulePermissions(
    permissions,
    "form_builder",
    isSuper,
  );
  const [config, setConfig] = useState({
    formName: "",
    description: "",
    linkedTemplate: "",
    allowMultipleSubmissions: true,
    isActive: true,
  });
  const setConf = (k, v) => setConfig((p) => ({ ...p, [k]: v }));

  const [fields, setFields] = useState([
    {
      id: "field_init_fullName",
      fieldId: "fullName",
      label: "Full Name",
      fieldType: "text",
      placeholder: "Enter your full name",
      isRequired: true,
      isTableColumn: true,
      optionType: "STATIC",
      masterSource: null,
      options: [],
      order: 1,
    },
  ]);

  const [selectedForm, setSelectedForm] = useState(null);
  const [submissionData, setSubmissionData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    Promise.all([fetchTempl(), fetchForms()]);
  }, [currentUser]);

  const fetchTempl = async () => {
    try {
      setLoadingTpl(true);
      const res = await dispatch(
        fetchTemplates({
          page: 1,
          limit: 100000,
          role: currentUser?.role?.name,
        }),
      ).unwrap();
      setTemplates(res.data || []);
    } catch {
      showToast("Failed to load templates", "error");
    } finally {
      setLoadingTpl(false);
    }
  };

  const fetchForms = async () => {
    try {
      const res = await api.post("/open-forms/get-forms", {
        role: currentUser?.role?.name,
      });
      setForms(res.data?.data || []);
    } catch {
      /* silent */
    }
  };

  const publishedForms = useMemo(
    () => forms.filter((f) => f.status === "published"),
    [forms],
  );
  const draftForms = useMemo(
    () => forms.filter((f) => f.status === "draft"),
    [forms],
  );

  const addField = (type) =>
    setFields((prev) => [
      ...prev,
      {
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        fieldId: "",
        label: "",
        fieldType: type,
        placeholder: "",
        isRequired: false,
        optionType: "STATIC",
        masterSource: type === "select" ? "VENDOR" : null,
        options: type === "select" || type === "radio" ? [""] : [],
        order: prev.length + 1,
      },
    ]);

  const generateFieldId = (label = "") => {
    return label
      .trim()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .map((word, index) =>
        index === 0
          ? word.toLowerCase()
          : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
      )
      .join("");
  };

  const updateField = (idx, key, val) => {
    setFields((prev) => {
      const updated = [...prev];

      updated[idx] = {
        ...updated[idx],
        [key]: val,
      };

      if (key === "label") {
        updated[idx].fieldId = generateFieldId(val);
      }

      return updated;
    });
  };

  const removeField = (idx) =>
    setFields((prev) => prev.filter((_, i) => i !== idx));

  const moveField = (idx, dir) => {
    setFields((prev) => {
      const c = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= c.length) return c;
      [c[idx], c[target]] = [c[target], c[idx]];
      return c;
    });
  };

  const handleSave = async (status = "published") => {
    if (!config.formName.trim()) {
      showToast("Form name is required", "error");
      return;
    }

    if (status === "published" && !config.linkedTemplate) {
      showToast("Please link an FMS template to publish the form", "error");
      return;
    }

    if (fields.length === 0) {
      showToast("Add at least one field", "error");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...config,
        status,
        fields: fields.map((f, i) => ({ ...f, order: i + 1 })),
      };

      if (editingFormId) {
        await api.put(`/open-forms/${editingFormId}`, payload);
        showToast(
          status === "draft"
            ? "Form saved as draft"
            : "Form updated & published successfully",
        );
      } else {
        await api.post("/open-forms", payload);
        showToast(
          status === "draft"
            ? "Form saved as draft"
            : "Open form published successfully",
        );
      }

      setEditingFormId(null);
      setConfig({
        formName: "",
        description: "",
        linkedTemplate: "",
        allowMultipleSubmissions: true,
        isActive: true,
      });
      setFields([
        {
          id: `field_fullName_${Date.now()}`,
          fieldId: "fullName",
          label: "Full Name",
          fieldType: "text",
          placeholder: "Enter your full name",
          isRequired: true,
          optionType: "STATIC",
          masterSource: null,
          options: [],
          order: 1,
        },
      ]);
      await fetchForms();
      setTab(status === "draft" ? "drafts" : "forms");
    } catch (e) {
      showToast(e?.response?.data?.message || "Failed to save form", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedForm) return;

    // Validate required fields (including file & csv)
    for (const f of selectedForm.fields) {
      const val = submissionData[f.fieldId];
      if (f.fieldType === "csv") {
        if (f.isRequired && (!val || !val.file)) {
          showToast(`Please upload CSV file for: ${f.label}`, "error");
          return;
        }
        if (
          val?.file &&
          (!val.selectedHeaders || val.selectedHeaders.length === 0)
        ) {
          showToast(`Select at least one CSV column for: ${f.label}`, "error");
          return;
        }
      } else if (f.isRequired && !val) {
        showToast(`Please fill: ${f.label}`, "error");
        return;
      }
    }

    try {
      setSubmitting(true);

      const hasFiles = selectedForm.fields.some(
        (f) => f.fieldType === "file" || f.fieldType === "csv",
      );

      let res;
      if (hasFiles) {
        const formData = new FormData();
        if (currentUser?.employeeCode) {
          formData.append("employeeCode", currentUser.employeeCode);
        }

        const cleanData = {};
        for (const f of selectedForm.fields) {
          const val = submissionData[f.fieldId];
          if (f.fieldType === "file" && val instanceof File) {
            formData.append(f.fieldId, val);
          } else if (f.fieldType === "csv" && val?.file instanceof File) {
            formData.append(f.fieldId, val.file);
            cleanData[`${f.fieldId}_headers`] = val.selectedHeaders || [];
          } else {
            cleanData[f.fieldId] = val;
          }
        }
        formData.append("submissionData", JSON.stringify(cleanData));

        res = await api.post(
          `/open-forms/${selectedForm.slug}/submit`,
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
      } else {
        res = await api.post(`/open-forms/${selectedForm.slug}/submit`, {
          employeeCode: currentUser?.employeeCode,
          submissionData,
        });
      }

      setSubmitSuccess(
        res.data?.data?.totalInstancesTriggered
          ? `${res.data.data.totalInstancesTriggered} FMS Workflows Triggered`
          : res.data?.data?.instanceId || "triggered",
      );
      setSubmissionData({});
    } catch (e) {
      showToast(e?.response?.data?.message || "Submission failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTemplate = useMemo(
    () => templates.find((t) => t._id === config.linkedTemplate),
    [templates, config.linkedTemplate],
  );

  const TABS = [
    {
      id: "builder",
      label: "Form Builder",
      icon: Settings2,
      visible: canCreate || canUpdate,
    },
    {
      id: "preview",
      label: "Preview Form",
      icon: Eye,
      visible: canCreate || canUpdate,
    },
    {
      id: "forms",
      label: "Published Forms",
      icon: FileText,
      badge: publishedForms.length,
      visible: canRead,
    },
    {
      id: "drafts",
      label: "Draft Forms",
      icon: FileEdit,
      badge: draftForms.length,
      visible: canRead || canUpdate,
    },
  ];

  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = async (url, id) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const handleEditForm = (form) => {
    setConfig({
      formName: form.formName,
      description: form.description || "",
      linkedTemplate:
        form.linkedTemplate?.id ||
        form.linkedTemplate?._id ||
        form.linkedTemplate ||
        "",
      isActive: form.isActive,
      allowMultipleSubmissions: form.allowMultipleSubmissions,
    });

    setFields(
      (form.fields || []).map((f, i) => ({
        ...f,
        id: f.id || f._id || `field_edit_${i}_${Date.now()}`,
      })),
    );
    setEditingFormId(form._id);
    setTab("builder");
  };

  const handleDeleteForm = (id) => {
    Modal.confirm({
      title: "Delete Form",
      content:
        "Are you sure you want to delete this form? This action cannot be undone.",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",

      async onOk() {
        try {
          await api.delete(`/open-forms/${id}`);
          setConfig({
            formName: "",
            description: "",
            linkedTemplate: "",
            allowMultipleSubmissions: true,
            isActive: true,
          });
          setFields([
            {
              id: `field_fullName_${Date.now()}`,
              fieldId: "fullName",
              label: "Full Name",
              fieldType: "text",
              placeholder: "Enter your full name",
              isRequired: true,
              optionType: "STATIC",
              masterSource: null,
              options: [],
              order: 1,
            },
          ]);
          setSelectedForm(null);
          setEditingFormId(null);
          setForms((prev) => prev.filter((form) => form._id !== id));
          await fetchForms();

          showToast("Form deleted successfully");
        } catch (error) {
          showToast(
            error.response?.data?.message || "Failed to delete form",
            "error",
          );
        }
      },
    });
  };

  const renderFormCard = (form) => {
    const tpl = templates.find(
      (t) => t._id === (form.linkedTemplate?._id || form.linkedTemplate),
    );
    const isDraft = form.status === "draft";

    return (
      <div
        key={form._id}
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          transition: "box-shadow 0.15s",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.boxShadow = "0 6px 24px rgba(0,0,0,0.08)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.05)")
        }
      >
        <div
          style={{
            height: 4,
            background: isDraft
              ? T.amber
              : `linear-gradient(90deg,${T.accent},#4F46E5)`,
          }}
        />

        <div style={{ padding: "18px 20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: T.text,
                  marginBottom: 3,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {form.formName}
              </div>
              {form.description && (
                <div
                  style={{
                    fontSize: 12,
                    color: T.muted,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {form.description}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 4 }}>
              {isDraft ? (
                <Pill color={T.amber} bg={T.amberL} border={T.amberB}>
                  Draft
                </Pill>
              ) : (
                <Pill
                  color={form.isActive ? T.green : T.muted}
                  bg={form.isActive ? T.greenL : T.surf}
                  border={form.isActive ? T.greenB : T.border}
                  dot={form.isActive ? T.green : T.muted2}
                >
                  {form.isActive ? "Active" : "Inactive"}
                </Pill>
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              marginBottom: 14,
            }}
          >
            <Pill color={T.muted} bg={T.surf} border={T.border}>
              {form.fields?.length || 0} fields
            </Pill>
            {tpl ? (
              <Pill color={T.accent} bg={T.accentL} border={T.accentB}>
                ⚡ {tpl.templateName}
              </Pill>
            ) : (
              <Pill color={T.muted} bg={T.surf} border={T.border}>
                No Template Linked
              </Pill>
            )}
            <Pill color={T.muted} bg={T.surf} border={T.border}>
              {fmtDate(form.createdAt)}
            </Pill>
          </div>

          {!isDraft && (
            <div
              style={{
                background: T.surf,
                border: `1px solid ${T.border}`,
                borderRadius: 9,
                padding: "8px 12px",
                marginBottom: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: T.muted2,
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    marginBottom: 2,
                  }}
                >
                  Public URL
                </div>
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: 11,
                    color: T.accent,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {form.formUrl || "-"}
                </div>
              </div>
              <button
                onClick={() => handleCopy(form.formUrl, form._id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: copiedId === form._id ? "#16a34a" : T.muted2,
                  padding: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "0.2s ease",
                }}
              >
                {copiedId === form._id ? (
                  <>
                    <Check size={14} />
                    <span style={{ fontSize: 12 }}>Copied</span>
                  </>
                ) : (
                  <Copy size={13} />
                )}
              </button>
            </div>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            {(canCreate || canUpdate) && (
              <Btn
                size="sm"
                style={{ flex: 1, justifyContent: "center" }}
                onClick={() => handleEditForm(form)}
              >
                <Edit size={13} /> Edit
              </Btn>
            )}

            <Btn
              size="sm"
              style={{ flex: 1, justifyContent: "center" }}
              onClick={() => {
                setSelectedForm(form);
                setSubmissionData({});
                setTab("preview");
              }}
            >
              <Eye size={13} /> Preview
            </Btn>

            {!isDraft && (
              <Btn
                variant="secondary"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(form.formUrl);
                  window.open(form.formUrl, "_blank");
                  showToast("Form URL copied");
                }}
              >
                <ExternalLink size={13} />
              </Btn>
            )}

            {canDelete && (
              <Btn
                size="sm"
                variant="secondary"
                onClick={() => handleDeleteForm(form._id)}
              >
                <Trash2 size={13} />
              </Btn>
            )}
          </div>
        </div>
      </div>
    );
  };

  const linkedTemplateIds = useMemo(() => {
    return forms
      .map((f) => {
        if (editingFormId && f._id === editingFormId) return null;
        return (
          f.linkedTemplate?._id || f.linkedTemplate?.id || f.linkedTemplate
        );
      })
      .filter(Boolean);
  }, [forms, editingFormId]);

  const resetFormBuilder = useCallback(() => {
    setEditingFormId(null);
    setConfig({
      formName: "",
      description: "",
      linkedTemplate: "",
      allowMultipleSubmissions: true,
      isActive: true,
    });
    setFields([
      {
        id: `field_fullName_${Date.now()}`,
        fieldId: "fullName",
        label: "Full Name",
        fieldType: "text",
        placeholder: "Enter your full name",
        isRequired: true,
        isTableColumn: true,
        optionType: "STATIC",
        masterSource: null,
        options: [],
        order: 1,
      },
    ]);
  }, []);
  const triggeredIds = useMemo(
    () =>
      (templates || [])
        .filter((t) => Boolean(t?.isTriggeredFms))
        .map((t) => String(t._id)),
    [templates],
  );
  return (
    <div
      style={{
        minHeight: "100vh",
        fontFamily: "'DM Sans','Segoe UI',sans-serif",
        padding: "28px 24px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box}
        input::placeholder,textarea::placeholder{color:${T.muted2};font-size:13px}
        select option{background:#fff;color:${T.text}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes slideDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
        .field-card-enter{animation:fadeUp 0.25s ease}
        button:disabled{opacity:0.5;cursor:not-allowed}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-thumb{background:${T.border2};border-radius:2px}
      `}</style>

      <div style={{ margin: "0 auto" }}>
        {/* Toast */}
        {toast && (
          <div
            style={{
              position: "fixed",
              top: 20,
              right: 20,
              zIndex: 9999,
              background: toast.type === "error" ? T.redL : T.greenL,
              border: `1px solid ${toast.type === "error" ? T.redB : T.greenB}`,
              borderRadius: 12,
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13,
              fontWeight: 600,
              color: toast.type === "error" ? T.red : T.green,
              boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
              animation: "slideDown 0.25s ease",
            }}
          >
            {toast.type === "error" ? (
              <AlertCircle size={15} />
            ) : (
              <CheckCircle2 size={15} />
            )}
            {toast.msg}
          </div>
        )}

        {/* Header */}
        <div className="mb-6">
          {/* Top Enterprise Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 bg-white/70 px-6 py-4 rounded-2xl shadow-2xs mb-4">
            {/* Left: Icon Badge + Title & Subtitle */}
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                style={{
                  background: `linear-gradient(135deg, ${T.accent}, #4F46E5)`,
                }}
              >
                <Zap className="h-5 w-5 text-white" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 m-0">
                    Open Form Builder
                  </h1>
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200/70">
                    FMS Triggers
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 m-0">
                  Build dynamic public forms that auto-launch FMS workflows on
                  submission
                </p>
              </div>
            </div>

            {/* Right: Unified Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <Btn
                variant="secondary"
                size="sm"
                onClick={() => Promise.all([fetchTempl(), fetchForms()])}
              >
                <RefreshCw size={13} /> Refresh
              </Btn>

              {canCreate && (
                <Btn
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    resetFormBuilder();
                    setTab("builder");
                  }}
                >
                  <Plus size={14} /> Create New Form
                </Btn>
              )}
            </div>
          </div>

          {/* Tabs Navigation */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 shadow-2xs">
            {TABS.filter(({ visible }) => visible).map(
              ({ id, label, icon: Icon, badge }) => {
                const isActive = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    style={
                      isActive
                        ? { background: T.accent, color: "#fff" }
                        : undefined
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                    {badge > 0 && (
                      <span
                        style={
                          isActive
                            ? {
                                background: "rgba(255,255,255,0.22)",
                                color: "#fff",
                              }
                            : {
                                background: T.accentL,
                                color: T.accent,
                              }
                        }
                        className="inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none"
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* TAB 1: BUILDER */}
        {tab === "builder" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "340px 1fr",
              gap: 16,
              animation: "fadeUp 0.3s ease",
            }}
          >
            {/* Left Config Panel */}
            <div>
              <SectionCard
                title="Form Settings"
                subtitle="Configure the form properties"
                icon={Settings2}
              >
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 14 }}
                >
                  <div>
                    <Label required>Form Name</Label>
                    <FocusField
                      value={config.formName}
                      onChange={(e) => setConf("formName", e.target.value)}
                      placeholder="e.g. Vendor Onboarding Request"
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <FocusField
                      value={config.description}
                      onChange={(e) => setConf("description", e.target.value)}
                      placeholder="Brief description for form submitters…"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label>Link FMS Template</Label>
                    <Select
                      value={config.linkedTemplate || undefined}
                      onChange={(value) => setConf("linkedTemplate", value)}
                      placeholder={
                        loadingTpl
                          ? "Loading templates…"
                          : "— Select FMS Template —"
                      }
                      loading={loadingTpl}
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        (option?.label ?? "")
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      style={{ width: "100%" }}
                      size="large"
                      allowClear
                    >
                      {templates.map((t) => {
                        const idStr = String(t._id);
                        const isLinked = (linkedTemplateIds || [])
                          .map(String)
                          .includes(idStr);
                        const isTriggered = triggeredIds.includes(idStr);

                        const badge =
                          isLinked && isTriggered
                            ? "(Already Linked · Triggered FMS)"
                            : isTriggered
                              ? "(Triggered FMS)"
                              : isLinked
                                ? "(Already Linked)"
                                : "";

                        const displayLabel =
                          `${t.templateName} ${badge}`.trim();

                        return (
                          <Option
                            key={t._id}
                            value={t._id}
                            label={displayLabel}
                            disabled={isLinked || isTriggered}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                width: "100%",
                                minWidth: 0,
                              }}
                            >
                              <Tooltip
                                title={t.templateName}
                                placement="topLeft"
                                mouseEnterDelay={0.4}
                              >
                                <span
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {t.templateName}
                                </span>
                              </Tooltip>

                              {badge && (
                                <span
                                  style={{
                                    flexShrink: 0,
                                    whiteSpace: "nowrap",
                                    fontSize: 11,
                                    color: T.amber,
                                    fontWeight: 600,
                                  }}
                                >
                                  {badge}
                                </span>
                              )}
                            </div>
                          </Option>
                        );
                      })}
                    </Select>
                    {selectedTemplate && (
                      <div
                        style={{
                          marginTop: 8,
                          background: T.accentL,
                          border: `1px solid ${T.accentB}`,
                          borderRadius: 9,
                          padding: "9px 12px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: T.accent,
                            letterSpacing: "0.6px",
                            textTransform: "uppercase",
                            marginBottom: 3,
                          }}
                        >
                          Linked Template
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: T.text,
                          }}
                        >
                          {selectedTemplate.templateName}
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 8 }}
                  >
                    <Toggle
                      checked={config.isActive}
                      onChange={(v) => setConf("isActive", v)}
                      label="Form Active"
                      sub="Makes this form publicly accessible"
                    />
                  </div>

                  {/* Buttons */}
                  <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                    <Btn
                      variant="secondary"
                      size="lg"
                      onClick={() => handleSave("draft")}
                      disabled={saving}
                      style={{ flex: 1, justifyContent: "center" }}
                    >
                      {saving ? (
                        <Loader2
                          size={15}
                          style={{ animation: "spin 0.8s linear infinite" }}
                        />
                      ) : (
                        <>
                          <Save size={15} /> Save Draft
                        </>
                      )}
                    </Btn>

                    <Btn
                      variant="primary"
                      size="lg"
                      onClick={() => handleSave("published")}
                      disabled={saving}
                      style={{ flex: 1, justifyContent: "center" }}
                    >
                      {saving ? (
                        <Loader2
                          size={15}
                          style={{ animation: "spin 0.8s linear infinite" }}
                        />
                      ) : (
                        <>
                          <Zap size={15} /> Publish
                        </>
                      )}
                    </Btn>
                  </div>
                </div>
              </SectionCard>

              {/* Palette */}
              <SectionCard
                title="Add Fields"
                subtitle="Click to add to your form"
                icon={Plus}
                color={T.green}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  }}
                >
                  {FIELD_TYPES.map(({ type, label, icon: Icon, color }) => (
                    <button
                      key={type}
                      onClick={() => addField(type)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 10,
                        cursor: "pointer",
                        border: `1px solid ${T.border}`,
                        background: T.surf,
                        fontSize: 12,
                        fontWeight: 600,
                        color: T.text2,
                        fontFamily: "inherit",
                        transition: "all 0.15s",
                        textAlign: "left",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = color;
                        e.currentTarget.style.background = `${color}08`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = T.border;
                        e.currentTarget.style.background = T.surf;
                      }}
                    >
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 6,
                          background: `${color}15`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={12} color={color} />
                      </div>
                      {label}
                    </button>
                  ))}
                </div>
              </SectionCard>
            </div>

            {/* Right Fields Builder */}
            <div>
              <SectionCard
                title="Form Fields"
                subtitle={`${fields.length} field${fields.length !== 1 ? "s" : ""} configured`}
                icon={FileText}
              >
                {fields.length === 0 ? (
                  <div
                    style={{
                      padding: "60px 24px",
                      textAlign: "center",
                      border: `2px dashed ${T.border}`,
                      borderRadius: 14,
                    }}
                  >
                    <Plus
                      size={28}
                      color={T.muted2}
                      style={{ marginBottom: 10 }}
                    />
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: T.muted,
                        marginBottom: 4,
                      }}
                    >
                      No fields yet
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {fields.map((field, idx) => (
                      <div key={field.id || idx} className="field-card-enter">
                        <FieldCard
                          field={field}
                          index={idx}
                          total={fields.length}
                          onChange={updateField}
                          onRemove={removeField}
                          onMoveUp={(i) => moveField(i, -1)}
                          onMoveDown={(i) => moveField(i, 1)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            </div>
          </div>
        )}

        {/* TAB 2: PREVIEW */}
        {tab === "preview" && (
          <div
            style={{
              maxWidth: 640,
              margin: "0 auto",
              animation: "fadeUp 0.3s ease",
            }}
          >
            {submitSuccess ? (
              <div
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 20,
                  padding: "60px 40px",
                  textAlign: "center",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 20,
                    background: T.greenL,
                    border: `1px solid ${T.greenB}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 20px",
                  }}
                >
                  <CheckCircle2 size={28} color={T.green} />
                </div>
                <h2
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: T.text,
                    margin: "0 0 8px",
                  }}
                >
                  Form Submitted! ({submitSuccess})
                </h2>
                <Btn onClick={() => setSubmitSuccess(null)}>
                  Submit another response
                </Btn>
              </div>
            ) : !selectedForm ? (
              <div
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 20,
                  padding: "60px 40px",
                  textAlign: "center",
                }}
              >
                <Eye size={32} color={T.muted2} style={{ margin: "auto" }} />
                <h3>No form selected</h3>
                <p>Go to Published Forms or Drafts to preview a form</p>
              </div>
            ) : (
              <div
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 20,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    background: `linear-gradient(135deg,${T.accent},#4F46E5)`,
                    padding: "32px 36px",
                  }}
                >
                  <h2 style={{ fontSize: 20, color: "#fff", margin: 0 }}>
                    {selectedForm.formName}
                  </h2>
                </div>

                <div
                  style={{
                    padding: "28px 36px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 20,
                  }}
                >
                  {selectedForm.fields.map((field) => (
                    <PublicFormField
                      key={field.fieldId}
                      field={field}
                      value={submissionData[field.fieldId]}
                      showToast={showToast}
                      onChange={(v) =>
                        setSubmissionData((p) => ({ ...p, [field.fieldId]: v }))
                      }
                    />
                  ))}

                  <Btn
                    size="lg"
                    onClick={handleSubmit}
                    disabled={submitting}
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    {submitting
                      ? "Triggering FMS…"
                      : "Submit & Trigger FMS Workflow"}
                  </Btn>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PUBLISHED FORMS */}
        {tab === "forms" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {publishedForms.length === 0 ? (
              <div
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 20,
                  padding: "80px 40px",
                  textAlign: "center",
                }}
              >
                <FileText
                  size={36}
                  color={T.muted2}
                  style={{ opacity: 0.4, margin: "auto", marginBottom: 14 }}
                />
                <h3 style={{ fontSize: 16, color: T.muted }}>
                  No published forms yet
                </h3>
                {canCreate && (
                  <Btn
                    onClick={() => setTab("builder")}
                    style={{ marginTop: 14 }}
                  >
                    <Plus size={14} /> Create Form
                  </Btn>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(360px,1fr))",
                  gap: 14,
                }}
              >
                {publishedForms.map(renderFormCard)}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: DRAFT FORMS */}
        {tab === "drafts" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {draftForms.length === 0 ? (
              <div
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 20,
                  padding: "80px 40px",
                  textAlign: "center",
                }}
              >
                <FileEdit
                  size={36}
                  color={T.muted2}
                  style={{ opacity: 0.4, margin: "auto", marginBottom: 14 }}
                />
                <h3 style={{ fontSize: 16, color: T.muted }}>
                  No draft forms saved
                </h3>
                {canCreate && (
                  <Btn
                    onClick={() => setTab("builder")}
                    style={{ marginTop: 14 }}
                  >
                    <Plus size={14} /> Create Draft
                  </Btn>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(360px,1fr))",
                  gap: 14,
                }}
              >
                {draftForms.map(renderFormCard)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
