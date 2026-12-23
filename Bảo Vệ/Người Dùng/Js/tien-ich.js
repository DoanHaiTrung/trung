// Hàm tiện ích thuần: chọn phần tử, tạo id, định dạng tiền/ngày, escape HTML, sao chép đối tượng.

// Rút gọn querySelector.
function qs(selector, parent = document) {
  return parent.querySelector(selector);
}

// Rút gọn querySelectorAll, trả về mảng.
function qsa(selector, parent = document) {
  return [...parent.querySelectorAll(selector)];
}

// Tạo mã định danh ngẫu nhiên.
function uid(prefix = "id") {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Định dạng số thành tiền VNĐ.
function money(value) {
  return new Intl.NumberFormat("vi-VN").format(Number(value) || 0) + "đ";
}

// Lấy ngày hôm nay dạng YYYY-MM-DD.
function today() {
  return new Date().toISOString().slice(0, 10);
}

// Định dạng ngày theo kiểu Việt Nam.
function fmtDate(value) {
  if (!value) return "—";

  const date = new Date(value + "T00:00:00");
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("vi-VN");
}

// Escape ký tự HTML để chống XSS.
function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Sao chép sâu một đối tượng.
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
