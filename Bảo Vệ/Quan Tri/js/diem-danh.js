// Điểm danh học viên và quản lý đơn xin nghỉ phép của giáo viên/nhân viên trong trang quản trị.
  // Vẽ màn hình điểm danh: thống kê theo lớp và danh sách buổi điểm danh.
  function renderAttendance(host) {
    const rows = data.classes.map(classItem => {
      const records = data.attendance.filter(
        record => record.classId === classItem.id
      );

      const present = records.filter(record =>
        ["present", "late"].includes(record.status)
      ).length;

      const absent = records.filter(
        record => record.status === "absent"
      ).length;

      const excused = records.filter(
        record => record.status === "excused"
      ).length;

      return `
        <tr>
          <td>${esc(classItem.name)}</td>
          <td>${records.length}</td>
          <td>${present}</td>
          <td>${absent}</td>
          <td>${excused}</td>
          <td>
            <button class="admin-btn" data-att-class="${classItem.id}">
              Xem chi tiết
            </button>
          </td>
        </tr>`;
    }).join("");

    host.innerHTML = panel(
      "Điểm danh",
      `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Bản ghi</th>
              <th>Có mặt</th>
              <th>Vắng</th>
              <th>Có phép</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div id="attendanceDetail" style="margin-top:12px"></div>`
    );

    managementTools(host, "diem-danh", "Tìm tên lớp...");

    // Dùng ủy quyền sự kiện để nút vẫn hoạt động sau khi bảng được vẽ lại.
    host.onclick = event => {
      const button = event.target.closest("[data-att-class]");
      if (!button || !host.contains(button)) return;
      showAttendanceDetail(host, button.dataset.attClass);
    };

    function showAttendanceDetail(container, classId) {
      const classItem = data.classes.find(item => item.id === classId) || classById(classId);
      const detail = qs("#attendanceDetail", container);
      if (!detail) return;

      if (!classItem) {
        detail.innerHTML = `<div class="empty-admin">Không tìm thấy lớp học để xem điểm danh.</div>`;
        return;
      }

      const records = data.attendance.filter(record => record.classId === classItem.id);
      const dates = [...new Set(records.map(record => record.date).filter(Boolean))].sort();
      const enrolledIds = data.enrollments
        .filter(item => item.classId === classItem.id && item.status !== "cancelled")
        .map(item => item.studentId);
      const studentIds = [...new Set([...enrolledIds, ...records.map(record => record.studentId)])];
      const statusMark = { present: "✓", late: "L", absent: "V", excused: "P" };
      const statusLabel = { present: "Có mặt", late: "Đi muộn", absent: "Vắng", excused: "Có phép" };

      detail.innerHTML = `
        <div class="attendance-sheet-wrap">
          <div class="attendance-sheet-head">
            <div>
              <strong>PHIẾU ĐIỂM DANH HỌC VIÊN</strong>
              <span>${esc(classItem.name)} · ${dates.length ? `${fmtDate(dates[0])} - ${fmtDate(dates[dates.length - 1])}` : "Chưa có ngày điểm danh"}</span>
            </div>
            <button type="button" class="admin-btn primary" data-att-add="${esc(classItem.id)}">+ Thêm bản ghi</button>
          </div>
          <div class="attendance-sheet-scroll">
            <table class="attendance-sheet">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Họ và tên</th>
                  ${dates.length ? dates.map(date => `<th>${fmtDate(date)}</th>`).join("") : "<th>Chưa có ngày</th>"}
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                ${studentIds.length ? studentIds.map((studentId, index) => {
                  const student = studentById(studentId);
                  const rowRecords = records.filter(record => record.studentId === studentId);
                  const note = rowRecords.map(record => statusLabel[record.status]).filter(Boolean).join(", ");
                  const cells = dates.length ? dates.map(date => {
                    const record = records.find(item => item.studentId === studentId && item.date === date);
                    return record
                      ? `<td><button type="button" class="attendance-mark mark-${esc(record.status)}" title="${statusLabel[record.status] || "Điểm danh"}" data-att-edit="${esc(record.id)}">${statusMark[record.status] || "·"}</button></td>`
                      : `<td><button type="button" class="attendance-mark mark-empty" title="Chưa điểm danh" data-att-add-student="${esc(studentId)}" data-att-date="${esc(date)}">·</button></td>`;
                  }).join("") : "<td>—</td>";
                  return `<tr><td>${index + 1}</td><td class="attendance-student-name">${esc(student?.name || studentId)}</td>${cells}<td class="attendance-note">${esc(note || "—")}</td></tr>`;
                }).join("") : `<tr><td colspan="${dates.length + 3}"><div class="empty-admin">Chưa có học viên hoặc dữ liệu điểm danh.</div></td></tr>`}
              </tbody>
            </table>
          </div>
          <div class="attendance-legend"><span><b class="mark-present">✓</b> Có mặt</span><span><b class="mark-late">L</b> Đi muộn</span><span><b class="mark-absent">V</b> Vắng</span><span><b class="mark-excused">P</b> Có phép</span></div>
        </div>`;

      qs('[data-att-add]', container)?.addEventListener("click", () => attendanceModal("", classItem.id));
      qsa("[data-att-edit]", container).forEach(item => {
        item.addEventListener("click", () => attendanceModal(item.dataset.attEdit, classItem.id));
      });
      qsa("[data-att-add-student]", container).forEach(item => {
        item.addEventListener("click", () => attendanceModal("", classItem.id, item.dataset.attAddStudent, item.dataset.attDate));
      });
    }
  }

  // ATTENDANCE MODAL
  function attendanceModal(editId = "", classId = "", studentId = "", date = "") {
    const current = data.attendance.find(item => item.id === editId) || {
      classId,
      studentId: studentId || data.enrollments.find(item => item.classId === classId && item.status !== "cancelled")?.studentId || "",
      date: date || today(),
      status: "present"
    };

    const students = data.enrollments
      .filter(item => item.classId === current.classId && item.status !== "cancelled")
      .map(item => studentById(item.studentId))
      .filter(Boolean);

    openModal(
      editId ? "Sửa điểm danh" : "Thêm điểm danh",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Lớp
            <select name="classId">
              ${data.classes.map(item =>
                `<option value="${item.id}" ${item.id === current.classId ? "selected" : ""}>${esc(item.name)}</option>`
              ).join("")}
            </select>
          </label>
          <label>
            Học viên
            <select name="studentId">
              ${students.map(student =>
                `<option value="${student.id}" ${student.id === current.studentId ? "selected" : ""}>${esc(student.name)}</option>`
              ).join("")}
            </select>
          </label>
          <label>
            Ngày
            <input name="date" type="date" value="${esc(current.date || today())}" required>
          </label>
          <label>
            Trạng thái
            <select name="status">
              ${[
                ["present","Có mặt"],
                ["late","Đi muộn"],
                ["absent","Vắng"],
                ["excused","Có phép"]
              ].map(([value,label]) =>
                `<option value="${value}" ${current.status === value ? "selected" : ""}>${label}</option>`
              ).join("")}
            </select>
          </label>
        </div>
        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);
        const classSelect = qs('[name="classId"]', form);
        const studentSelect = qs('[name="studentId"]', form);

        classSelect.addEventListener("change", () => {
          const ids = new Set(
            data.enrollments
              .filter(item => item.classId === classSelect.value && item.status !== "cancelled")
              .map(item => item.studentId)
          );
          studentSelect.innerHTML = data.students
            .filter(student => ids.has(student.id))
            .map(student => `<option value="${student.id}">${esc(student.name)}</option>`)
            .join("");
        });

        form.onsubmit = event => {
          event.preventDefault();
          const fd = new FormData(form);
          const record = {
            id: editId || uid("att-"),
            classId: String(fd.get("classId")),
            studentId: String(fd.get("studentId")),
            date: String(fd.get("date")),
            status: String(fd.get("status")),
            teacherId: current.teacherId || ""
          };

          const index = data.attendance.findIndex(item => item.id === editId);
          if (index >= 0) data.attendance[index] = record;
          else data.attendance.push(record);

          updateEnrollmentProgress(data, record.classId);
          saveData(data);
          closeModal();
          renderSection("attendance");
        };
      }
    );
  }

  // LEAVE REQUESTS
  function renderLeave(host) {
    const rows = data.leaveRequests;

    host.innerHTML = panel(
      "Đơn xin nghỉ / đổi lịch",
      `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Người gửi</th>
              <th>Loại</th>
              <th>Ngày</th>
              <th>Nội dung</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length
                ? rows.map(request => {
                    const name = request.requesterRole === "student"
                      ? studentById(request.requesterId)?.name
                      : teacherById(request.requesterId)?.name;

                    const ref = request.requesterRole === "student"
                      ? courseById(
                          data.enrollments.find(
                            item => item.id === request.courseOrClassId
                          )?.courseId
                        )?.name
                      : classById(request.courseOrClassId)?.name;

                    return `
                      <tr>
                        <td>
                          <b>${esc(name || "—")}</b><br>
                          <span class="muted">${roleName(request.requesterRole)}</span>
                        </td>
                        <td>${esc(request.type)}</td>
                        <td>${fmtDate(request.date)}</td>
                        <td style="white-space:normal;min-width:250px">
                          ${esc(request.reason)}
                          <br><span class="muted">${esc(ref || "")}</span>
                        </td>
                        <td>
                          <span class="pill">${esc(request.status)}</span>
                        </td>
                        <td>
                          <div class="actions">
                            ${
                              request.status === "Chờ duyệt"
                                ? `
                                  <button class="admin-btn success"
                                    data-leave-approve="${request.id}">
                                    Duyệt
                                  </button>
                                  <button class="admin-btn danger"
                                    data-leave-reject="${request.id}">
                                    Từ chối
                                  </button>`
                                : ""
                            }
                            <button class="admin-btn" data-leave-edit="${request.id}">Sửa</button>
                            <button class="admin-btn danger" data-leave-delete="${request.id}">Xóa</button>
                          </div>
                        </td>
                      </tr>`;
                  }).join("")
                : `<tr><td colspan="6"><div class="empty-admin">Chưa có đơn nghỉ.</div></td></tr>`
            }
          </tbody>
        </table>
      </div>`
    );

    qsa("[data-leave-approve]", host).forEach(button => {
      button.addEventListener("click", () => {
        updateLeave(button.dataset.leaveApprove, "Đã duyệt");
      });
    });

    qsa("[data-leave-reject]", host).forEach(button => {
      button.addEventListener("click", () => {
        updateLeave(button.dataset.leaveReject, "Từ chối");
      });
    });

    qsa("[data-leave-edit]", host).forEach(button => {
      button.addEventListener("click", () => leaveModal(button.dataset.leaveEdit));
    });

    qsa("[data-leave-delete]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.leaveDelete;
        if (!confirm("Xóa đơn này?")) return;
        data.leaveRequests = data.leaveRequests.filter(item => item.id !== id);
        saveData(data);
        renderSection("leave");
      });
    });

    managementTools(host, "don-nghi", "Tìm người gửi, loại, ngày, trạng thái...");
  }

  // Mở form tạo/sửa đơn nghỉ phép.
  function leaveModal(editId) {
    const current = data.leaveRequests.find(item => item.id === editId);
    if (!current) return;

    const isStudent = current.requesterRole === "student";
    const people = isStudent ? data.students : data.teachers;

    openModal(
      "Sửa đơn nghỉ / đổi lịch",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Người gửi
            <input value="${esc((isStudent ? studentById(current.requesterId)?.name : teacherById(current.requesterId)?.name) || "—")}" readonly>
          </label>
          <label>
            Ngày
            <input name="date" type="date" value="${esc(current.date || today())}">
          </label>
          <label>
            Loại đơn
            <select name="type">
              ${["Xin nghỉ","Đổi lịch","Xin học bù","Khác"].map(value =>
                `<option ${current.type === value ? "selected" : ""}>${value}</option>`
              ).join("")}
            </select>
          </label>
          <label>
            Trạng thái
            <select name="status">
              ${["Chờ duyệt","Đã duyệt","Từ chối"].map(value =>
                `<option ${current.status === value ? "selected" : ""}>${value}</option>`
              ).join("")}
            </select>
          </label>
        </div>
        <label>
          Nội dung
          <textarea name="reason">${esc(current.reason || "")}</textarea>
        </label>
        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);
        form.onsubmit = event => {
          event.preventDefault();
          const fd = new FormData(form);
          Object.assign(current, {
            date: String(fd.get("date") || ""),
            type: String(fd.get("type") || "Xin nghỉ"),
            status: String(fd.get("status") || "Chờ duyệt"),
            reason: String(fd.get("reason") || "").trim()
          });
          saveData(data);
          closeModal();
          renderSection("leave");
        };
      }
    );
  }

  // Cập nhật trạng thái (duyệt/từ chối) của một đơn nghỉ phép.
  function updateLeave(id, status) {
    const request = data.leaveRequests.find(item => item.id === id);

    if (!request) {
      return;
    }

    request.status = status;
    saveData(data);
    addActivity(`${user.name} ${status.toLowerCase()} một đơn nghỉ`);
    renderSection("leave");
  }
// Tests
