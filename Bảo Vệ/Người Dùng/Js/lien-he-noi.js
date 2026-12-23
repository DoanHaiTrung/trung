// Bong bóng liên hệ nổi (Zalo, Facebook) ở góc màn hình các trang người dùng.

const CONTACT_LINKS = window.YUNA_DEMO?.contacts || { facebook: "#", zalo: "#" };

// Dựng bong bóng liên hệ nổi.
function buildFloatingContacts() {
  // Chỉ hiện ở các trang người dùng (có #footer), không hiện ở trang quản trị.
  if (!qs("#footer") || qs("#floatContacts")) return;

  const box = document.createElement("div");
  box.id = "floatContacts";
  box.className = "float-contacts";
  box.innerHTML = `
    <a class="float-bubble float-zalo" href="${esc(CONTACT_LINKS.zalo)}" target="_blank" rel="noopener noreferrer" aria-label="Chat Zalo với Yuna">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#0068ff" d="M24 5C13.5 5 5 12.6 5 22c0 5.3 2.7 10 7 13.1-.2 2-.9 4-2.2 5.9-.3.4 0 1 .5 1 3.1-.1 6-1.2 8.3-2.9 1.7.4 3.5.6 5.4.6 10.5 0 19-7.6 19-17S34.500 5 24 5z"/>
        <text x="24" y="27.500" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="13" fill="#fff">Zalo</text>
      </svg>
      <span class="float-tip">Chat Zalo</span>
    </a>
    <a class="float-bubble float-fb" href="${esc(CONTACT_LINKS.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Nhắn tin Facebook với Yuna">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="19" fill="#1877f2"/>
        <path fill="#fff" d="M26.600 38V25.500h4.200l.7-4.900h-4.900v-3.100c0-1.400.5-2.400 2.500-2.400h2.600V10.800c-.5-.1-2-.2-3.800-.2-3.700 0-6.200 2.200-6.200 6.400v3.600h-4.200v4.900h4.200V38h4.900z"/>
      </svg>
      <span class="float-tip">Facebook</span>
    </a>`;
  document.body.appendChild(box);
}

// Dựng bong bóng liên hệ khi tải trang.
document.addEventListener("DOMContentLoaded", () => {
  buildFloatingContacts();
});
