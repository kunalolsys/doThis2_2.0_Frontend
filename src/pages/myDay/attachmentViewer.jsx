import { Modal, Button, Checkbox } from "antd";
import { EyeOutlined, DownloadOutlined } from "@ant-design/icons";
import { useState } from "react";

const ViewLink = ({ file, text = "View" }) => {
  const attachments = Array.isArray(file) ? file : [];

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState([]);

  if (!attachments.length) {
    return <span className="text-gray-500 text-xs">NA</span>;
  }

  const getFileUrl = (filePath) => {
    const cleanPath = String(filePath)
      .replace(/^\/+uploads\/+/i, "")
      .replace(/^\/+/, "");

    return `${import.meta.env.VITE_API_BASE_URL}/tasks/download?filePath=${encodeURIComponent(cleanPath)}`;
  };

  const getType = (filePath) => {
    const clean = String(filePath).split("?")[0];
    const ext = clean.split(".").pop().toLowerCase();
    if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return "image";
    if (ext === "pdf") return "pdf";
    return "other";
  };

  const toggleSelect = (filePath) => {
    setSelected((prev) =>
      prev.includes(filePath)
        ? prev.filter((f) => f !== filePath)
        : [...prev, filePath],
    );
  };

  const selectAll = () => {
    if (selected.length === attachments.length) {
      setSelected([]);
    } else {
      setSelected(attachments);
    }
  };

  const downloadFiles = async (files) => {
    for (const filePath of files) {
      try {
        const url = getFileUrl(filePath);
        const response = await fetch(url);

        if (!response.ok) {
          console.error("Download failed:", response.status, url);
          continue;
        }

        const rawBlob = await response.blob();
        const type = getType(filePath);

        // Ensure explicit PDF MIME type if server sent octet-stream
        const blob =
          type === "pdf"
            ? new Blob([rawBlob], { type: "application/pdf" })
            : rawBlob;

        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = filePath.split("/").pop();

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        window.URL.revokeObjectURL(blobUrl);
        await new Promise((res) => setTimeout(res, 500));
      } catch (err) {
        console.error("Download failed:", err);
      }
    }
  };

  return (
    <>
      <span
        className={`text-xs cursor-pointer hover:underline flex items-center gap-1 ${
          text ? "text-white-600" : "text-blue-400"
        }`}
        onClick={() => setOpen(true)}
      >
        <EyeOutlined /> {text ?? "View"} ({attachments.length})
      </span>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={900}
      >
        <div className="flex justify-between items-center mb-4">
          <Checkbox
            checked={selected.length === attachments.length}
            onChange={selectAll}
          >
            Select All
          </Checkbox>

          <div className="flex gap-2 me-5">
            <Button
              disabled={!selected.length}
              onClick={() => downloadFiles(selected)}
            >
              Download Selected
            </Button>

            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={() => downloadFiles(attachments)}
            >
              Download All
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {attachments.map((filePath, index) => {
            const type = getType(filePath);
            const url = getFileUrl(filePath);

            return (
              <div
                key={index}
                className="border rounded-xl p-2 relative hover:shadow"
              >
                <Checkbox
                  className="absolute top-2 left-2 z-10"
                  checked={selected.includes(filePath)}
                  onChange={() => toggleSelect(filePath)}
                />

                {type === "image" && (
                  <img
                    src={url}
                    alt=""
                    className="w-full h-32 object-cover rounded"
                  />
                )}

                {type === "pdf" && (
                  <iframe
                    src={`${url}#toolbar=0`}
                    title={`pdf-${index}`}
                    className="w-full h-32 rounded border"
                  />
                )}

                {type === "other" && (
                  <div className="h-32 flex items-center justify-center bg-gray-100 rounded">
                    <span className="text-xs">No Preview</span>
                  </div>
                )}

                <Button
                  size="small"
                  className="mt-1 w-full"
                  onClick={() => downloadFiles([filePath])}
                >
                  Download
                </Button>
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
};

export default ViewLink;
