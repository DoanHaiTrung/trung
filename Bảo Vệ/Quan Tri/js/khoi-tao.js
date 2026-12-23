// Khởi tạo trang quản trị: kiểm tra đăng nhập, phân quyền và hiển thị mục đầu tiên.
// Khởi tạo trang quản trị sau khi HTML và toàn bộ module chức năng đã được nạp.
document.addEventListener("DOMContentLoaded", () => {
  // Kiểm tra đăng nhập và vai trò, không hợp lệ thì chuyển về trang tài khoản.
  user = refreshSessionUser();

  if (!user || !["admin", "staff", "accountant"].includes(user.role)) {
    location.href = "../Người Dùng/html/index.html#account";
    return;
  }

  // Lấy các phần tử giao diện chính và dữ liệu dùng chung.
  nav = qs("#adminNav");
  root = qs("#sectionsRoot");
  modal = qs("#adminModal");
  data = getData();

  // Xác định các mục chức năng người dùng được phép truy cập.
  roleStaff = data.staff.find(item => item.id === user.staffId);
  allowed = new Set(
    user.role === "admin"
      ? PERMISSIONS.map(item => item[0])
      : (roleStaff?.permissions || ["dashboard"]).filter(
          key => !["accounts", "permissions", "loginHistory"].includes(key)
        )
  );

  updateAdminHeader();

  // Đồng bộ khi quay lại tab này hoặc khi tab khác đổi dữ liệu tài khoản.
  window.addEventListener("focus", syncAdminUser);
  window.addEventListener("storage", event => {
    if (event.key === MK.accounts || event.key === MK.user) syncAdminUser();
  });

  // Dựng giao diện và hiển thị mục mặc định.
  buildNavigation();
  buildSections();
  bindBaseEvents();
  renderAll();

  showSection(
    allowed.has("dashboard")
      ? "dashboard"
      : PERMISSIONS.find(item => allowed.has(item[0]))?.[0]
  );
});
