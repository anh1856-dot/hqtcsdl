import { useCallback, useEffect, useState } from "react";

/**
 * useWebWorkspace - Hook mở rộng cho trình duyệt web:
 * - Lưu trạng thái tùy chọn giao diện (tab, bộ lọc, kích thước trang) vào localStorage
 * - Ghim / bỏ ghim các ID quan trọng (phòng, khay, thiết bị, gói thuê...)
 * - Ghi nhận nhật ký thao tác cục bộ trên web mà không ảnh hưởng API/App
 */
export function useWebWorkspace(namespace = "default") {
  const storageKey = `web_ext_workspace_${namespace}`;

  const readStorage = () => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return { prefs: {}, pinnedIds: [], activityLog: [] };
      const parsed = JSON.parse(raw);
      return {
        prefs: parsed?.prefs ?? {},
        pinnedIds: Array.isArray(parsed?.pinnedIds) ? parsed.pinnedIds : [],
        activityLog: Array.isArray(parsed?.activityLog) ? parsed.activityLog : [],
      };
    } catch {
      return { prefs: {}, pinnedIds: [], activityLog: [] };
    }
  };

  const [state, setState] = useState(readStorage);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }, [storageKey, state]);

  const setPref = useCallback((key, value) => {
    setState((prev) => ({
      ...prev,
      prefs: { ...prev.prefs, [key]: value },
    }));
  }, []);

  const togglePin = useCallback((id) => {
    setState((prev) => {
      const exists = prev.pinnedIds.includes(id);
      const pinnedIds = exists
        ? prev.pinnedIds.filter((item) => item !== id)
        : [id, ...prev.pinnedIds];
      return { ...prev, pinnedIds };
    });
  }, []);

  const isPinned = useCallback(
    (id) => state.pinnedIds.includes(id),
    [state.pinnedIds]
  );

  const logActivity = useCallback((action, detail = "") => {
    setState((prev) => {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        detail,
        timestamp: new Date().toISOString(),
      };
      return {
        ...prev,
        activityLog: [entry, ...prev.activityLog].slice(0, 30),
      };
    });
  }, []);

  const clearActivityLog = useCallback(() => {
    setState((prev) => ({ ...prev, activityLog: [] }));
  }, []);

  return {
    prefs: state.prefs,
    setPref,
    pinnedIds: state.pinnedIds,
    togglePin,
    isPinned,
    activityLog: state.activityLog,
    logActivity,
    clearActivityLog,
  };
}
