/**
 * dateFormat.js
 * 날짜 포맷 유틸리티 (ISO 문자열 및 추후 Firestore Timestamp 모두 대응 가능)
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  function toDate(value) {
    if (!value) return new Date();
    // 추후 Firestore Timestamp 객체({ toDate: () => Date }) 대응
    if (typeof value === "object" && typeof value.toDate === "function") {
      return value.toDate();
    }
    return new Date(value);
  }

  function formatDate(value) {
    const date = toDate(value);
    if (Number.isNaN(date.getTime())) return "";
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}.${mm}.${dd}`;
  }

  function formatDateTime(value) {
    const date = toDate(value);
    if (Number.isNaN(date.getTime())) return "";
    const base = formatDate(date);
    const hh = String(date.getHours()).padStart(2, "0");
    const min = String(date.getMinutes()).padStart(2, "0");
    return `${base} ${hh}:${min}`;
  }

  App.dateUtils = {
    formatDate,
    formatDateTime,
  };
})(window);
