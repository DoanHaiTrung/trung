// Chăm sóc khách hàng (phiếu hỗ trợ/khiếu nại) và quản lý nhân sự trong trang quản trị.
  // Vẽ bảng phiếu chăm sóc hoặc khiếu nại theo loại.
  function renderTickets(type) {
    const host = qs(`#section-${type === "care" ? "care" : "complaints"}`);
    const title = type === "care"
      ? "Chăm sóc khách hàng"
      : "Khiếu nại";

    const rows = data.tickets.filter(ticket => ticket.type === type);

    host.innerHTML = panel(
      title,
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" data-add-ticket="${type}">
          + Thêm phiếu
        </button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Chủ đề</th>
              <th>Nội dung</th>
              <th>Trạng thái</th>
              <th>Ngày</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length
                ? rows.map(ticket => `
                  <tr>
                    <td>
                      <b>${esc(ticket.name)}</b><br>
                      ${esc(ticket.contact)}
                    </td>
                    <td>${esc(ticket.subject)}</td>
                    <td style="white-space:normal;min-width:250px">
                      ${esc(ticket.message)}
                    </td>
                    <td><span class="pill">${esc(ticket.status)}</span></td>
                    <td>${fmtDate(ticket.createdAt)}</td>
                    <td>
                      <div class="actions">
                        <button class="admin-btn" data-ticket-edit="${ticket.id}">
                          Sửa
                        </button>
                        <button class="admin-btn danger" data-ticket-delete="${ticket.id}">
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>`
                ).join("")
                : `<tr><td colspan="6"><div class="empty-admin">Chưa có phiếu.</div></td></tr>`
            }
          </tbody>
        </table>
      </div>`
    );

    qs(`[data-add-ticket="${type}"]`, host)?.addEventListener(
      "click",
      () => ticketModal(type)
    );

    qsa("[data-ticket-edit]", host).forEach(button => {
      button.addEventListener("click", () => {
        ticketModal(type, button.dataset.ticketEdit, false);
      });
    });

    qsa("[data-ticket-delete]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.ticketDelete;
        const ticket = data.tickets.find(item => item.id === id);
        if (!ticket || !confirm(`Xóa phiếu "${ticket.subject || "không có chủ đề"}"?`)) return;

        data.tickets = data.tickets.filter(item => item.id !== id);
        saveData(data);
        addActivity(`${user.name} xoá phiếu ${ticket.subject || ""}`);
        renderSection(type === "care" ? "care" : "complaints");
      });
    });

    managementTools(
      host,
      type === "care" ? "cham-soc-khach-hang" : "khieu-nai",
      "Tìm khách hàng, chủ đề, trạng thái..."
    );
  }
// Staff
  function renderStaff(host) {
    host.innerHTML = panel(
      "Quản lý nhân viên",
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" id="addStaff">+ Thêm nhân viên</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Loại tài khoản</th>
              <th>Liên hệ</th>
              <th>Trạng thái</th>
              <th>Quyền được cấp</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${data.staff.map(staff => `
              <tr>
                <td>
                  <b>${esc(staff.name)}</b><br>
                  <span class="muted">${esc(staff.email)}</span>
                </td>
                <td>${esc(roleName(staff.role))}</td>
                <td>${esc(staff.phone || "—")}</td>
                <td><span class="pill ${staff.status === "Đang làm" ? "green" : "gray"}">${esc(staff.status)}</span></td>
                <td>
                  <div class="permission-summary">
                    ${(staff.permissions || [])
                      .map(key => PERMISSIONS.find(item => item[0] === key)?.[1])
                      .filter(Boolean)
                      .map(label => `<span class="permission-chip">${esc(label)}</span>`)
                      .join("") || `<span class="muted">Chưa cấp quyền</span>`}
                  </div>
                </td>
                <td>
                  <div class="actions">
                    <button class="admin-btn" data-edit-staff="${staff.id}">
                      Sửa
                    </button>
                    <button class="admin-btn" data-staff-permission="${staff.id}">
                      Quyền
                    </button>
                    <button class="admin-btn ${staff.status === "Tạm nghỉ" ? "success" : "danger"}" data-toggle-staff="${staff.id}">
                      ${staff.status === "Tạm nghỉ" ? "Kích hoạt" : "Tạm nghỉ"}
                    </button>
                    <button class="admin-btn danger" data-delete-staff="${staff.id}">
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>`
            ).join("")}
          </tbody>
        </table>
      </div>`
    );

    qs("#addStaff")?.addEventListener("click", () => staffModal());

    qsa("[data-edit-staff]", host).forEach(button => {
      button.addEventListener("click", () => {
        staffModal(button.dataset.editStaff);
      });
    });

    qsa("[data-staff-permission]", host).forEach(button => {
      button.addEventListener("click", () => {
        permissionModal(button.dataset.staffPermission);
      });
    });

    qsa("[data-toggle-staff]", host).forEach(button => {
      button.addEventListener("click", () => {
        const staff = data.staff.find(item => item.id === button.dataset.toggleStaff);
        if (!staff) return;
        staff.status = staff.status === "Tạm nghỉ" ? "Đang làm" : "Tạm nghỉ";
        saveData(data);
        addActivity(`${user.name} ${staff.status === "Đang làm" ? "kích hoạt" : "tạm dừng"} nhân viên ${staff.name}`);
        renderSection("staff");
      });
    });

    qsa("[data-delete-staff]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteStaff;
        const staff = data.staff.find(item => item.id === id);
        if (!staff || !confirm(`Xóa nhân viên ${staff.name}?`)) return;

        data.staff = data.staff.filter(item => item.id !== id);
        data.payroll = data.payroll.filter(item => item.staffId !== id);
        saveData(data);

        const accounts = getAccounts().filter(account => account.staffId !== id);
        saveAccounts(accounts);

        addActivity(`${user.name} xoá nhân viên ${staff.name}`);
        renderSection("staff");
        renderSection("permissions");
      });
    });

    managementTools(host, "nhan-vien", "Tìm tên, email, loại tài khoản...");
  }
// Payroll
