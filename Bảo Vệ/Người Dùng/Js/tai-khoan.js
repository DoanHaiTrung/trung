// Tài khoản và phiên đăng nhập: vai trò, danh sách tài khoản, người dùng hiện tại, lịch sử đăng nhập, tài khoản Khách.
// Cần nạp sau kho-du-lieu.js.

// Tên hiển thị của các vai trò.
const ROLE_NAME = {
  admin: "Quản trị viên",
  staff: "Nhân viên",
  accountant: "Kế toán",
  teacher: "Giáo viên",
  student: "Học viên",
  guest: "Khách"
};

// Khách = tài khoản chưa đăng ký khóa học nào. Đăng ký khóa đầu tiên -> Học viên.
const MEMBER_ROLES = ["guest", "student"];

// Kiểm tra vai trò khách/học viên.
function isMemberRole(role) {
  return MEMBER_ROLES.includes(role);
}

// Lấy tên hiển thị của vai trò.
function roleName(role) {
  return ROLE_NAME[role] || role;
}

// Đọc danh sách tài khoản.
function getAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem(MK.accounts) || "[]");
    // Tương thích dữ liệu cũ: tài khoản chưa có active mặc định là đang hoạt động.
    return Array.isArray(accounts)
      ? accounts.map(account => ({
          active: account.active !== false,
          ...account
        }))
      : [];
  } catch (error) {
    return [];
  }
}

// Lưu danh sách tài khoản.
function saveAccounts(accounts) {
  localStorage.setItem(MK.accounts, JSON.stringify(accounts));
}

// Nạp tài khoản demo và đồng bộ tài khoản với hồ sơ học viên.
function seedAccounts() {
  const demoAccounts = clone(window.YUNA_DEMO?.accounts || []);
  if (!demoAccounts.length) return;

  const admin = demoAccounts.find(account => account.role === "admin");
  const accounts = getAccounts();

  if (!accounts.length) {
    saveAccounts(demoAccounts);
    return;
  }

  let changed = false;
  demoAccounts.forEach(demoAccount => {
    const email = String(demoAccount.email || "").toLowerCase();
    const existing = accounts.find(account => String(account.email || "").toLowerCase() === email);

    if (!existing) {
      accounts.push(demoAccount);
      changed = true;
      return;
    }

    if (demoAccount.studentId && !existing.studentId) {
      existing.studentId = demoAccount.studentId;
      changed = true;
    }
    if (demoAccount.teacherId && !existing.teacherId) {
      existing.teacherId = demoAccount.teacherId;
      changed = true;
    }
    if (demoAccount.staffId && !existing.staffId) {
      existing.staffId = demoAccount.staffId;
      changed = true;
    }
  });

  if (admin && !accounts.some(account => String(account.email || "").toLowerCase() === String(admin.email).toLowerCase())) {
    accounts.unshift(admin);
    changed = true;
  }

  accounts.forEach(account => {
    if (!account.studentId) return;
    const student = window.YUNA_DEMO?.data?.students?.find(item => item.id === account.studentId);
    if (student && account.name !== student.name) {
      account.name = student.name;
      changed = true;
    }
  });

  if (changed) saveAccounts(accounts);
}

// Lấy người dùng đang đăng nhập.
function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(MK.user) || "null");
  } catch (error) {
    return null;
  }
}

// Đồng bộ phiên đăng nhập với danh sách tài khoản (nguồn dữ liệu chính).
// Khi tên / vai trò / mật khẩu / trạng thái đổi trong trang Tài khoản,
// phiên đang đăng nhập sẽ tự cập nhật theo.
function refreshSessionUser() {
  const session = currentUser();
  if (!session) return null;

  const email = String(session.email || "").trim().toLowerCase();
  const account = getAccounts().find(item =>
    String(item.email || "").trim().toLowerCase() === email
  );

  if (!account) return session;

  if (account.active === false) {
    clearUser();
    return null;
  }

  const fresh = { ...account };

  if (JSON.stringify(fresh) !== JSON.stringify(session)) {
    setUser(fresh);
  }

  return fresh;
}

// Cập nhật 1 tài khoản trong danh sách và đồng bộ phiên đăng nhập nếu là chính họ.
function patchAccount(email, patch) {
  const key = String(email || "").trim().toLowerCase();
  const accounts = getAccounts();
  const account = accounts.find(item =>
    String(item.email || "").trim().toLowerCase() === key
  );

  if (!account) return null;

  Object.assign(account, patch);
  saveAccounts(accounts);

  const session = currentUser();
  if (session && String(session.email || "").trim().toLowerCase() === key) {
    setUser({ ...account });
  }

  return account;
}

// Khách có khóa học -> Học viên; Học viên chưa có khóa nào -> Khách.
function syncAccountRoles() {
  const data = getData();
  const accounts = getAccounts();
  let changed = false;

  accounts.forEach(account => {
    if (!isMemberRole(account.role) || !account.studentId) return;

    const enrolled = data.enrollments.some(item =>
      item.studentId === account.studentId && item.status !== "cancelled"
    );
    const next = enrolled ? "student" : "guest";

    if (account.role !== next) {
      account.role = next;
      changed = true;
    }
  });

  if (changed) saveAccounts(accounts);
}

// Lưu phiên đăng nhập.
function setUser(user) {
  localStorage.setItem(MK.user, JSON.stringify(user));
  localStorage.setItem(MK.login, "1");
}

// Xóa phiên đăng nhập.
function clearUser() {
  localStorage.removeItem(MK.user);
  localStorage.removeItem(MK.login);
}

// Kiểm tra đã đăng nhập chưa.
function isLogged() {
  return Boolean(currentUser()) && localStorage.getItem(MK.login) === "1";
}

// Khách = vừa đăng ký tài khoản, chưa chọn khóa học nào.
function isGuestUser(user = currentUser()) {
  return Boolean(user) && user.role === "guest";
}

// Khối hướng dẫn hiển thị thay cho các khu vực chỉ dành cho học viên.
function guestAreaNotice(areaName) {
  return `
    <div class="guest-panel">
      <span class="guest-panel-badge">Tài khoản Khách</span>
      <h3>Bạn chưa chọn khóa học nào</h3>
      <p>
        Khu vực <b>${esc(areaName)}</b> sẽ mở sau khi bạn đăng ký khóa học đầu tiên.
        Trong lúc này bạn vẫn có thể xem khóa học, làm bài test trình độ và cập nhật hồ sơ cá nhân.
      </p>
      <div class="guest-panel-actions">
        <a class="btn primary small" href="khoa-hoc.html">Chọn khóa học →</a>
        <a class="btn small" href="bai-test.html">Làm bài test trình độ</a>
        <a class="btn small" href="thong-tin-hoc-vien.html">Cập nhật hồ sơ</a>
      </div>
    </div>`;
}

// Ghi lịch sử đăng nhập.
function addLoginHistory(action, account = currentUser()) {
  if (!account) return;

  const data = getData();

  data.loginHistory.unshift({
    id: uid("login-"),
    name: account.name || "—",
    email: account.email || "—",
    role: account.role || "—",
    action,
    time: new Date().toISOString()
  });

  data.loginHistory = data.loginHistory.slice(0, 200);
  saveData(data);
}

// Khi tải trang: tạo tài khoản mẫu, đồng bộ vai trò và phiên đăng nhập.
document.addEventListener("DOMContentLoaded", () => {
  seedAccounts();
  syncAccountRoles();
  refreshSessionUser();
});
