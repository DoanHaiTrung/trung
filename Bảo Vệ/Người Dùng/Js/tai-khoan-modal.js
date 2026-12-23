// Hộp thoại tài khoản dùng chung cho mọi trang: đăng nhập, đăng ký, quên mật khẩu.
(function () {
  // Tạo (hoặc lấy) hộp thoại tài khoản từ template.
  function modal() {
    let element = qs("#accountModal");

    if (element) return element;

    const template = qs("#account-modal-template");
    if (!template) return null;

    element = document.createElement("div");
    element.id = "accountModal";
    element.className = "account-modal";
    element.appendChild(template.content.cloneNode(true));

    document.body.appendChild(element);
    bind(element);
    return element;
  }

  // Hiển thị thông báo trong hộp thoại tài khoản.
  function message(text, type = "") {
    const box = qs("#accountMessage");

    if (!box) return;

    box.textContent = text;
    box.className = "account-message " + type;
  }

  // Chuyển giữa các tab đăng nhập, đăng ký, quên mật khẩu.
  function tab(name) {
    const element = modal();
    const register = name === "register";
    const forgot = name === "forgot";

    element.querySelectorAll("[data-account-tab]").forEach(button => {
      if (button.closest(".account-tabs")) {
        button.classList.toggle("active", button.dataset.accountTab === name);
      }
    });

    qs(".account-tabs", element).classList.toggle("hidden", forgot);
    qs(".account-welcome", element).textContent = forgot
      ? "Khôi phục mật khẩu"
      : "Chào mừng trở lại Yuna";

    qs("#loginForm", element).classList.toggle("hidden", register || forgot);
    qs("#registerForm", element).classList.toggle("hidden", !register);
    qs("#forgotForm", element).classList.toggle("hidden", !forgot);

    if (forgot) {
      resetForgot();
    }

    const courseHint = qs("#registerCourseHint", element);
    if (courseHint) {
      const pendingCourse = localStorage.getItem(MK.pending);
      const course = pendingCourse ? courseById(pendingCourse) : null;
      courseHint.textContent = course
        ? `Bạn đang đăng ký tài khoản để đăng ký khóa: ${course.name}.`
        : "";
      courseHint.classList.toggle("hidden", !course);
    }

    message("");
  }

  // ---------- Khôi phục mật khẩu ----------
  let resetSession = null; // { email, code, expires } — chỉ giữ trong bộ nhớ

  // Đặt lại trạng thái form quên mật khẩu.
  function resetForgot() {
    resetSession = null;

    const form = qs("#forgotForm");
    if (!form) return;

    form.reset();
    qs("#forgotStepEmail", form).classList.remove("hidden");
    qs("#forgotStepReset", form).classList.add("hidden");
    qs("#forgotIntro", form).classList.remove("hidden");

    const loginEmail = qs('#loginForm input[name="email"]')?.value.trim();
    if (loginEmail) {
      qs('input[name="email"]', form).value = loginEmail;
    }
  }

  // Tạo và hiển thị mã xác nhận đặt lại mật khẩu.
  function sendResetCode(email) {
    const account = getAccounts().find(item =>
      String(item.email).trim().toLowerCase() === email
    );

    if (!account) {
      message("Không tìm thấy tài khoản với email này.", "error");
      return false;
    }

    if (account.active === false) {
      message("Tài khoản đang bị tạm dừng. Vui lòng liên hệ quản trị viên.", "error");
      return false;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    resetSession = { email, code, expires: Date.now() + 10 * 60 * 1000 };

    const form = qs("#forgotForm");
    qs("#forgotStepEmail", form).classList.add("hidden");
    qs("#forgotIntro", form).classList.add("hidden");
    qs("#forgotStepReset", form).classList.remove("hidden");
    qs("#forgotCodeBox", form).innerHTML =
      `Mã xác nhận của bạn: <b>${code}</b><small>Bản demo hiển thị mã trực tiếp. Khi chạy thật, mã sẽ gửi qua email. Mã có hiệu lực 10 phút.</small>`;
    qs('input[name="code"]', form).value = "";
    qs('input[name="code"]', form).focus();

    message(`Đã tạo mã xác nhận cho ${email}.`, "info");
    return true;
  }

  // Kiểm tra mã và đặt mật khẩu mới.
  function submitReset(form) {
    const fd = new FormData(form);
    const code = String(fd.get("code") || "").trim();
    const next = String(fd.get("newPassword") || "");
    const confirm = String(fd.get("confirmPassword") || "");

    if (!resetSession || Date.now() > resetSession.expires) {
      message("Mã xác nhận đã hết hạn. Hãy gửi lại mã.", "error");
      return;
    }

    if (code !== resetSession.code) {
      message("Mã xác nhận chưa đúng.", "error");
      return;
    }

    if (next.length < 6) {
      message("Mật khẩu mới cần có ít nhất 6 ký tự.", "error");
      return;
    }

    if (next !== confirm) {
      message("Mật khẩu nhập lại chưa khớp.", "error");
      return;
    }

    const accounts = getAccounts();
    const account = accounts.find(item =>
      String(item.email).trim().toLowerCase() === resetSession.email
    );

    if (!account) {
      message("Không tìm thấy tài khoản.", "error");
      return;
    }

    account.password = next;
    saveAccounts(accounts);

    const email = resetSession.email;
    resetSession = null;

    tab("login");
    qs('#loginForm input[name="email"]').value = email;
    qs('#loginForm input[name="password"]').value = "";
    qs('#loginForm input[name="password"]').focus();
    message("Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.", "info");
  }

  // Mở hộp thoại tài khoản ở tab chỉ định.
  function open(name = "login", pendingCourse = "") {
    const element = modal();

    if (pendingCourse) {
      localStorage.setItem(MK.pending, pendingCourse);
    }

    tab(name);
    element.classList.add("open");

    setTimeout(() => {
      qs(name === "login" ? "#loginForm input" : "#registerForm input")?.focus();
    }, 60);
  }

  // Đóng hộp thoại tài khoản.
  function close() {
    qs("#accountModal")?.classList.remove("open");
  }

  // Hộp xác nhận dùng chung: Hủy -> đóng; nút chính -> chạy onOk.
  function confirmDialog(options = {}) {
    const {
      title = "Xác nhận",
      text = "",
      okText = "OK",
      cancelText = "Hủy",
      onOk = () => {}
    } = options;

    qs("#loginRequiredModal")?.remove();

    const box = document.createElement("div");
    box.id = "loginRequiredModal";
    box.className = "login-required-modal";
    box.innerHTML = `
      <div class="login-required-backdrop" data-login-cancel></div>
      <div class="login-required-dialog" role="alertdialog" aria-modal="true" aria-labelledby="loginRequiredTitle">
        <h3 id="loginRequiredTitle">${esc(title)}</h3>
        <p>${esc(text)}</p>
        <div class="login-required-actions">
          <button type="button" class="login-required-cancel" data-login-cancel>${esc(cancelText)}</button>
          <button type="button" class="login-required-ok" data-login-ok>${esc(okText)}</button>
        </div>
      </div>`;

    document.body.appendChild(box);

    function dismiss() {
      document.removeEventListener("keydown", onKey);
      box.remove();
    }

    function onKey(event) {
      if (event.key === "Escape") dismiss();
    }

    document.addEventListener("keydown", onKey);

    box.addEventListener("click", event => {
      if (event.target.closest("[data-login-cancel]")) {
        dismiss();
        return;
      }

      if (event.target.closest("[data-login-ok]")) {
        dismiss();
        onOk();
      }
    });

    qs("[data-login-ok]", box)?.focus();
  }

  // Chưa đăng nhập: Hủy -> đóng; OK -> mở hộp đăng nhập như bình thường.
  function requireLogin(options = {}) {
    const {
      courseId = "",
      text = "Hãy đăng nhập để thực hiện."
    } = options;

    confirmDialog({
      title: "Yêu cầu đăng nhập",
      text,
      okText: "OK",
      cancelText: "Hủy",
      onOk: () => open("login", courseId)
    });
  }

  // Xử lý điều hướng sau khi đăng nhập/đăng ký thành công.
  function postAuth() {
    const pendingCourse = localStorage.getItem(MK.pending);

    if (pendingCourse) {
      localStorage.removeItem(MK.pending);
      location.href = `chi-tiet-khoa-hoc.html?id=${encodeURIComponent(pendingCourse)}`;
      return;
    }

    if (localStorage.getItem(MK.pendingTest) === "1") {
      localStorage.removeItem(MK.pendingTest);
      location.href = "bai-test.html?start=1";
      return;
    }

    if (location.pathname.split("/").pop() !== "index.html") {
      location.href = "index.html";
      return;
    }

    close();
    buildHeader();
  }

  // Gắn các sự kiện click và submit cho hộp thoại tài khoản.
  function bind(element) {
    element.addEventListener("click", event => {
      const tabButton = event.target.closest("[data-account-tab]");

      if (tabButton) {
        tab(tabButton.dataset.accountTab);
      }

      if (event.target.closest("[data-close-account]")) {
        close();
      }

      if (event.target.closest("[data-forgot]")) {
        tab("forgot");
        setTimeout(() => qs('#forgotForm input[name="email"]')?.focus(), 60);
      }

      if (event.target.closest("[data-forgot-resend]")) {
        if (resetSession) sendResetCode(resetSession.email);
      }

      if (event.target.closest("[data-show-new]")) {
        const input = qs('input[name="newPassword"]', qs("#forgotForm"));
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        event.target.closest("[data-show-new]").textContent = show ? "Ẩn" : "Hiện";
      }

      const loginShow = event.target.closest("[data-show-login]");

      if (loginShow) {
        const input = qs('input[name="password"]', qs("#loginForm"));
        input.type = input.type === "password" ? "text" : "password";
      }

      const registerShow = event.target.closest("[data-show-reg]");

      if (registerShow) {
        const input = qs('input[name="password"]', qs("#registerForm"));
        input.type = input.type === "password" ? "text" : "password";
      }
    });

    qs("#showLoginPassword", element)?.addEventListener("change", event => {
      const input = qs('input[name="password"]', qs("#loginForm"));
      input.type = event.target.checked ? "text" : "password";
    });

    qs("#forgotForm", element).addEventListener("submit", event => {
      event.preventDefault();

      const form = event.currentTarget;
      const inReset = !qs("#forgotStepReset", form).classList.contains("hidden");

      if (inReset) {
        submitReset(form);
        return;
      }

      const email = String(new FormData(form).get("email") || "").trim().toLowerCase();

      if (!email || !email.includes("@")) {
        message("Vui lòng nhập email hợp lệ.", "error");
        return;
      }

      sendResetCode(email);
    });

    qs("#loginForm", element).addEventListener("submit", event => {
      event.preventDefault();

      const formData = new FormData(event.currentTarget);
      const email = String(formData.get("email")).trim().toLowerCase();
      const password = String(formData.get("password"));
      let account = getAccounts().find(item => {
        return String(item.email).trim().toLowerCase() === email && String(item.password) === password;
      });

      // Luôn bảo đảm tài khoản quản trị mặc định có thể đăng nhập ngay cả khi
      // localStorage của trình duyệt đang chứa dữ liệu cũ từ phiên bản trước.
      const adminExists = getAccounts().some(item =>
        String(item.email).trim().toLowerCase() === "admin@gmail.com"
      );

      if (!account && !adminExists && email === "admin@gmail.com" && password === "Mduyen952004") {
        account = {
          email: "admin@gmail.com",
          password: "Mduyen952004",
          name: "Vũ Thị Mỹ Duyên",
          role: "admin"
        };
        const accounts = getAccounts();
        const index = accounts.findIndex(item => String(item.email).toLowerCase() === email);
        if (index >= 0) accounts[index] = account;
        else accounts.push(account);
        saveAccounts(accounts);
      }

      if (!account) {
        message("Email hoặc mật khẩu chưa đúng.", "error");
        return;
      }

      // Chặn đăng nhập ngay khi quản trị viên tạm ngưng tài khoản.
      if (account.active === false) {
        message("Tài khoản đang bị tạm dừng. Vui lòng liên hệ quản trị viên.", "error");
        return;
      }

      setUser(account);
      addLoginHistory("Đăng nhập", account);
      sessionStorage.setItem("yuna_welcome_toast", "1");

      if (["admin", "staff", "accountant"].includes(account.role)) {
        location.href = "../../Quan Tri/quan-tri.html";
        return;
      }

      postAuth();
    });

    qs("#registerForm", element).addEventListener("submit", event => {
      event.preventDefault();

      const formData = new FormData(event.currentTarget);
      const accounts = getAccounts();
      const email = String(formData.get("email")).trim().toLowerCase();

      if (accounts.some(account => account.email.toLowerCase() === email)) {
        message("Email đã tồn tại. Hãy đăng nhập.", "error");
        return;
      }

      const data = getData();
      const student = {
        id: uid("stu-"),
        name: String(formData.get("name")).trim(),
        email,
        phone: String(formData.get("phone")).trim(),
        language: "",
        goal: "",
        status: "Chưa đăng ký khóa học",
        verified: false,
        joinedAt: today()
      };
      const account = {
        email,
        password: String(formData.get("password")),
        name: student.name,
        role: "guest",
        studentId: student.id,
        active: true
      };

      data.students.push(student);
      accounts.push(account);

      saveData(data);
      saveAccounts(accounts);
      setUser(account);
      addActivity(`${account.name} tạo tài khoản khách`);
      postAuth();
    });
  }

  // Xóa phiên ngay; ghi lịch sử sau khi giao diện đã chuyển sang trạng thái đăng xuất.
  function logout() {
    const user = currentUser();
    if (user) {
      try { sessionStorage.setItem("yuna_pending_logout", JSON.stringify(user)); } catch (_) {}
    }

    clearUser();
    localStorage.removeItem(MK.pending);

    if (location.pathname.split("/").pop() !== "index.html") {
      location.replace("index.html");
      return;
    }

    buildHeader();
    setTimeout(flushPendingLogout, 0);
  }

  // Hoàn tất ghi lịch sử nền, không chặn thao tác đăng xuất.
  function flushPendingLogout() {
    let user = null;
    try {
      user = JSON.parse(sessionStorage.getItem("yuna_pending_logout") || "null");
      if (user) sessionStorage.removeItem("yuna_pending_logout");
    } catch (_) {}
    if (user) addLoginHistory("Đăng xuất", user);
  }

  // Xuất các hàm của hộp thoại tài khoản ra window.AccountUI.
  window.AccountUI = {
    open,
    close,
    logout,
    requireLogin,
    confirmDialog
  };

  // Gắn sự kiện mở hộp thoại và tự mở khi URL có #account.
  document.addEventListener("DOMContentLoaded", () => {
    flushPendingLogout();
    document.body.addEventListener("click", event => {
      const trigger = event.target.closest("[data-open-account]");

      if (trigger) {
        open(trigger.dataset.openAccount || "login");
      }
    });

    if (location.hash === "#account") {
      setTimeout(() => open("login"), 120);
    }
  });
})();
