// Thông báo nổi tạm thời (toast) từ #yuna-toast-template, kể cả toast chờ sau khi chuyển trang.

// Hiện thông báo chào mừng.
function showWelcomeToast() {
  const name = currentUser()?.name || "bạn";
  showToast(
    "Chào mừng trở lại Yuna",
    `Xin chào ${name}. Chúc bạn có một buổi học hiệu quả!`
  );
}

// Hiện thông báo nổi tạm thời.
function showToast(title, text) {
  const old = qs("#yunaWelcomeToast");
  if (old) old.remove();

  const template = qs("#yuna-toast-template");
  if (!template) return;

  const toast = document.createElement("div");
  toast.id = "yunaWelcomeToast";
  toast.className = "yuna-welcome-toast";
  toast.appendChild(template.content.cloneNode(true));
  qs("[data-toast-title]", toast).textContent = String(title ?? "");
  qs("[data-toast-text]", toast).textContent = String(text ?? "");
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 20);
  setTimeout(() => toast.classList.remove("show"), 4200);
  setTimeout(() => toast.remove(), 4700);
}

// Khi tải trang: hiện toast đang chờ (đặt ở sessionStorage trước khi chuyển trang).
document.addEventListener("DOMContentLoaded", () => {
  const pendingToast = sessionStorage.getItem("yuna_toast");
  if (pendingToast) {
    sessionStorage.removeItem("yuna_toast");
    try {
      const { title, text } = JSON.parse(pendingToast);
      showToast(title, text);
    } catch (error) {}
  }

  if (sessionStorage.getItem("yuna_welcome_toast") === "1") {
    sessionStorage.removeItem("yuna_welcome_toast");
    showWelcomeToast();
  }
});
