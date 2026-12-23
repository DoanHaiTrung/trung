// Trang Thông báo: danh sách thông báo của người dùng.

// Kiểm tra thông báo có dành cho học viên không.
function studentHasNotification(studentId, notice) {
  return (
    notice.audience === "all" ||
    (notice.audience === "student" && !notice.targetId) ||
    (notice.audience === "student" && notice.targetId === studentId)
  );
}

// Khởi tạo trang và hiển thị thông báo phù hợp với người dùng.
document.addEventListener("DOMContentLoaded", () => {
  const root = qs("#noticeList");
  if (!root) return;

  const user = currentUser();
  if (!user) {
    location.href = "index.html";
    return;
  }

  if (isMemberRole(user.role) && !hasEnrollment(user.studentId)) {
    root.innerHTML = guestAreaNotice("Thông báo học viên");
    return;
  }

  const notices = getData().notifications.filter(n =>
    !isMemberRole(user.role) || studentHasNotification(user.studentId, n)
  );

  root.innerHTML = notices.length
    ? notices.map(n => `
        <article class="notice">
          <small>${fmtDate(n.createdAt)}</small>
          <h3>${esc(n.title)}</h3>
          <p>${esc(n.content)}</p>
        </article>`).join("")
    : `<div class="notice-inline">Chưa có thông báo.</div>`;
});
