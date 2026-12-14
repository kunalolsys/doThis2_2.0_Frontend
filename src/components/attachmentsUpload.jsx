import { Upload, Modal } from "antd";
import {
  UploadOutlined,
  EyeOutlined,
  FileTextOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import { useState, useEffect } from "react";

const AttachmentUpload = ({ setFiles, fileList = [], setFileList }) => {
  const [preview, setPreview] = useState({
    visible: false,
    type: "",
    data: "",
    title: "",
  });

  // Cleanup blob URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      fileList?.forEach((file) => {
        if (file.preview) URL.revokeObjectURL(file.preview);
      });
    };
  }, []);

  const handleChange = ({ fileList: newFileList }) => {
    setFileList(newFileList);
    if (setFiles) {
      setFiles(
        newFileList
          .map((file) => file.originFileObj || file)
          .filter(Boolean)
      );
    }
  };

  const handlePreview = async (file) => {
    const fileObj = file.originFileObj;
    const fileName = (file.name || "").toLowerCase();
    const existingUrl = file.url || file.thumbUrl || file.preview;

    // 1. Existing remote URL (e.g., edit mode)
    if (!fileObj && existingUrl) {
      if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName)) {
        setPreview({
          visible: true,
          type: "image",
          data: existingUrl,
          title: file.name,
        });
      } else if (fileName.endsWith(".pdf")) {
        setPreview({
          visible: true,
          type: "pdf",
          data: existingUrl,
          title: file.name,
        });
      } else {
        window.open(existingUrl, "_blank");
      }
      return;
    }

    if (!fileObj) return;

    // 2. IMAGE
    if (
      fileObj.type?.startsWith("image/") ||
      /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName)
    ) {
      const url = file.preview || URL.createObjectURL(fileObj);
      setPreview({
        visible: true,
        type: "image",
        data: url,
        title: file.name,
      });
    }
    // 3. PDF
    else if (fileObj.type === "application/pdf" || fileName.endsWith(".pdf")) {
      const url = file.preview || URL.createObjectURL(fileObj);
      setPreview({
        visible: true,
        type: "pdf",
        data: url,
        title: file.name,
      });
    }
    // 4. CSV (Formatted Table Preview)
    else if (fileName.endsWith(".csv")) {
      const text = await fileObj.text();
      const rows = text
        .split(/\r?\n/)
        .filter((r) => r.trim() !== "")
        .map((r) => r.split(","));
      setPreview({
        visible: true,
        type: "csv",
        data: rows,
        title: file.name,
      });
    }
    // 5. TEXT / JSON
    else if (
      fileObj.type === "text/plain" ||
      fileName.endsWith(".txt") ||
      fileName.endsWith(".json")
    ) {
      const text = await fileObj.text();
      setPreview({
        visible: true,
        type: "text",
        data: text,
        title: file.name,
      });
    }
    // 6. OTHER FILES (Excel, Doc, etc.)
    else {
      const url = URL.createObjectURL(fileObj);
      window.open(url, "_blank");
    }
  };

  return (
    <div className="w-full space-y-2">
      <Upload
        name="attachments"
        multiple
        showUploadList={false}
        fileList={fileList}
        beforeUpload={() => false}
        onChange={handleChange}
        className="w-full block [&_.ant-upload]:w-full"
      >
        <div className="group flex items-center justify-between w-full h-9 px-3 border border-slate-200 rounded-lg bg-white shadow-2xs hover:border-blue-500 hover:ring-2 hover:ring-blue-500/10 cursor-pointer transition-all">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-slate-500 truncate">
              {fileList?.length > 0
                ? "Add more files..."
                : "Choose files to upload..."}
            </span>
            {fileList?.length > 0 && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {fileList.length} selected
              </span>
            )}
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 group-hover:bg-blue-100 px-2.5 py-1 rounded-md transition-colors">
            <UploadOutlined />
            Upload
          </span>
        </div>
      </Upload>

      {/* Compact Square Preview Thumbnails (No File Names) */}
      {fileList?.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {fileList.map((file) => {
            if (!file.preview && file.originFileObj) {
              file.preview = URL.createObjectURL(file.originFileObj);
            }
            const previewSrc = file.url || file.thumbUrl || file.preview || "";
            const isImage =
              file.type?.startsWith("image/") ||
              /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file.name || "");
            const ext = file.name?.split(".").pop()?.toUpperCase() || "FILE";

            return (
              <div
                key={file.uid}
                className="group relative h-12 w-12 rounded-lg border border-slate-200 bg-slate-50 shadow-2xs overflow-hidden flex items-center justify-center shrink-0 transition-all hover:border-blue-400"
              >
                {isImage && previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <FileTextOutlined className="text-sm text-blue-500" />
                    <span className="text-[9px] font-bold tracking-tight mt-0.5">
                      {ext.slice(0, 4)}
                    </span>
                  </div>
                )}

                {/* Hover Preview Overlay */}
                <div
                  onClick={() => handlePreview(file)}
                  className="absolute inset-0 bg-slate-900/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Preview"
                >
                  <EyeOutlined className="text-white text-xs" />
                </div>

                {/* Top-Right Remove Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (file.preview) URL.revokeObjectURL(file.preview);
                    handleChange({
                      file,
                      fileList: fileList.filter(
                        (item) => item.uid !== file.uid
                      ),
                    });
                  }}
                  className="absolute top-0.5 right-0.5 z-10 h-4 w-4 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Remove"
                >
                  <CloseOutlined className="text-[8px]" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        title={preview.title || "Attachment Preview"}
        open={preview.visible}
        footer={null}
        onCancel={() =>
          setPreview({ visible: false, type: "", data: "", title: "" })
        }
        width={800}
        destroyOnClose
      >
        {preview.type === "image" && (
          <img
            src={preview.data}
            alt={preview.title}
            className="w-full max-h-[70vh] object-contain rounded-md"
          />
        )}

        {preview.type === "pdf" && (
          <iframe
            src={preview.data}
            width="100%"
            height="500px"
            title="PDF Preview"
            className="rounded-md border border-slate-200"
          />
        )}

        {preview.type === "csv" && Array.isArray(preview.data) && (
          <div className="max-h-[500px] overflow-auto border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-100 sticky top-0">
                <tr>
                  {preview.data[0]?.map((header, i) => (
                    <th
                      key={i}
                      className="p-2 border-b border-slate-200 font-semibold text-slate-700 whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.data.slice(1).map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="p-2 border-b border-slate-100 text-slate-600 whitespace-nowrap"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {preview.type === "text" && (
          <pre className="max-h-[500px] overflow-auto p-3 bg-slate-50 rounded-md text-xs text-slate-700 border border-slate-200">
            {preview.data}
          </pre>
        )}
      </Modal>
    </div>
  );
};

export default AttachmentUpload;