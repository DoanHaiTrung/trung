// Lõi trang quản trị: điều hướng, hiển thị/chuyển mục và vẽ nội dung từng mục.

  // Danh sách quyền chức năng trong trang quản trị.
  const PERMISSIONS = [
    ["dashboard", "Tổng quan"],
    ["students", "Học viên"],
    ["teachers", "Giáo viên"],
    ["courses", "Khóa học"],
    ["classes", "Lớp học"],
    ["rooms", "Phòng học"],
    ["attendance", "Điểm danh"],
    ["leave", "Đơn nghỉ"],
    ["tests", "Tạo test"],
    ["results", "Kết quả test"],
    ["care", "Chăm sóc KH"],
    ["complaints", "Khiếu nại"],
    ["staff", "Quản lý NV"],
    ["payroll", "Tính lương"],
    ["accounts", "Tài khoản"],
    ["permissions", "Phân quyền"],
    ["loginHistory", "Lịch sử đăng nhập"],
    ["reports", "Biểu đồ & báo cáo"]
  ];

  // Biến dùng chung giữa các module admin được nạp theo thứ tự trong HTML.
  let user, nav, root, modal, data, roleStaff, allowed;

  // Cập nhật tên và vai trò người dùng hiển thị ở phần đầu trang.
  function updateAdminHeader() {
    qs("#adminUser").textContent = `${user.name} · ${roleName(user.role)}`;
  }

  // Lấy lại thông tin mới nhất của tài khoản đang đăng nhập rồi vẽ lại tên ở góc.
  function syncAdminUser() {
    const fresh = refreshSessionUser();

    if (!fresh) {
      location.href = "../Người Dùng/html/index.html#account";
      return;
    }

    user = fresh;
    updateAdminHeader();
  }

  // Dựng menu điều hướng theo quyền của người dùng.
  function buildNavigation() {
    const template = qs("#admin-nav-item-template");
    if (!template) return;
    const fragment = document.createDocumentFragment();
    PERMISSIONS.filter(([key]) => allowed.has(key) && key !== "permissions").forEach(([key, label]) => {
      const item = template.content.cloneNode(true);
      const button = item.querySelector("button");
      button.dataset.section = key;
      item.querySelector(".nav-item-icon").innerHTML = icon(key);
      item.querySelector(".nav-item-label").textContent = label;
      fragment.appendChild(item);
    });
    nav.replaceChildren(fragment);
  }

  // Tạo khung (section) rỗng cho từng mục chức năng được phép.
  function buildSections() {
    const template = qs("#admin-section-template");
    if (!template) return;
    const fragment = document.createDocumentFragment();
    PERMISSIONS.forEach(([key]) => {
      const section = template.content.firstElementChild.cloneNode(true);
      section.id = `section-${key}`;
      fragment.appendChild(section);
    });
    root.replaceChildren(fragment);
  }

  // Gắn các sự kiện nền của trang (menu, đăng xuất, đóng modal...).
  function bindBaseEvents() {
    nav.addEventListener("click", event => {
      const button = event.target.closest("button[data-section]");

      if (!button || button.disabled) {
        return;
      }

      showSection(button.dataset.section);
    });

    qs("#backWebsite").addEventListener("click", () => {
      location.href = "../Người Dùng/html/index.html";
    });

    qs("#logoutAdmin").addEventListener("click", () => {
      const current = currentUser();

      clearUser();

      if (current) {
        addLoginHistory("Đăng xuất", current);
      }

      location.href = "../Người Dùng/html/index.html";
    });
  }

  // Hiển thị một mục chức năng và ẩn các mục còn lại.
  function showSection(key) {
    if (!key || !allowed.has(key)) {
      return;
    }

    qsa(".admin-nav button").forEach(button => {
      button.classList.toggle("active", button.dataset.section === key);
    });

    qsa(".admin-section").forEach(section => {
      section.classList.remove("active");
    });

    qs(`#section-${key}`)?.classList.add("active");

    const permission = PERMISSIONS.find(item => item[0] === key);
    qs("#sectionTitle").textContent = permission?.[1] || "Quản trị";

    renderSection(key);
  }

  // Vẽ lại toàn bộ các mục chức năng.
  function renderAll() {
    PERMISSIONS.forEach(([key]) => {
      if (allowed.has(key)) {
        renderSection(key);
      }
    });
  }

  // Chọn hàm render phù hợp để vẽ nội dung của một mục.
  function renderSection(key) {
    data = getData();

    const host = qs(`#section-${key}`);

    if (!host || !allowed.has(key)) {
      return;
    }

    const renderer = {
      dashboard: renderDashboard,
      students: renderStudents,
      teachers: renderTeachers,
      courses: renderCourses,
      classes: renderClasses,
      rooms: renderRooms,
      attendance: renderAttendance,
      leave: renderLeave,
      tests: renderTests,
      results: renderResults,
      care: () => renderTickets("care"),
      complaints: () => renderTickets("complaint"),
      staff: renderStaff,
      payroll: renderPayroll,
      permissions: renderPermissions,
      accounts: renderAccounts,
      loginHistory: renderLoginHistory,
      reports: renderReports
    };

    renderer[key]?.(host);
  }

  // Trả về biểu tượng (icon) tương ứng với khóa mục.
  function icon(key) {
    const icons = {
      dashboard: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
      students: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M17 11a3 3 0 0 0 0-6M17 14a5 5 0 0 1 4 4"/>',
      teachers: '<circle cx="12" cy="7" r="3"/><path d="M5 21a7 7 0 0 1 14 0M17 4l3 2-2 2"/>',
      courses: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5V21M8 7h8M8 11h8"/>',
      classes: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
      rooms: '<path d="M5 21V4h14v17M5 8h14M9 21v-4h6v4"/>',
      attendance: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
      leave: '<path d="M6 3h12v18H6z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
      tests: '<path d="M6 3h12v18H6z"/><path d="m9 8 1.5 1.5L14 6M9 13h6M9 17h6"/>',
      results: '<path d="M5 19V9M12 19V5M19 19v-8"/><path d="M3 19h18"/>',
      care: '<path d="M5 5h14v11H8l-3 3z"/><path d="M8 9h8M8 12h5"/>',
      complaints: '<path d="M12 4 21 20H3z"/><path d="M12 9v5M12 17h.01"/>',
      staff: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a5 5 0 0 1 10 0M14 20a4 4 0 0 1 7 0"/>',
      payroll: '<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M8 10h8M8 14h3"/><circle cx="16" cy="14" r="1.5"/>',
      permissions: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      accounts: '<circle cx="12" cy="8" r="3"/><path d="M5 21a7 7 0 0 1 14 0"/>',
      loginHistory: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      reports: '<path d="M5 20V10M12 20V5M19 20v-8"/><path d="M3 20h18"/>'
    };

    return `
      <span class="nav-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          ${icons[key] || '<circle cx="12" cy="12" r="3"/>'}
        </svg>
      </span>`;
  }

