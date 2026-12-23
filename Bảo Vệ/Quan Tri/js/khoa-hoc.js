// Quản lý khóa học, lớp học và phòng học trong trang quản trị.
  // Vẽ bảng quản lý khóa học.
  function renderCourses(host) {
    host.innerHTML = panel(
      "Quản lý khóa học",
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" id="addCourse">+ Thêm khóa học</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Khóa học</th>
              <th>Ngôn ngữ</th>
              <th>Thời lượng</th>
              <th>Hình thức</th>
              <th>Chứng chỉ</th>
              <th>Học phí</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${data.courses.map(course => `
              <tr>
                <td>
                  <b>${esc(course.name)}</b><br>
                  <span class="muted">${esc(course.level)}</span><br>
                  <span class="muted">Đầu vào: ${esc(course.TrinhDoDauVao || course.level || "Chưa cập nhật")} → Đầu ra: ${esc(course.TrinhDoDauRa || "Chưa cập nhật")}</span><br>
                  <span class="muted">${esc((course.MucTieuDaoTao || []).join(", ") || "Chưa có mục tiêu đào tạo")}</span>
                </td>
                <td>${esc(course.language)}</td>
                <td>${esc(course.duration)}</td>
                <td><span class="pill">${esc(course.format)}</span></td>
                <td>
                  ${course.certificate
                    ? esc(course.certificateName || "Có")
                    : "Không"}
                </td>
                <td>${money(course.price)}</td>
                <td>
                  <span class="pill ${course.active === false ? "red" : "green"}">
                    ${course.active === false ? "Tạm dừng" : "Đang hoạt động"}
                  </span>
                </td>
                <td>
                  <div class="actions">
                    <button class="admin-btn" data-edit-course="${course.id}">
                      Sửa
                    </button>
                    <button class="admin-btn ${course.active === false ? "success" : "danger"}" data-toggle-course="${course.id}">
                      ${course.active === false ? "Kích hoạt" : "Tạm dừng"}
                    </button>
                    <button class="admin-btn danger" data-delete-course="${course.id}">
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`
    );

    qs("#addCourse")?.addEventListener("click", () => courseModal());

    qsa("[data-edit-course]", host).forEach(button => {
      button.addEventListener("click", () => {
        courseModal(button.dataset.editCourse);
      });
    });

    qsa("[data-toggle-course]", host).forEach(button => {
      button.addEventListener("click", () => {
        const course = data.courses.find(item => item.id === button.dataset.toggleCourse);
        if (!course) return;
        course.active = course.active === false;
        saveData(data);
        addActivity(`${user.name} ${course.active ? "kích hoạt" : "tạm dừng"} khóa học ${course.name}`);
        renderSection("courses");
      });
    });

    qsa("[data-delete-course]", host).forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Xóa khóa học này?")) {
          return;
        }

        data.courses = data.courses.filter(
          course => course.id !== button.dataset.deleteCourse
        );

        saveData(data);
        addActivity("Quản trị viên xóa một khóa học");
        renderSection("courses");
      });
    });

    managementTools(host, "khoa-hoc", "Tìm tên khóa, ngôn ngữ, hình thức...");
  }
// Classes
  function renderClasses(host) {
    host.innerHTML = panel(
      "Quản lý lớp học",
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" id="addClass">+ Thêm lớp</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Khóa học</th>
              <th>Giáo viên</th>
              <th>Phòng</th>
              <th>Lịch</th>
              <th>Sĩ số</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${data.classes.map(classItem => {
              const total = data.enrollments.filter(
                enrollment =>
                  enrollment.classId === classItem.id &&
                  enrollment.status !== "cancelled"
              ).length;

              return `
                <tr>
                  <td><b>${esc(classItem.name)}</b></td>
                  <td>${esc(courseById(classItem.courseId)?.name || "—")}</td>
                  <td>${esc(teacherById(classItem.teacherId)?.name || "Chưa có")}</td>
                  <td>${esc(classItem.room || "—")}</td>
                  <td>${esc(classItem.schedule || "—")}</td>
                  <td>${total}/${classItem.capacity}</td>
                  <td>
                    <button class="admin-btn" data-edit-class="${classItem.id}">
                      Sửa
                    </button>
                    <button class="admin-btn danger" data-delete-class="${classItem.id}">
                      Xóa
                    </button>
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`
    );

    qs("#addClass")?.addEventListener("click", () => classModal());

    qsa("[data-edit-class]", host).forEach(button => {
      button.addEventListener("click", () => {
        classModal(button.dataset.editClass);
      });
    });

    qsa("[data-delete-class]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteClass;
        const classItem = data.classes.find(item => item.id === id);
        if (!classItem || !confirm(`Xóa lớp ${classItem.name}?`)) return;

        data.classes = data.classes.filter(item => item.id !== id);
        data.enrollments.forEach(item => {
          if (item.classId === id) item.classId = "";
        });
        data.attendance = data.attendance.filter(item => item.classId !== id);
        saveData(data);

        addActivity(`${user.name} xoá lớp ${classItem.name}`);
        renderSection("classes");
      });
    });

    managementTools(host, "lop-hoc", "Tìm lớp, khóa học, giáo viên, phòng...");
  }
// Rooms
  function renderRooms(host) {
    host.innerHTML = panel(
      "Quản lý phòng học",
      `
      <div style="margin-bottom:11px">
        <button class="admin-btn primary" id="addRoom">+ Thêm phòng</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Phòng</th>
              <th>Sức chứa</th>
              <th>Vị trí</th>
              <th>Thiết bị</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${data.rooms.map(room => `
              <tr>
                <td><b>${esc(room.name)}</b></td>
                <td>${room.capacity}</td>
                <td>${esc(room.location)}</td>
                <td>${esc(room.equipment)}</td>
                <td><span class="pill">${esc(room.status)}</span></td>
                <td>
                  <button class="admin-btn" data-edit-room="${room.id}">
                    Sửa
                  </button>
                  <button class="admin-btn danger" data-delete-room="${room.id}">
                    Xóa
                  </button>
                </td>
              </tr>`
            ).join("")}
          </tbody>
        </table>
      </div>`
    );

    qs("#addRoom")?.addEventListener("click", () => roomModal());

    qsa("[data-edit-room]", host).forEach(button => {
      button.addEventListener("click", () => {
        roomModal(button.dataset.editRoom);
      });
    });

    qsa("[data-delete-room]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteRoom;
        const room = data.rooms.find(item => item.id === id);
        if (!room || !confirm(`Xóa phòng ${room.name}?`)) return;

        data.rooms = data.rooms.filter(item => item.id !== id);
        saveData(data);
        addActivity(`${user.name} xoá phòng ${room.name}`);
        renderSection("rooms");
      });
    });

    managementTools(host, "phong-hoc", "Tìm tên phòng, vị trí, thiết bị...");
  }
// Attendance
