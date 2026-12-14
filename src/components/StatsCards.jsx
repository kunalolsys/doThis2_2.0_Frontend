import React from "react";
import {
  FileText,
  Clock,
  AlertCircle,
  CheckCircle2,
  Layers3,
  Clock3,
} from "lucide-react";
import { Card, CardContent } from "./ui/card"; // Adjust path as per your project

export const StatsCards = ({
  counts = {},
  selectedStat,
  onStatClick,
  variant = "tasks", // "tasks" (4 cards) | "buckets" (3 cards)
}) => {
  const isClickable = typeof onStatClick === "function";

  const getCardClass = (type, ringClass) => `
    transition-all duration-200
    ${isClickable ? "cursor-pointer transform hover:scale-[1.02]" : ""}
    ${selectedStat === type ? `ring-2 ${ringClass} shadow-lg scale-[1.02]` : ""}
  `;

  if (variant === "buckets") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Total Buckets */}
        <Card
          className={`${getCardClass("total", "ring-blue-500")} bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200`}
          onClick={() => onStatClick?.("total")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  Total Buckets
                </p>
                <p className="text-2xl font-bold text-blue-700">
                  {counts?.total ?? 0}
                </p>
              </div>
              <div className="p-2.5 bg-blue-100 rounded-lg">
                <Layers3 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pending */}
        <Card
          className={`${getCardClass("pending", "ring-amber-500")} bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200`}
          onClick={() => onStatClick?.("pending")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-700">Pending</p>
                <p className="text-2xl font-bold text-amber-800">
                  {counts?.pending ?? 0}
                </p>
              </div>
              <div className="p-2.5 bg-amber-100 rounded-lg">
                <Clock3 className="h-6 w-6 text-amber-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Completed */}
        <Card
          className={`${getCardClass("completed", "ring-teal-500")} bg-gradient-to-br from-teal-50 to-teal-100 border-teal-200`}
          onClick={() => onStatClick?.("completed")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-teal-600">Completed</p>
                <p className="text-2xl font-bold text-teal-700">
                  {counts?.completed ?? 0}
                </p>
              </div>
              <div className="p-2.5 bg-teal-100 rounded-lg">
                <CheckCircle2 className="h-6 w-6 text-teal-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
      {/* Total Tasks */}
      <Card
        className={`${getCardClass("total", "ring-blue-500")} bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200`}
        onClick={() => onStatClick?.("total")}
      >
        <CardContent className="p-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600">Total Tasks</p>
              <p className="text-2xl font-bold text-blue-700">
                {counts?.total ?? 0}
              </p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pending */}
      <Card
        className={`${getCardClass("pending", "ring-yellow-500")} bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200`}
        onClick={() => onStatClick?.("pending")}
      >
        <CardContent className="p-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-700">Pending</p>
              <p className="text-2xl font-bold text-yellow-800">
                {counts?.pending ?? 0}
              </p>
            </div>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="h-6 w-6 text-yellow-700" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overdue */}
      <Card
        className={`${getCardClass("overdue", "ring-red-500")} bg-gradient-to-br from-red-50 to-red-100 border-red-200`}
        onClick={() => onStatClick?.("overdue")}
      >
        <CardContent className="p-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-600">Overdue</p>
              <p className="text-2xl font-bold text-red-700">
                {counts?.overdue ?? 0}
              </p>
            </div>
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Completed */}
      <Card
        className={`${getCardClass("completed", "ring-green-500")} bg-gradient-to-br from-green-50 to-green-100 border-green-200`}
        onClick={() => onStatClick?.("completed")}
      >
        <CardContent className="p-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Completed</p>
              <p className="text-2xl font-bold text-green-700">
                {counts?.completed ?? 0}
              </p>
            </div>
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
