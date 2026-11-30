import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * WebQuickTools - Thanh công cụ mở rộng cho giao diện Web (tìm kiếm, lọc trạng thái, sắp xếp, xuất CSV)
 * Không sửa đổi dữ liệu gốc và không phụ thuộc vào các file component hiện tại.
 *
 * Lưu ý: `items` nên giữ cùng tham chiếu giữa các lần render (useMemo ở trang cha);
 * `onFilteredChange` chỉ được gọi khi danh sách kết quả thật sự đổi.
 */
export default function WebQuickTools({
  items = [],
  searchKeys = ["name", "title", "code", "id"],
  statusKey = "status",
  statusOptions = [],
  sortOptions = [],
  exportFileName = "web-export.csv",
  exportColumns = null,
  onFilteredChange,
  placeholder = "Tìm kiếm nhanh trên web...",
  showSearch = true,
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState("");

  // Mảng truyền thẳng trong JSX là mảng mới mỗi lần render: so sánh theo nội dung
  const searchKeysId = searchKeys.join("|");
  const onChangeRef = useRef(onFilteredChange);
  onChangeRef.current = onFilteredChange;

  const filteredItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    let list = Array.isArray(items)
      ? items.filter((item) => {
          const matchKeyword =
            !keyword ||
            searchKeysId.split("|").some((key) =>
              String(item?.[key] ?? "").toLowerCase().includes(keyword)
            );

          const matchStatus =
            status === "ALL" || String(item?.[statusKey] ?? "") === status;

          return matchKeyword && matchStatus;
        })
      : [];

    if (sortBy) {
      const [field, direction = "asc"] = sortBy.split(":");
      const factor = direction === "desc" ? -1 : 1;

      list = [...list].sort((a, b) => {
        const valA = a?.[field] ?? "";
        const valB = b?.[field] ?? "";
        if (typeof valA === "number" && typeof valB === "number") {
          return (valA - valB) * factor;
        }
        return String(valA).localeCompare(String(valB), "vi") * factor;
      });
    }

    return list;
  }, [items, query, status, sortBy, searchKeysId, statusKey]);

  useEffect(() => {
    if (typeof onChangeRef.current === "function") {
      onChangeRef.current(filteredItems);
    }
  }, [filteredItems]);

  const handleExportCsv = () => {
    if (!filteredItems.length) return;

    const columns =
      Array.isArray(exportColumns) && exportColumns.length > 0
        ? exportColumns
        : Object.keys(filteredItems[0]).map((key) => ({ key, label: key }));

    const escapeCell = (value) => {
      const str = value == null ? "" : String(value);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headerRow = columns.map((col) => escapeCell(col.label)).join(",");
    const dataRows = filteredItems.map((row) =>
      columns.map((col) => escapeCell(row?.[col.key])).join(",")
    );

    const csvContent = "\uFEFF" + [headerRow, ...dataRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", exportFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="web-ext-toolbar">
      {showSearch && (
        <input
          type="text"
          className="web-ext-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      )}

      {statusOptions.length > 0 && (
        <select
          className="web-ext-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Lọc trạng thái"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}

      {sortOptions.length > 0 && (
        <select
          className="web-ext-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sắp xếp"
        >
          <option value="">Sắp xếp mặc định</option>
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        className="web-ext-btn"
        onClick={handleExportCsv}
        disabled={!filteredItems.length}
      >
        Xuất CSV ({filteredItems.length})
      </button>
    </div>
  );
}
