import React, { useState } from "react";
import { FileText, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";

const DescriptionDialog = ({
  open,
  onOpenChange,
  description = "",
  title = "Description",
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!description) return;
    navigator.clipboard.writeText(description);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden rounded-xl border border-slate-200 shadow-xl">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <DialogTitle className="text-base font-semibold text-slate-900">
              {title}
            </DialogTitle>
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="p-5">
          <div className="max-h-[55vh] overflow-y-auto rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5">
            {description?.trim() ? (
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap break-words">
                {description}
              </p>
            ) : (
              <p className="text-sm italic text-slate-400">
                No description provided.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between sm:justify-between">
          {description?.trim() ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="h-8 gap-1.5 text-xs text-slate-600"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>
          ) : (
            <div />
          )}

          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-4 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DescriptionDialog;
