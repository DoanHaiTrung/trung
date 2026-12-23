// Bảng lương, lịch sử đăng nhập, quản lý tài khoản và phân quyền trong trang quản trị.
  // Vẽ màn hình bảng lương nhân sự.
  function renderPayroll(host) {
    const month = new Date().toISOString().slice(0, 7);
    const payrollRows = data.staff.map(staff => {
      const record = data.payroll.find(
        item => item.staffId === staff.id && item.month === month
      ) || {
        workDays: 26,
        allowance: Number(staff.allowance) || 0,
        deduction: Number(staff.deduction) || 0
      };

      const net = calculateSalary(staff, record);

      return `
        <tr data-payroll-row="${staff.id}">
          <td>
            <b>${esc(staff.name)}</b><br>
            <span class="muted">${esc(roleName(staff.role))}</span>
          </td>
          <td>${money(staff.baseSalary)}</td>
          <td>
            <input class="payroll-number" data-payroll-days value="${record.workDays}" min="0" max="31" type="number">
          </td>
          <td>
            <input class="payroll-number" data-payroll-allowance value="${record.allowance}" min="0" type="number">
          </td>
          <td>
            <input class="payroll-number" data-payroll-deduction value="${record.deduction}" min="0" type="number">
          </td>
          <td data-payroll-net>${money(net)}</td>
        </tr>`;
    }).join("");

    host.innerHTML = panel(
      "Tính lương nhân viên",
      `
      <div class="toolbar">
        <label>Tháng <input id="payrollMonth" type="month" value="${month}"></label>
        <button class="admin-btn primary" id="calculatePayroll">Tính lương</button>
        <button class="admin-btn danger" id="clearPayroll">Xóa dữ liệu tháng</button>
      </div>

      <div class="access-note">
        Lương thực nhận = lương cơ bản × ngày công / 26 + phụ cấp − khấu trừ.
      </div>

      <div class="table-wrap">
        <table class="data-table" id="payrollTable">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Lương cơ bản</th>
              <th>Ngày công</th>
              <th>Phụ cấp</th>
              <th>Khấu trừ</th>
              <th>Thực nhận</th>
            </tr>
          </thead>
          <tbody>${payrollRows}</tbody>
        </table>
      </div>`
    );

    const table = qs("#payrollTable", host);

    const recalculate = () => {
      qsa("[data-payroll-row]", table).forEach(row => {
        const staff = data.staff.find(item => item.id === row.dataset.payrollRow);
        if (!staff) return;

        const record = {
          workDays: Number(qs("[data-payroll-days]", row)?.value) || 0,
          allowance: Number(qs("[data-payroll-allowance]", row)?.value) || 0,
          deduction: Number(qs("[data-payroll-deduction]", row)?.value) || 0
        };

        qs("[data-payroll-net]", row).textContent = money(
          calculateSalary(staff, record)
        );
      });
    };

    qsa(".payroll-number", host).forEach(input => {
      input.addEventListener("input", recalculate);
    });

    qs("#clearPayroll", host)?.addEventListener("click", () => {
      const selectedMonth = qs("#payrollMonth", host).value || month;
      if (!confirm(`Xóa toàn bộ dữ liệu lương tháng ${selectedMonth}?`)) return;
      data.payroll = data.payroll.filter(item => item.month !== selectedMonth);
      saveData(data);
      addActivity(`${user.name} xoá dữ liệu lương tháng ${selectedMonth}`);
      renderSection("payroll");
    });

    qs("#calculatePayroll", host)?.addEventListener("click", () => {
      const selectedMonth = qs("#payrollMonth", host).value || month;

      data.staff.forEach(staff => {
        const row = qs(`[data-payroll-row="${staff.id}"]`, host);
        if (!row) return;

        const record = {
          id: uid("pay-"),
          staffId: staff.id,
          month: selectedMonth,
          workDays: Number(qs("[data-payroll-days]", row).value) || 0,
          allowance: Number(qs("[data-payroll-allowance]", row).value) || 0,
          deduction: Number(qs("[data-payroll-deduction]", row).value) || 0
        };

        record.netSalary = calculateSalary(staff, record);

        data.payroll = data.payroll.filter(
          item => !(item.staffId === staff.id && item.month === selectedMonth)
        );
        data.payroll.push(record);
      });

      saveData(data);
      addActivity(`${user.name} đã tính lương tháng ${selectedMonth}`);
      renderSection("payroll");
    });

    managementTools(host, "bang-luong", "Tìm tên nhân viên, vai trò...");
  }

  // Tính lương của một nhân sự từ bản ghi chấm công.
  function calculateSalary(staff, record) {
    const baseSalary = Number(staff.baseSalary) || 0;
    const workDays = Math.max(0, Math.min(31, Number(record.workDays) || 0));
    const allowance = Number(record.allowance) || 0;
    const deduction = Number(record.deduction) || 0;

    return Math.round((baseSalary / 26) * workDays + allowance - deduction);
  }

// Login history
  function renderLoginHistory(host) {
    if (user.role !== "admin") {
      return;
    }

    const rows = data.loginHistory.map(item => `
      <tr>
        <td>${esc(item.name)}</td>
        <td>${esc(item.email)}</td>
        <td>${esc(roleName(item.role))}</td>
        <td>${esc(item.action)}</td>
        <td>${new Date(item.time).toLocaleString("vi-VN")}</td>
      </tr>`).join("");

    host.innerHTML = panel(
      "Lịch sử đăng nhập",
      `
      <div class="access-note">
        Chỉ quản trị viên mới nhìn thấy lịch sử đăng nhập và đăng xuất.
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Hoạt động</th>
              <th>Thời gian</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="5"><div class="empty-admin">Chưa có lịch sử.</div></td></tr>`}
          </tbody>
        </table>
      </div>`
    );

    managementTools(host, "lich-su-dang-nhap", "Tìm tên, email, vai trò...");
  }

// Accounts
  function renderAccounts(host) {
    // Khách <-> Học viên tự cập nhật theo việc đã đăng ký khóa học hay chưa.
    syncAccountRoles();

    if (user.role !== "admin") {
      host.innerHTML = panel(
        "Tài khoản hệ thống",
        `<div class="access-note">
          Chỉ quản trị viên mới có quyền xem, sửa, xoá và đổi trạng thái toàn bộ tài khoản.
        </div>`
      );
      return;
    }

    const accounts = getAccounts();

    function linkedText(account) {
      if (account.studentId) {
        const item = data.students.find(student => student.id === account.studentId);
        return item
          ? `${esc(item.name)} · ${item.verified ? "đã xác thực" : "chưa xác thực"}`
          : "Hồ sơ không còn tồn tại";
      }
      if (account.teacherId) {
        const item = data.teachers.find(teacher => teacher.id === account.teacherId);
        return item ? `Giáo viên · ${esc(item.name)}` : "Giáo viên · Hồ sơ không còn tồn tại";
      }
      if (account.staffId) {
        const item = data.staff.find(staff => staff.id === account.staffId);
        return item ? `${esc(roleName(item.role))} · ${esc(item.name)}` : "Nhân sự · Hồ sơ không còn tồn tại";
      }
      return account.role === "admin" ? "Quản trị hệ thống" : "—";
    }

    function row(account) {
      const active = account.active !== false;
      return `
        <tr data-account-row="${esc(account.email)}">
          <td><b>${esc(account.name || "Chưa đặt tên")}</b></td>
          <td>${esc(account.email || "—")}</td>
          <td>
            <div class="account-password-cell">
              <input class="account-password" type="password" value="${esc(account.password || "")}" readonly>
              <button type="button" class="admin-btn admin-btn-small account-password-toggle" data-password-toggle>Hiện</button>
            </div>
          </td>
          <td><span class="pill">${esc(roleName(account.role))}</span></td>
          <td>${linkedText(account)}</td>
          <td>
            <span class="pill ${active ? "green" : "red"}">
              ${active ? "Đang hoạt động" : "Tạm dừng"}
            </span>
          </td>
          <td>
            <div class="actions">
              <button class="admin-btn" data-edit-account="${esc(account.email)}">Sửa</button>
              <button class="admin-btn ${active ? "danger" : "success"}" data-toggle-account="${esc(account.email)}">
                ${active ? "Tạm dừng" : "Kích hoạt"}
              </button>
              <button class="admin-btn danger" data-delete-account="${esc(account.email)}">Xóa</button>
            </div>
          </td>
        </tr>`;
    }

    host.innerHTML = panel(
      "Tất cả tài khoản",
      `
      <div class="toolbar">
        <input id="accountSearch" placeholder="Tìm tên, email, vai trò, trạng thái">
        <select id="accountRoleFilter">
          <option value="all">Tất cả vai trò</option>
          ${Object.entries(ROLE_NAME).map(([key, label]) =>
            `<option value="${esc(key)}">${esc(label)}</option>`
          ).join("")}
        </select>
        <select id="accountStatusFilter">
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="inactive">Tạm dừng</option>
        </select>
        <button class="admin-btn primary" id="accountAdd">+ Thêm tài khoản</button>
        <button class="admin-btn" id="accountRefresh">Làm mới</button>
      </div>

      <div class="access-note" style="margin-bottom:14px">
        Tổng số tài khoản: <b id="accountTotal">${accounts.length}</b>.
        Quản trị viên có thể xem/sửa mật khẩu, đổi vai trò, liên kết hồ sơ, kích hoạt hoặc tạm dừng tài khoản.
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Họ và tên</th>
              <th>Email / tài khoản</th>
              <th>Mật khẩu</th>
              <th>Vai trò</th>
              <th>Hồ sơ liên kết</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody id="accountRows"></tbody>
        </table>
      </div>`
    );

    function renderRows() {
      const keyword = String(qs("#accountSearch")?.value || "").trim().toLowerCase();
      const role = qs("#accountRoleFilter")?.value || "all";
      const status = qs("#accountStatusFilter")?.value || "all";

      const filtered = getAccounts().filter(account => {
        const text = `${account.name || ""} ${account.email || ""} ${roleName(account.role)} ${account.active === false ? "tạm dừng" : "đang hoạt động"}`.toLowerCase();
        const matchText = !keyword || text.includes(keyword);
        const matchRole = role === "all" || account.role === role;
        const matchStatus =
          status === "all" ||
          (status === "active" && account.active !== false) ||
          (status === "inactive" && account.active === false);
        return matchText && matchRole && matchStatus;
      });

      qs("#accountRows").innerHTML = filtered.length
        ? filtered.map(row).join("")
        : `<tr><td colspan="7"><div class="empty-admin">Không tìm thấy tài khoản phù hợp.</div></td></tr>`;

      qs("#accountTotal").textContent = `${filtered.length}/${getAccounts().length}`;
    }

    qs("#accountSearch")?.addEventListener("input", renderRows);
    qs("#accountRoleFilter")?.addEventListener("change", renderRows);
    qs("#accountStatusFilter")?.addEventListener("change", renderRows);
    qs("#accountRefresh")?.addEventListener("click", () => renderSection("accounts"));
    qs("#accountAdd")?.addEventListener("click", () => accountModal());

    qs("#accountRows")?.addEventListener("click", event => {
      const toggle = event.target.closest("[data-password-toggle]");
      if (toggle) {
        const input = toggle.parentElement?.querySelector(".account-password");
        if (input) {
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          toggle.textContent = show ? "Ẩn" : "Hiện";
        }
        return;
      }

      const edit = event.target.closest("[data-edit-account]");
      if (edit) {
        accountModal(edit.dataset.editAccount);
        return;
      }

      const toggleAccount = event.target.closest("[data-toggle-account]");
      if (toggleAccount) {
        const email = toggleAccount.dataset.toggleAccount;
        const accounts = getAccounts();
        const account = accounts.find(item => String(item.email).toLowerCase() === email.toLowerCase());
        if (!account) return;

        if (account.email.toLowerCase() === String(user.email).toLowerCase()) {
          alert("Không thể tự tạm dừng tài khoản quản trị đang đăng nhập.");
          return;
        }

        account.active = account.active === false;
        saveAccounts(accounts);
        addActivity(`${user.name} ${account.active ? "kích hoạt" : "tạm dừng"} tài khoản ${account.email}`);
        renderSection("accounts");
        return;
      }

      const del = event.target.closest("[data-delete-account]");
      if (del) {
        const email = del.dataset.deleteAccount;
        if (email.toLowerCase() === String(user.email).toLowerCase()) {
          alert("Không thể xoá tài khoản quản trị đang đăng nhập.");
          return;
        }

        if (!confirm(`Xóa tài khoản ${email}?`)) return;

        const accounts = getAccounts().filter(item =>
          String(item.email).toLowerCase() !== email.toLowerCase()
        );
        saveAccounts(accounts);
        addActivity(`${user.name} xoá tài khoản ${email}`);
        renderSection("accounts");
      }
    });

    renderRows();
  }

  // ACCOUNT MODAL: thêm / sửa / đổi vai trò / đổi trạng thái / mật khẩu.
  function accountModal(email = "") {
    const accounts = getAccounts();
    const current = accounts.find(account =>
      String(account.email).toLowerCase() === String(email).toLowerCase()
    );

    const editing = Boolean(current);
    const initial = current || {
      name: "",
      email: "",
      password: "123456",
      role: "guest",
      active: true
    };

    let linkedValue = "";
    if (current?.studentId) linkedValue = `student:${current.studentId}`;
    if (current?.teacherId) linkedValue = `teacher:${current.teacherId}`;
    if (current?.staffId) linkedValue = `staff:${current.staffId}`;

    function optionsForRole(role) {
      const options = [`<option value="">Không liên kết</option>`];

      if (isMemberRole(role)) {
        data.students.forEach(item =>
          options.push(`<option value="student:${item.id}">${esc(item.name)} · ${esc(item.email)}</option>`)
        );
      } else if (role === "teacher") {
        data.teachers.forEach(item =>
          options.push(`<option value="teacher:${item.id}">${esc(item.name)} · ${esc(item.email)}</option>`)
        );
      } else if (["staff", "accountant"].includes(role)) {
        data.staff.forEach(item =>
          options.push(`<option value="staff:${item.id}">${esc(item.name)} · ${roleName(item.role)}</option>`)
        );
      }

      return options.join("");
    }

    openModal(
      editing ? "Sửa tài khoản" : "Thêm tài khoản",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Họ và tên
            <input name="name" value="${esc(initial.name)}" required>
          </label>

          <label>
            Email / tài khoản
            <input name="email" type="email" value="${esc(initial.email)}" ${editing ? "readonly" : "required"}>
          </label>

          <label>
            Mật khẩu
            <input name="password" type="text" value="${esc(initial.password || "")}" required>
          </label>

          <label>
            Vai trò / loại tài khoản
            <select name="role">
              ${Object.entries(ROLE_NAME).map(([key, label]) =>
                `<option value="${key}" ${initial.role === key ? "selected" : ""}>${esc(label)}</option>`
              ).join("")}
            </select>
          </label>

          <label>
            Trạng thái
            <select name="active">
              <option value="1" ${initial.active !== false ? "selected" : ""}>Đang hoạt động</option>
              <option value="0" ${initial.active === false ? "selected" : ""}>Tạm dừng</option>
            </select>
          </label>

          <label>
            Hồ sơ liên kết
            <select name="linked" id="accountLinked"></select>
          </label>
        </div>

        <div class="access-note">
          Có thể đổi vai trò tài khoản trực tiếp. Nếu đổi sang Học viên / Giáo viên / Nhân viên / Kế toán, hãy chọn hồ sơ liên kết tương ứng. Khách (đăng ký mới, chưa chọn khóa) sẽ tự thành Học viên khi có khóa học, và ngược lại.
        </div>

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        const roleSelect = qs('[name="role"]', form);
        const linkedSelect = qs("#accountLinked", form);

        function rebuildLinks(keepValue = true) {
          const oldValue = keepValue ? linkedSelect.value : "";
          linkedSelect.innerHTML = optionsForRole(roleSelect.value);

          const target = oldValue || linkedValue;
          if ([...linkedSelect.options].some(option => option.value === target)) {
            linkedSelect.value = target;
          }
        }

        rebuildLinks(false);
        roleSelect.addEventListener("change", () => {
          linkedValue = "";
          rebuildLinks(false);
        });

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);
          const newEmail = String(fd.get("email")).trim().toLowerCase();
          const newRole = String(fd.get("role"));
          const linked = String(fd.get("linked") || "");
          const active = String(fd.get("active")) === "1";

          if (
            editing &&
            newEmail === String(user.email).toLowerCase() &&
            (newRole !== "admin" || !active)
          ) {
            alert("Không thể đổi vai trò hoặc tạm dừng tài khoản quản trị đang đăng nhập.");
            return;
          }

          const duplicate = getAccounts().some(account =>
            String(account.email).toLowerCase() === newEmail &&
            String(account.email).toLowerCase() !== String(email).toLowerCase()
          );

          if (duplicate) {
            alert("Email / tài khoản đã tồn tại.");
            return;
          }

          const account = {
            email: newEmail,
            password: String(fd.get("password") || ""),
            name: String(fd.get("name") || "").trim(),
            role: newRole,
            active
          };

          if (linked.startsWith("student:")) account.studentId = linked.slice(8);
          if (linked.startsWith("teacher:")) account.teacherId = linked.slice(8);
          if (linked.startsWith("staff:")) {
            account.staffId = linked.slice(6);
            const linkedStaff = data.staff.find(item => item.id === account.staffId);
            if (linkedStaff && ["staff", "accountant"].includes(newRole)) {
              linkedStaff.role = newRole;
              saveData(data);
            }
          }

          const nextAccounts = getAccounts();
          const index = nextAccounts.findIndex(item =>
            String(item.email).toLowerCase() === String(email).toLowerCase()
          );

          if (index >= 0) {
            nextAccounts[index] = { ...nextAccounts[index], ...account };
          } else {
            nextAccounts.push(account);
          }

          saveAccounts(nextAccounts);
          addActivity(`${user.name} ${editing ? "cập nhật" : "tạo"} tài khoản ${newEmail}`);
          syncAdminUser();
          closeModal();
          renderSection("accounts");
        };
      }
    );
  }

// Permissions
  function renderPermissions(host) {
    if (user.role !== "admin") {
      host.innerHTML = panel(
        "Phân quyền",
        `<div class="access-note">
          Chỉ quản trị viên mới có thể thay đổi quyền nhân viên/kế toán.
        </div>`
      );
      return;
    }

    host.innerHTML = panel(
      "Phân quyền nhân viên / kế toán",
      `
      <div class="toolbar">
        <input id="permissionSearch" placeholder="Tìm nhân viên hoặc vai trò">
        <button class="admin-btn" id="permissionExport">Xuất Excel</button>
      </div>

      <div class="cards-2" id="permissionCards">
        ${
          data.staff.map(staff => `
            <div class="mini-card">
              <b>${esc(staff.name)}</b>
              <span>
                ${esc(roleName(staff.role))}
                · ${staff.permissions.length} quyền
              </span>
              <div style="margin-top:8px">
                <button class="admin-btn" data-perm="${staff.id}">
                  Chọn quyền
                </button>
              </div>
            </div>`
          ).join("")
        }
      </div>`
    );

    qsa("[data-perm]", host).forEach(button => {
      button.addEventListener("click", () => {
        permissionModal(button.dataset.perm);
      });
    });

    qs("#permissionSearch", host)?.addEventListener("input", event => {
      const keyword = event.target.value.trim().toLowerCase();

      qsa(".mini-card", qs("#permissionCards", host)).forEach(card => {
        card.hidden = Boolean(keyword && !card.textContent.toLowerCase().includes(keyword));
      });
    });

    qs("#permissionExport", host)?.addEventListener("click", () => {
      const cards = qsa(".mini-card", qs("#permissionCards", host))
        .filter(card => !card.hidden);

      const rows = cards.map(card => {
        const button = card.querySelector("[data-perm]");
        const staff = data.staff.find(item => item.id === button?.dataset.perm);

        return staff
          ? [staff.name, roleName(staff.role), staff.permissions.map(key =>
              PERMISSIONS.find(item => item[0] === key)?.[1] || key
            ).join(", ")]
          : [];
      }).filter(row => row.length);

      exportRowsAsExcel(
        "phan-quyen",
        ["Nhân viên", "Vai trò", "Quyền được cấp"],
        rows
      );
    });
  }
// Reports
