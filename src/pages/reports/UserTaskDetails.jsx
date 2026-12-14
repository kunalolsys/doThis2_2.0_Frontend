import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Search,
  Inbox,
  User,
} from "lucide-react";
import api from "../../lib/api";
import { Select as AntdSelect, DatePicker, Spin, message } from "antd";
import dayjs from "dayjs";

// shadcn/ui components
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Badge } from "../../components/ui/badge";
import DataPagination from "../../components/ui/commonPagination";

const { RangePicker } = DatePicker;

export default function UserTaskDetails() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Query Params & User Info
  const userId = searchParams.get("userId");
  const userName = searchParams.get("userName") || "User Tasks";

  // Filter States
  const [period, setPeriod] = useState(
    searchParams.get("period") || "this_month",
  );
  const [customDates, setCustomDates] = useState([
    searchParams.get("startDate") ? dayjs(searchParams.get("startDate")) : null,
    searchParams.get("endDate") ? dayjs(searchParams.get("endDate")) : null,
  ]);
  const [departmentId, setDepartmentId] = useState(
    searchParams.get("departmentId") || "all",
  );
  const [templateId, setTemplateId] = useState(
    searchParams.get("templateId") || "all",
  );
  const [taskSource, setTaskSource] = useState(
    searchParams.get("taskSource") || "all",
  );
  const [timingLogic, setTimingLogic] = useState(
    searchParams.get("timingLogic") || "all",
  );
  const [taskStatus, setTaskStatus] = useState(
    searchParams.get("taskStatus") || "all",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Data States
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [tasks, setTasks] = useState([]);

  // Pagination (Limit defaults to 10)
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Helper to calculate delay in days
  const calculateDelayDays = (task) => {
    if (
      task.status === "Terminated" ||
      task.status === "Cancelled" ||
      task.executionStatus === "Terminated" ||
      task.executionStatus === "Cancelled"
    ) {
      return 0;
    }

    if (task.delayDays !== undefined && task.delayDays !== null) {
      return task.delayDays;
    }

    const due = task.dueDate ? new Date(task.dueDate) : null;
    if (!due) return 0;

    const completed = task.completedAt ? new Date(task.completedAt) : null;

    if (completed) {
      if (completed > due) {
        const diffTime = completed.getTime() - due.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }
      return 0;
    } else {
      const now = new Date();
      if (now > due && task.status !== "Completed") {
        const diffTime = now.getTime() - due.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }
    }
    return 0;
  };

  // 🚀 Fetch Specific User Tasks
  const fetchUserTasks = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);

      const payload = {
        period,
        startDate: customDates[0] ? customDates[0].format("YYYY-MM-DD") : null,
        endDate: customDates[1] ? customDates[1].format("YYYY-MM-DD") : null,
        departmentId: departmentId !== "all" ? departmentId : null,
        templateId: templateId !== "all" ? templateId : null,
        memberIds: [userId],
        taskSource,
        timingLogic,
        taskStatus,
        page: Number(page),
        limit: Number(limit),
      };

      const res = await api.post("/mis/combined-report", payload);
      setTasks(res.data?.tasks || []);
      setTotalCount(res.data?.pagination?.total || 0);
    } catch (err) {
      console.error("Failed to fetch user tasks:", err);
      message.error("Failed to load user tasks.");
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    period,
    customDates,
    departmentId,
    templateId,
    taskSource,
    timingLogic,
    taskStatus,
    page,
    limit,
  ]);

  useEffect(() => {
    fetchUserTasks();
  }, [fetchUserTasks]);

  // 🚀 Download ALL Filtered User Tasks to CSV
  const handleExportUserCSV = async () => {
    try {
      setExporting(true);

      // Payload requesting ALL records without pagination limits
      const payload = {
        period,
        startDate: customDates[0] ? customDates[0].format("YYYY-MM-DD") : null,
        endDate: customDates[1] ? customDates[1].format("YYYY-MM-DD") : null,
        departmentId: departmentId !== "all" ? departmentId : null,
        templateId: templateId !== "all" ? templateId : null,
        memberIds: [userId],
        taskSource,
        timingLogic,
        taskStatus,
        page: 1,
        limit: 999999, // Fetch all records for export
      };

      const res = await api.post("/mis/combined-report", payload);
      const exportData = res.data?.allTasksForExport || res.data?.tasks || [];

      if (!exportData.length) {
        message.warning("No task records found to export.");
        return;
      }

      const headers = [
        "Task ID",
        "Title",
        "Type",
        "Assignee",
        "Department",
        "Frequency",
        "Delay Days",
        "Start Date",
        "Due Date",
        "Completed At",
        "Execution Status",
      ];

      const csvRows = [headers.join(",")];

      exportData.forEach((t) => {
        const delay = calculateDelayDays(t);
        const statusLabel =
          t.executionStatus || t.timeStatus || t.status || "—";
        const row = [
          `"${t.taskId || ""}"`,
          `"${t.title || ""}"`,
          `"${t.taskType || ""}"`,
          `"${t.assignedTo?.name || userName}"`,
          `"${t.department || ""}"`,
          `"${t.frequency || "One-time"}"`,
          `"${delay}"`,
          `"${t.startDate ? formatDate(t.startDate) : ""}"`,
          `"${t.dueDate ? formatDate(t.dueDate) : ""}"`,
          `"${t.completedAt ? formatDate(t.completedAt) : ""}"`,
          `"${statusLabel}"`,
        ];
        csvRows.push(row.join(","));
      });

      const blob = new Blob([csvRows.join("\n")], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `All_Tasks_${userName.replace(/\s+/g, "_")}_${dayjs().format("YYYY-MM-DD")}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      message.success(`Successfully exported ${exportData.length} tasks!`);
    } catch (err) {
      console.error("Failed to export user tasks:", err);
      message.error("Failed to export tasks CSV.");
    } finally {
      setExporting(false);
    }
  };

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const q = searchQuery.toLowerCase().trim();
    return tasks.filter(
      (t) =>
        t.title?.toLowerCase().includes(q) ||
        t.taskId?.toLowerCase().includes(q) ||
        t.instanceName?.toLowerCase().includes(q),
    );
  }, [tasks, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 space-y-4">
      <Card className="border-0 shadow-md bg-white">
        {/* Header Bar */}
        <CardHeader className="border-b border-gray-100 pb-4">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => navigate(-1)}
                className="h-9 w-9 bg-gray-100 hover:bg-gray-200 border-none rounded-lg cursor-pointer"
              >
                <ArrowLeft size={16} />
              </Button>
              <div>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <User className="text-blue-600" size={20} />
                  Task Logs: {userName}
                </CardTitle>
                <p className="text-xs text-gray-500 font-medium">
                  Viewing detailed task breakdown with delay analysis and
                  completion timestamps
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={exporting}
                onClick={handleExportUserCSV}
                className="flex items-center gap-2 text-sm h-[38px] bg-green-50 text-green-700 border-green-200 hover:bg-green-100 font-semibold"
              >
                <Download
                  size={15}
                  className={exporting ? "animate-bounce" : ""}
                />
                {exporting ? "Exporting All..." : "Export All Tasks CSV"}
              </Button>
              <Button
                variant="outline"
                onClick={fetchUserTasks}
                className="flex items-center gap-2 text-sm h-[38px]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin text-blue-600" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Top Filter Bar */}
          <div className="flex flex-wrap items-end justify-between gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200/80">
            <div className="flex flex-wrap items-end gap-3 flex-1">
              {/* Period Dropdown */}
              <div className="w-36">
                <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                  Time Period
                </span>
                <AntdSelect
                  size="middle"
                  value={period}
                  onChange={(v) => {
                    setPeriod(v);
                    setPage(1);
                  }}
                  className="w-full text-xs"
                  options={[
                    { value: "today", label: "Today" },
                    { value: "this_week", label: "This Week" },
                    { value: "this_month", label: "This Month" },
                    { value: "custom", label: "Custom Range" },
                  ]}
                />
              </div>

              {/* Custom Date Range Picker */}
              {period === "custom" && (
                <div className="w-60">
                  <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                    Custom Date Range
                  </span>
                  <RangePicker
                    size="middle"
                    value={customDates}
                    className="w-full text-xs rounded-md"
                    onChange={(dates) => {
                      setCustomDates(dates || [null, null]);
                      setPage(1);
                    }}
                  />
                </div>
              )}

              {/* Task Source Toggle */}
              <div className="w-36">
                <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                  Task Type
                </span>
                <AntdSelect
                  size="middle"
                  value={taskSource}
                  onChange={(v) => {
                    setTaskSource(v);
                    setPage(1);
                  }}
                  className="w-full text-xs"
                  options={[
                    { value: "all", label: "All Tasks" },
                    { value: "fms", label: "FMS Only" },
                    { value: "regular", label: "Regular Only" },
                  ]}
                />
              </div>

              {/* Timing Logic Filter */}
              <div className="w-40">
                <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                  Timing Logic
                </span>
                <AntdSelect
                  size="middle"
                  value={timingLogic}
                  onChange={(v) => {
                    setTimingLogic(v);
                    setPage(1);
                  }}
                  className="w-full text-xs"
                  options={[
                    { value: "all", label: "All Logic Types" },
                    { value: "actual-to-planned", label: "Actual-to-Planned" },
                    {
                      value: "planned-to-planned",
                      label: "Planned-to-Planned",
                    },
                  ]}
                />
              </div>

              {/* Status Filter */}
              <div className="w-36">
                <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                  Task Status
                </span>
                <AntdSelect
                  size="middle"
                  value={taskStatus}
                  onChange={(v) => {
                    setTaskStatus(v);
                    setPage(1);
                  }}
                  className="w-full text-xs"
                  options={[
                    { value: "all", label: "All Statuses" },
                    { value: "completed", label: "Completed" },
                    { value: "pending", label: "Pending" },
                    { value: "overdue", label: "Overdue" },
                    { value: "upcoming", label: "Upcoming" },
                    { value: "terminated", label: "Terminated" },
                  ]}
                />
              </div>

              {/* Search Box */}
              <div className="w-52">
                <span className="text-[11px] font-bold text-gray-500 uppercase block mb-1">
                  Search
                </span>
                <div className="flex items-center gap-2 bg-white border border-gray-300 px-3 h-[32px] rounded-md">
                  <Search size={14} className="text-gray-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search tasks or instance..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none flex-1 text-xs font-medium"
                  />
                </div>
              </div>
            </div>

            <span className="text-xs font-mono text-gray-500 pb-1">
              Total Tasks: <b>{totalCount}</b>
            </span>
          </div>

          {/* User Specific Tasks Table */}
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <Table
              storageKey="user-task-details-table"
              isLoading={loading}
              loadingText="Loading task records..."
              emptyMessage="No task records found matching the specified filters."
              defaultRows={10}
              fixedHeight={true}
            >
              <TableHeader>
                <TableRow>
                  <TableHead pin="left" columnLabel="#" className="w-12">
                    #
                  </TableHead>
                  <TableHead
                    pin="left"
                    columnLabel="Type"
                    className="min-w-[90px]"
                  >
                    TYPE
                  </TableHead>
                  <TableHead
                    pin="left"
                    columnLabel="Task / Instance"
                    className="min-w-[200px]"
                  >
                    TASK / INSTANCE
                  </TableHead>
                  <TableHead columnLabel="Frequency" className="min-w-[120px]">
                    FREQUENCY
                  </TableHead>
                  <TableHead columnLabel="Start Date" className="min-w-[120px]">
                    START DATE
                  </TableHead>
                  <TableHead columnLabel="Due Date" className="min-w-[120px]">
                    DUE DATE
                  </TableHead>
                  <TableHead
                    columnLabel="Completed At"
                    className="min-w-[130px]"
                  >
                    COMPLETED AT
                  </TableHead>
                  <TableHead
                    columnLabel="Delay Days"
                    className="text-center min-w-[100px]"
                  >
                    DELAY DAYS
                  </TableHead>
                  <TableHead
                    pin="right"
                    columnLabel="Execution Status"
                    className="text-center min-w-[110px]"
                  >
                    EXECUTION STATUS
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {Array.isArray(filteredTasks) &&
                  filteredTasks.map((t, idx) => {
                    const delayDays = calculateDelayDays(t);
                    const statusLabel =
                      t.executionStatus ||
                      t.timeStatus ||
                      t.status ||
                      "Pending";

                    return (
                      <TableRow key={t._id || idx} className="text-xs">
                        <TableCell className="text-gray-400 font-mono">
                          {(page - 1) * limit + idx + 1}
                        </TableCell>

                        {/* Task Type Badge */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              t.taskType === "FMS"
                                ? "border-purple-300 bg-purple-50 text-purple-700"
                                : "border-blue-300 bg-blue-50 text-blue-700"
                            }
                          >
                            {t.taskType}
                          </Badge>
                        </TableCell>

                        {/* Task Title & Instance */}
                        <TableCell>
                          <span
                            className="font-bold text-gray-900 block truncate max-w-[200px]"
                            title={t.title}
                          >
                            {t.title}
                          </span>
                          {t.instanceName && t.instanceName !== "N/A" && (
                            <span className="text-[10px] text-gray-400 font-mono block">
                              Instance: {t.instanceName}
                            </span>
                          )}
                        </TableCell>

                        {/* Frequency Badge */}
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className="text-[10px] bg-slate-100 text-slate-700 font-semibold border border-slate-200"
                          >
                            {t.frequency || "One-time"}
                          </Badge>
                        </TableCell>

                        {/* Dates */}
                        <TableCell className="font-mono text-gray-500">
                          {formatDate(t.startDate)}
                        </TableCell>
                        <TableCell className="font-mono text-gray-500">
                          {formatDate(t.dueDate)}
                        </TableCell>
                        <TableCell className="font-mono text-gray-700 font-semibold">
                          {formatDate(t.completedAt)}
                        </TableCell>

                        {/* Delay Days Badge */}
                        <TableCell className="text-center">
                          {delayDays > 0 ? (
                            <Badge
                              variant="default"
                              className="bg-red-100 text-red-800 hover:bg-red-100 font-bold font-mono"
                            >
                              +{delayDays} Days
                            </Badge>
                          ) : (
                            <span className="text-emerald-600 font-semibold font-mono text-xs">
                              0 Days
                            </span>
                          )}
                        </TableCell>

                        {/* Execution Status Badge */}
                        <TableCell className="text-center">
                          <Badge
                            variant="default"
                            className={
                              statusLabel === "On Time"
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                                : statusLabel === "Late"
                                  ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                  : statusLabel === "Overdue"
                                    ? "bg-red-100 text-red-800 hover:bg-red-100"
                                    : statusLabel === "Upcoming"
                                      ? "bg-cyan-100 text-cyan-800 hover:bg-cyan-100"
                                      : statusLabel === "Terminated" ||
                                          statusLabel === "Cancelled"
                                        ? "bg-gray-200 text-gray-800 hover:bg-gray-200"
                                        : "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                            }
                          >
                            {statusLabel}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>

          {/* Common Pagination with Option to Show All Tasks */}
          <DataPagination
            page={Number(page)}
            limit={Number(limit)}
            total={Number(totalCount)}
            totalPages={Math.ceil(totalCount / Number(limit)) || 1}
            limitOptions={[
              { label: "10", value: 10 },
              { label: "25", value: 25 },
              { label: "50", value: 50 },
              { label: "100", value: 100 },
              { label: "All Tasks", value: totalCount || 999999 },
            ]}
            onPageChange={(p) => setPage(Number(p))}
            onLimitChange={(l) => {
              setLimit(Number(l));
              setPage(1);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
