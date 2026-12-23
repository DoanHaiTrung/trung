// Header: dựng thanh menu và menu người dùng từ #site-header-template theo tài khoản đăng nhập.
// Cần nạp sau tai-khoan.js.

// Dựng header và menu theo người dùng đăng nhập.
function buildHeader() {
  const host = qs("#header");
  const template = qs("#site-header-template");
  if (!host || !template) return;

  const page = location.pathname.split("/").pop() || "index.html";
  const user = currentUser();
  const fragment = template.content.cloneNode(true);
  fragment.querySelectorAll("[data-page-link]").forEach(link => {
    link.classList.toggle("active", link.dataset.pageLink === page);
  });

  const accountArea = fragment.querySelector("#headerAccountArea");
  if (!user) {
    const button = document.createElement("button");
    button.className = "header-account";
    button.type = "button";
    button.dataset.openAccount = "login";
    button.textContent = "👤 Đăng nhập / Đăng ký";
    accountArea.appendChild(button);
  } else {
    const wrap = document.createElement("div");
    wrap.className = "account-user-wrap";

    const userButton = document.createElement("button");
    userButton.className = "header-user-button";
    userButton.id = "headerUserButton";
    userButton.type = "button";
    const avatar = document.createElement("span");
    avatar.className = "user-avatar";
    if (user.avatar) {
      const image = document.createElement("img");
      image.src = user.avatar;
      image.alt = "Ảnh đại diện";
      avatar.appendChild(image);
    } else {
      avatar.textContent = (user.name || "M")[0].toUpperCase();
    }
    const name = document.createElement("span");
    name.className = "user-name";
    name.textContent = user.name || "";
    const caret = document.createElement("span");
    caret.textContent = "⌄";
    userButton.append(avatar, name, caret);

    const logout = document.createElement("button");
    logout.className = "header-logout";
    logout.id = "headerLogout";
    logout.type = "button";
    logout.textContent = "Đăng xuất";

    const dropdown = document.createElement("div");
    dropdown.className = "user-dropdown";
    dropdown.id = "userDropdown";
    const head = document.createElement("div");
    head.className = "user-dropdown-head";
    const strong = document.createElement("strong");
    strong.textContent = user.name || "";
    const small = document.createElement("small");
    small.textContent = roleName(user.role) + (isGuestUser(user) ? " · chưa chọn khóa học" : "");
    head.append(strong, small);
    dropdown.appendChild(head);

    const links = [{ href: "thong-tin-hoc-vien.html", label: "👤 Thông tin cá nhân" }];
    if (isGuestUser(user)) links.push(
      { href: "khoa-hoc.html", label: "🎓 Chọn khóa học" },
      { href: "bai-test.html", label: "🧪 Bài test trình độ" }
    );
    if (user.role === "student" && hasEnrollment(user.studentId)) links.push(
      { href: "khoa-hoc-cua-toi.html", label: "📚 Khóa học của tôi" },
      { href: "lich-hoc.html", label: "📅 Theo dõi lịch học" },
      { href: "thong-bao.html", label: "🔔 Thông báo" },
      { href: "xin-nghi.html", label: "📝 Xin nghỉ / Đơn mẫu" }
    );
    if (user.role === "teacher") links.push(
      { href: "giao-vien.html", label: "🧑‍🏫 Trang giáo viên" },
      { href: "lich-day.html", label: "📅 Lịch dạy" },
      { href: "diem-danh.html", label: "✅ Điểm danh" },
      { href: "theo-doi-hoc-sinh.html", label: "📈 Theo dõi học sinh" },
      { href: "xin-nghi.html", label: "📝 Xin nghỉ / Đơn mẫu" }
    );
    if (["admin", "staff", "accountant"].includes(user.role)) links.push(
      { href: "../../Quan Tri/quan-tri.html", label: "⚙ Khu vực quản trị" }
    );

    links.forEach(item => {
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.label;
      dropdown.appendChild(link);
    });

    const dropdownLogout = document.createElement("button");
    dropdownLogout.className = "user-dropdown-logout";
    dropdownLogout.id = "dropdownLogout";
    dropdownLogout.type = "button";
    dropdownLogout.textContent = "Đăng xuất";
    dropdown.appendChild(dropdownLogout);
    wrap.append(userButton, logout, dropdown);
    accountArea.appendChild(wrap);
  }

  host.replaceChildren(fragment);
  qs("#menuBtn")?.addEventListener("click", () => qs("#mainNav")?.classList.toggle("open"));
  qs("#headerUserButton")?.addEventListener("click", event => {
    event.stopPropagation();
    qs("#userDropdown")?.classList.toggle("open");
  });
  qs("#headerLogout")?.addEventListener("click", () => window.AccountUI?.logout());
  qs("#dropdownLogout")?.addEventListener("click", () => window.AccountUI?.logout());

  if (!window.__mermaidHeaderClickBound) {
    document.addEventListener("click", event => {
      if (!event.target.closest(".account-user-wrap")) qs("#userDropdown")?.classList.remove("open");
    });
    window.__mermaidHeaderClickBound = true;
  }
}

// Dựng header khi tải trang.
document.addEventListener("DOMContentLoaded", () => {
  buildHeader();
});
