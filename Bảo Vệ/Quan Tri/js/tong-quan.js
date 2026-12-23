// Tổng quan (dashboard), quản lý học viên và giáo viên trong trang quản trị.
  // Vẽ màn hình tổng quan với các thẻ thống kê.
  function renderDashboard(host) {
    const totalRevenue = data.enrollments.reduce((sum, enrollment) => {
      return sum + (courseById(enrollment.courseId)?.price || 0);
    }, 0);

    const complaints = data.tickets.filter(item => item.type === "complaint").length;

    host.innerHTML = `
      <div class="stats">
        ${statCard(data.students.length, "Học viên")}
        ${statCard(data.teachers.length, "Giáo viên")}
        ${statCard(data.courses.length, "Khóa học")}
        ${statCard(data.classes.length, "Lớp học")}
      </div>

      <div class="stats">
        ${statCard(getAccounts().filter(account => account.role === "guest").length, "Khách chưa chọn khóa")}
        ${statCard(getAccounts().filter(account => account.role === "student").length, "Tài khoản học viên")}
      </div>

      ${panel(
        "Tình hình vận hành",
        `
        <div class="cards-3">
          <div class="mini-card">
            <b>${data.enrollments.length}</b>
            <span>Lượt đăng ký khóa học</span>
          </div>
          <div class="mini-card">
            <b>${data.attendance.length}</b>
            <span>Bản ghi điểm danh</span>
          </div>
          <div class="mini-card">
            <b>${complaints}</b>
            <span>Khiếu nại cần theo dõi</span>
          </div>
        </div>
        `
      )}

      ${panel(
        "Giá trị đăng ký",
        `<div class="access-note">
          Tổng giá trị khóa học đã đăng ký trong bản demo:
          <b>${money(totalRevenue)}</b>
        </div>`
      )}

      ${panel(
        "Quyền của tài khoản hiện tại",
        `
        <div class="access-note">
          ${[...allowed]
            .map(key => PERMISSIONS.find(item => item[0] === key)?.[1] || key)
            .join(" · ")}
        </div>`
      )}`;
  }

  // Tạo HTML một thẻ thống kê gồm giá trị và nhãn.
  function statCard(value, label) {
    return `
      <div class="stat">
        <b>${value}</b>
        <span>${label}</span>
      </div>`;
  }
// Students
  function renderStudents(host) {
    host.innerHTML = panel(
      "Quản lý học viên",
      `
      <div class="toolbar">
        <input id="studentSearch" placeholder="Tìm tên, email, số điện thoại">
        <button class="admin-btn" id="studentRefresh">Làm mới</button>
        <button class="admin-btn" id="studentExport">Xuất Excel</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Liên hệ</th>
              <th>Ngôn ngữ</th>
              <th>Khóa</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody id="studentRows">${studentRows(data.students)}</tbody>
        </table>
      </div>`
    );

    qs("#studentSearch")?.addEventListener("input", event => {
      const keyword = String(event.target.value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

      const filtered = data.students.filter(student => {
        const courseNames = myEnrollments(student.id)
          .map(item => courseById(item.courseId)?.name || "")
          .join(" ");
        const haystack = `${student.name || ""} ${student.email || ""} ${student.phone || ""} ${student.language || ""} ${courseNames}`
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
        return !keyword || haystack.includes(keyword);
      });

      qs("#studentRows").innerHTML = studentRows(filtered);
      bindStudentActions(host);
    });

    qs("#studentRefresh")?.addEventListener("click", () => {
      renderSection("students");
    });

    qs("#studentExport")?.addEventListener("click", () => {
      exportVisibleTable(qs(".data-table", host), "hoc-vien");
    });

    bindStudentActions(host);
  }

  // Tạo các dòng HTML cho bảng học viên.
  function studentRows(students) {
    if (!students.length) {
      return `
        <tr>
          <td colspan="6">
            <div class="empty-admin">Chưa có học viên.</div>
          </td>
        </tr>`;
    }

    return students.map(student => {
      const courseCount = myEnrollments(student.id).length;

      return `
        <tr>
          <td>
            <b>${esc(student.name)}</b><br>
            <span class="muted">${esc(student.email)}</span>
          </td>
          <td>${esc(student.phone || "—")}</td>
          <td>${esc(student.language || "—")}</td>
          <td>${courseCount}</td>
          <td>
            <span class="pill ${student.status === "Đang học" ? "green" : "gray"}">
              ${esc(student.status || "—")}
            </span>
          </td>
          <td>
            <div class="actions">
              <button class="admin-btn" data-student-edit="${student.id}">Sửa</button>
              <button class="admin-btn" data-student-enroll="${student.id}">
                Đăng ký khóa
              </button>
              <button class="admin-btn danger" data-student-delete="${student.id}">
                Xóa
              </button>
            </div>
          </td>
        </tr>`;
    }).join("");
  }

  // Gắn sự kiện cho các nút thao tác trong bảng học viên.
  function bindStudentActions(host) {
    qsa("[data-student-edit]", host).forEach(button => {
      button.addEventListener("click", () => {
        studentModal(button.dataset.studentEdit);
      });
    });

    qsa("[data-student-enroll]", host).forEach(button => {
      button.addEventListener("click", () => {
        enrollModal(button.dataset.studentEnroll);
      });
    });

    qsa("[data-student-delete]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.studentDelete;
        const student = data.students.find(item => item.id === id);
        if (!student || !confirm(`Xóa học viên ${student.name}?`)) return;

        data.students = data.students.filter(item => item.id !== id);
        data.enrollments = data.enrollments.filter(item => item.studentId !== id);
        data.attendance = data.attendance.filter(item => item.studentId !== id);
        saveData(data);

        const accounts = getAccounts().filter(account => account.studentId !== id);
        saveAccounts(accounts);

        addActivity(`${user.name} xoá học viên ${student.name}`);
        renderSection("students");
      });
    });
  }
// Teachers
  function renderTeachers(host) {
    host.innerHTML = panel(
      "Quản lý giáo viên",
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" id="addTeacher">+ Thêm giáo viên</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Giáo viên</th>
              <th>Chuyên môn</th>
              <th>Liên hệ</th>
              <th>Lớp</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${data.teachers.map(teacher => `
              <tr>
                <td>
                  <b>${esc(teacher.name)}</b><br>
                  <span class="muted">${esc(teacher.email)}</span>
                </td>
                <td>${esc(teacher.specialty || "—")}</td>
                <td>${esc(teacher.phone || "—")}</td>
                <td>
                  ${data.classes.filter(item => item.teacherId === teacher.id).length}
                </td>
                <td>
                  <button class="admin-btn" data-edit-teacher="${teacher.id}">
                    Sửa
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`
    );

    qs("#addTeacher")?.addEventListener("click", () => {
      teacherModal();
    });

    qsa("[data-edit-teacher]", host).forEach(button => {
      button.addEventListener("click", () => {
        teacherModal(button.dataset.editTeacher);
      });
    });

    qsa("[data-delete-teacher]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteTeacher;
        const teacher = data.teachers.find(item => item.id === id);
        if (!teacher || !confirm(`Xóa giáo viên ${teacher.name}?`)) return;

        data.teachers = data.teachers.filter(item => item.id !== id);
        data.classes.forEach(item => {
          if (item.teacherId === id) item.teacherId = "";
        });
        saveData(data);

        const accounts = getAccounts().filter(account => account.teacherId !== id);
        saveAccounts(accounts);

        addActivity(`${user.name} xoá giáo viên ${teacher.name}`);
        renderSection("teachers");
      });
    });

    managementTools(host, "giao-vien", "Tìm tên, email, chuyên môn...");
  }
// Courses
