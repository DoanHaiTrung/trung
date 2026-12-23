// Các hộp thoại (modal) thêm/sửa dữ liệu cho khóa học, lớp, phòng, giáo viên, học viên, bài kiểm tra, phiếu, nhân sự, phân quyền.
  // Mở hộp thoại với tiêu đề và nội dung, rồi gọi onReady để gắn sự kiện.
  function openModal(title, html, onReady) {
    modal.innerHTML = `
      <div class="modal-card">
        <h3>${title}</h3>
        ${html}
      </div>`;

    modal.classList.add("open");

    modal.onclick = event => {
      if (event.target === modal) {
        closeModal();
      }
    };

    onReady?.(qs("form", modal));
  }

  // Đóng hộp thoại hiện tại.
  function closeModal() {
    modal.classList.remove("open");
    modal.innerHTML = "";
    modal.onclick = null;
  }

  // Trả về HTML cặp nút Hủy/Lưu của form.
  function formButtons() {
    return `
      <div class="form-actions">
        <button type="button" class="admin-btn" data-cancel>Hủy</button>
        <button class="admin-btn primary" type="submit">Lưu</button>
      </div>`;
  }

  // Gắn sự kiện nút Hủy để đóng form.
  function bindCancel(form) {
    qs("[data-cancel]", form?.closest(".modal-card") || modal)
      ?.addEventListener("click", closeModal);
  }

  // Chuẩn hóa đường dẫn ảnh khi xem ảnh trong trang quản trị.
  function adminImageUrl(source) {
    const value = String(source || "");
    if (/^(data:|https?:|blob:)/i.test(value)) return value;
    return value.replace(/^(?:\.\.\/)+IMG\//i, "../IMG/") || "../IMG/course-english.png";
  }

  // Đọc ảnh từ máy và lưu thành Data URL để dùng được với localStorage.
  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("Vui lòng chọn đúng file ảnh."));
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        reject(new Error("Ảnh không được vượt quá 3 MB."));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Không thể đọc file ảnh."));
      reader.readAsDataURL(file);
    });
  }

  // Danh sách ngôn ngữ đang được sử dụng trên website.
  function languageOptions(selected) {
    const defaults = ["Tiếng Anh", "Tiếng Hàn", "Tiếng Trung", "Tiếng Nhật", "Tiếng Pháp"];
    const languages = [...new Set([
      ...defaults,
      ...(data?.courses || []).map(course => course.language)
    ].filter(Boolean))];

    return languages.map(language =>
      `<option value="${esc(language)}" ${selected === language ? "selected" : ""}>${esc(language)}</option>`
    ).join("");
  }

  // Checkbox group cho các thuộc tính chỉ được chọn từ danh mục cố định.
  function courseChoiceOptions(name, options, selected = []) {
    const checkedValues = new Set(Array.isArray(selected) ? selected : []);
    const values = [...new Set([...options, ...checkedValues])];
    return `<div class="admin-choice-grid">${values.map(value => `
      <label class="admin-choice-item">
        <input type="checkbox" name="${name}" value="${esc(value)}" ${checkedValues.has(value) ? "checked" : ""}>
        <span>${esc(value)}</span>
      </label>`).join("")}</div>`;
  }

  function selectOptions(options, selected, placeholder = "Chọn một mục") {
    const uniqueOptions = [...new Set(options.filter(Boolean))];
    return `<option value="" ${!selected ? "selected" : ""} disabled>${placeholder}</option>${uniqueOptions.map(value =>
      `<option value="${esc(value)}" ${value === selected ? "selected" : ""}>${esc(value)}</option>`
    ).join("")}`;
  }

  function savedCourseOptions(field, defaults) {
    return [...new Set([
      ...defaults,
      ...(data?.courses || []).map(course => course[field]).filter(Boolean)
    ])];
  }

  // COURSE MODAL
  function courseModal(editId = "") {
    const readOnly = false;
    const current = data.courses.find(course => course.id === editId) || {
      name: "",
      language: "Tiếng Anh",
      level: "Cơ bản",
      duration: "3 tháng",
      durationGroup: "1-3",
      format: "Offline",
      certificate: true,
      certificateName: "Chứng nhận Yuna",
      TrinhDoDauVao: "Cơ bản",
      TrinhDoDauRa: "Sơ cấp",
      KyNangTapTrung: [],
      MucTieuDaoTao: [],
      ChungChiMucTieu: [],
      DiemDauVaoToiThieu: null,
      price: 0,
      schedule: "",
      image: "../../IMG/course-english.png",
      desc: ""
    };

    openModal(
      editId ? "Sửa khóa học" : "Thêm khóa học",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Tên khóa học
            <input name="name" value="${esc(current.name)}" ${readOnly ? "readonly" : "required"}>
          </label>

          <label>
            Ngôn ngữ
            <select name="language" required>
              ${languageOptions(current.language)}
            </select>
          </label>

          <label>
            Trình độ
            <select name="level" required>
              ${selectOptions(savedCourseOptions("level", ["Cơ bản", "Trung cấp", "Nâng cao"]), current.level)}
            </select>
          </label>

          <label>
            Trình độ đầu vào
            <select name="TrinhDoDauVao" required>
              ${selectOptions(savedCourseOptions("TrinhDoDauVao", ["Người mới bắt đầu", "Cơ bản", "Sơ cấp", "Trung cấp", "Nâng cao"]), current.TrinhDoDauVao || current.level)}
            </select>
          </label>

          <label>
            Trình độ đầu ra
            <select name="TrinhDoDauRa" required>
              ${selectOptions(savedCourseOptions("TrinhDoDauRa", ["Sơ cấp (A1–A2)", "Trung cấp (B1–B2)", "Nâng cao (C1–C2)", "IELTS 5.0", "IELTS 6.0", "IELTS 6.5+", "TOEIC 450–650", "TOEIC 650–800", "HSK 2", "HSK 4", "HSK 6", "TOPIK I cấp 2", "TOPIK II cấp 4", "JLPT N4", "JLPT N3", "JLPT N2", "DELF A2", "DELF B2"]), current.TrinhDoDauRa)}
            </select>
          </label>

          <label>
            Thời lượng
            <select name="duration" required>
              ${selectOptions(Array.from({ length: 24 }, (_, index) => `${index + 1} tháng`), current.duration)}
            </select>
          </label>

          <label>
            Hình thức
            <select name="format">
              ${formatOptions(current.format)}
            </select>
          </label>

          <label>
            Học phí
            <input name="price" type="number" min="0" value="${current.price}" required>
          </label>

          <label>
            Trạng thái
            <select name="active">
              <option value="1" ${current.active !== false ? "selected" : ""}>Đang hoạt động</option>
              <option value="0" ${current.active === false ? "selected" : ""}>Tạm dừng</option>
            </select>
          </label>

          <label>
            Chứng chỉ
            <select name="certificate">
              <option value="yes" ${current.certificate ? "selected" : ""}>Có</option>
              <option value="no" ${!current.certificate ? "selected" : ""}>Không</option>
            </select>
          </label>
        </div>

        <label>
          Tên chứng chỉ
          <input name="certificateName" value="${esc(current.certificateName || "")}">
        </label>

        <div class="form-grid">
          <label>
            Kỹ năng tập trung
            ${courseChoiceOptions("KyNangTapTrung", ["Nghe", "Nói", "Đọc", "Viết"], current.KyNangTapTrung)}
          </label>
          <label>
            Mục tiêu đào tạo
            ${courseChoiceOptions("MucTieuDaoTao", ["Giao tiếp", "Công việc", "Du học", "Luyện thi", "Du lịch", "Định cư"], current.MucTieuDaoTao)}
          </label>
          <label>
            Chứng chỉ mục tiêu
            ${courseChoiceOptions("ChungChiMucTieu", ["IELTS", "TOEIC", "HSK", "TOPIK", "JLPT", "DELF", "DALF", "CEFR"], current.ChungChiMucTieu)}
            <small class="muted">Không chọn nếu khóa học không hướng đến chứng chỉ cụ thể.</small>
          </label>
          <label>
            Điểm đầu vào tối thiểu (bài test / 100)
            <input name="DiemDauVaoToiThieu" type="number" min="0" max="100" step="1" value="${current.DiemDauVaoToiThieu ?? ""}" placeholder="Không bắt buộc">
            <small class="muted">Để trống nếu không đặt điều kiện; áp dụng khi test cùng ngôn ngữ.</small>
          </label>
        </div>

        <label>
          Lịch học mẫu
          <input name="schedule" value="${esc(current.schedule || "")}">
        </label>

        <label>
          Ảnh khóa học
          <div class="course-image-picker">
            <img data-course-image-preview src="${esc(adminImageUrl(current.image))}" alt="Xem trước ảnh khóa học" style="display:block;width:140px;height:88px;object-fit:cover;border-radius:10px;margin:8px 0">
            <input name="imageFile" type="file" accept="image/*">
          </div>
          <input name="image" value="${esc(current.image || "../../IMG/course-english.png")}" readonly>
          <small class="muted">Chọn ảnh mới từ máy; ảnh sẽ được lưu cùng dữ liệu demo.</small>
        </label>

        <label>
          Mô tả
          <textarea name="desc">${esc(current.desc || "")}</textarea>
        </label>

        ${readOnly ? `<div class="access-note">Phiếu đã xử lý. Chỉ được xem lại, không thể chỉnh sửa.</div>` : formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        qs('[name="imageFile"]', form)?.addEventListener("change", event => {
          const file = event.target.files?.[0];
          if (file) qs("[data-course-image-preview]", form).src = URL.createObjectURL(file);
        });

        form.onsubmit = async event => {
          event.preventDefault();

          if (readOnly) return;

          const fd = new FormData(form);

          let image = String(fd.get("image") || "../../IMG/course-english.png").trim();
          const imageFile = qs('[name="imageFile"]', form)?.files?.[0];
          if (imageFile) {
            try {
              image = await readImageFile(imageFile);
            } catch (error) {
              alert(error.message);
              return;
            }
          }

          const course = {
            id: editId || uid("course-"),
            name: String(fd.get("name")).trim(),
            language: String(fd.get("language")).trim(),
            level: String(fd.get("level")).trim(),
            duration: String(fd.get("duration")).trim(),
            durationGroup: durationGroupForMonths(Number.parseInt(String(fd.get("duration") || "").match(/\d+/)?.[0] || "0", 10)),
            format: String(fd.get("format")),
            certificate: fd.get("certificate") === "yes",
            certificateName: String(fd.get("certificateName") || "").trim(),
            TrinhDoDauVao: String(fd.get("TrinhDoDauVao") || "").trim(),
            TrinhDoDauRa: String(fd.get("TrinhDoDauRa") || "").trim(),
            KyNangTapTrung: fd.getAll("KyNangTapTrung"),
            MucTieuDaoTao: fd.getAll("MucTieuDaoTao"),
            ChungChiMucTieu: fd.getAll("ChungChiMucTieu"),
            DiemDauVaoToiThieu: String(fd.get("DiemDauVaoToiThieu") || "").trim() === "" ? null : Number(fd.get("DiemDauVaoToiThieu")),
            price: Number(fd.get("price")) || 0,
            schedule: String(fd.get("schedule") || "").trim(),
            image,
            desc: String(fd.get("desc") || "").trim(),
            active: String(fd.get("active")) !== "0"
          };

          const index = data.courses.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.courses[index] = course;
          } else {
            data.courses.push(course);
          }

          saveData(data);
          addActivity(`${editId ? "Cập nhật" : "Tạo"} khóa học ${course.name}`);
          closeModal();
          renderSection("courses");
        };
      }
    );
  }

  // Tự suy ra nhóm thời lượng phục vụ bộ lọc từ số tháng đã chọn.
  function durationGroupForMonths(months) {
    if (months <= 3) return "1-3";
    if (months <= 6) return "3-6";
    if (months <= 9) return "6-9";
    return "9+";
  }

  // Tạo các thẻ option chọn hình thức học.
  function formatOptions(selected) {
    return ["Online", "Offline", "Hybrid"].map(value =>
      `<option ${selected === value ? "selected" : ""}>${value}</option>`
    ).join("");
  }

  // CLASS MODAL
  function classModal(editId = "") {
    const readOnly = false;
    const current = data.classes.find(item => item.id === editId) || {
      name: "",
      courseId: data.courses[0]?.id || "",
      teacherId: data.teachers[0]?.id || "",
      room: data.rooms[0]?.name || "",
      format: "Offline",
      schedule: "",
      startDate: today(),
      capacity: 20
    };

    openModal(
      editId ? "Sửa lớp học" : "Thêm lớp học",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Tên lớp
            <input name="name" value="${esc(current.name)}" ${readOnly ? "readonly" : "required"}>
          </label>

          <label>
            Khóa học
            <select name="courseId">
              ${data.courses.map(course =>
                `<option value="${course.id}" ${current.courseId === course.id ? "selected" : ""}>
                  ${esc(course.name)}
                </option>`
              ).join("")}
            </select>
          </label>

          <label>
            Giáo viên
            <select name="teacherId">
              ${data.teachers.map(teacher =>
                `<option value="${teacher.id}" ${current.teacherId === teacher.id ? "selected" : ""}>
                  ${esc(teacher.name)}
                </option>`
              ).join("")}
            </select>
          </label>

          <label>
            Phòng
            <select name="room">
              ${data.rooms.map(room =>
                `<option ${current.room === room.name ? "selected" : ""}>
                  ${esc(room.name)}
                </option>`
              ).join("")}
            </select>
          </label>

          <label>
            Hình thức
            <select name="format">${formatOptions(current.format)}</select>
          </label>

          <label>
            Sức chứa
            <input name="capacity" type="number" min="1" value="${current.capacity}">
          </label>

          <label>
            Khai giảng
            <input name="startDate" type="date" value="${current.startDate}">
          </label>
        </div>

        <label>
          Lịch học
          <input name="schedule" value="${esc(current.schedule || "")}" placeholder="T2 · T4 · T6 | 18:30 - 20:00">
        </label>

        ${readOnly ? `<div class="access-note">Phiếu đã xử lý. Chỉ được xem lại, không thể chỉnh sửa.</div>` : formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          if (readOnly) return;

          const fd = new FormData(form);

          const classItem = {
            id: editId || uid("class-"),
            name: String(fd.get("name")).trim(),
            courseId: String(fd.get("courseId")),
            teacherId: String(fd.get("teacherId")),
            room: String(fd.get("room")),
            format: String(fd.get("format")),
            schedule: String(fd.get("schedule") || "").trim(),
            startDate: String(fd.get("startDate")),
            capacity: Number(fd.get("capacity")) || 1,
            status: "Đang mở"
          };

          const index = data.classes.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.classes[index] = classItem;
          } else {
            data.classes.push(classItem);
          }

          saveData(data);
          addActivity(`${editId ? "Cập nhật" : "Tạo"} lớp ${classItem.name}`);
          closeModal();
          renderSection("classes");
        };
      }
    );
  }

  // ROOM MODAL
  function roomModal(editId = "") {
    const readOnly = false;
    const current = data.rooms.find(item => item.id === editId) || {
      name: "",
      capacity: 20,
      location: "Tầng 2",
      equipment: "",
      status: "Trống"
    };

    openModal(
      editId ? "Sửa phòng học" : "Thêm phòng học",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Tên phòng
            <input name="name" value="${esc(current.name)}" ${readOnly ? "readonly" : "required"}>
          </label>

          <label>
            Sức chứa
            <input name="capacity" type="number" min="1" value="${current.capacity}">
          </label>

          <label>
            Vị trí
            <input name="location" value="${esc(current.location || "")}">
          </label>

          <label>
            Trạng thái
            <select name="status">
              ${["Trống","Đang sử dụng","Sẵn sàng"].map(value =>
                `<option ${current.status === value ? "selected" : ""}>${value}</option>`
              ).join("")}
            </select>
          </label>
        </div>

        <label>
          Thiết bị
          <textarea name="equipment">${esc(current.equipment || "")}</textarea>
        </label>

        ${readOnly ? `<div class="access-note">Phiếu đã xử lý. Chỉ được xem lại, không thể chỉnh sửa.</div>` : formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          if (readOnly) return;

          const fd = new FormData(form);

          const room = {
            id: editId || uid("room-"),
            name: String(fd.get("name")).trim(),
            capacity: Number(fd.get("capacity")) || 1,
            location: String(fd.get("location") || "").trim(),
            equipment: String(fd.get("equipment") || "").trim(),
            status: String(fd.get("status"))
          };

          const index = data.rooms.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.rooms[index] = room;
          } else {
            data.rooms.push(room);
          }

          saveData(data);
          closeModal();
          renderSection("rooms");
        };
      }
    );
  }

  // TEACHER MODAL + ACCOUNT
  function teacherModal(editId = "") {
    const current = data.teachers.find(item => item.id === editId) || {
      name: "",
      email: "",
      phone: "",
      specialty: "Tiếng Anh"
    };

    openModal(
      editId ? "Sửa giáo viên" : "Thêm giáo viên",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Họ và tên
            <input name="name" value="${esc(current.name)}" required>
          </label>

          <label>
            Email đăng nhập
            <input name="email" type="email" value="${esc(current.email)}" required>
          </label>

          <label>
            Số điện thoại
            <input name="phone" value="${esc(current.phone || "")}">
          </label>

          <label>
            Chuyên môn
            <input name="specialty" value="${esc(current.specialty || "")}">
          </label>
        </div>

        ${
          editId
            ? `<div class="access-note">Tài khoản giáo viên hiện tại dùng email này. Không cần tạo lại mật khẩu khi chỉnh hồ sơ.</div>`
            : `
              <label>
                Mật khẩu tài khoản
                <input name="password" type="text" value="teacher123" required>
              </label>`
        }

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);
          const email = String(fd.get("email")).trim().toLowerCase();

          const teacher = {
            id: editId || uid("teacher-"),
            name: String(fd.get("name")).trim(),
            email,
            phone: String(fd.get("phone") || "").trim(),
            specialty: String(fd.get("specialty") || "").trim(),
            status: "Đang dạy"
          };

          const index = data.teachers.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.teachers[index] = teacher;

            const accounts = getAccounts();
            const account = accounts.find(item => item.teacherId === teacher.id);
            if (account) {
              account.name = teacher.name;
              account.email = email;
              saveAccounts(accounts);
            }
          } else {
            data.teachers.push(teacher);

            const accounts = getAccounts();

            accounts.push({
              email,
              password: String(fd.get("password") || "teacher123"),
              name: teacher.name,
              role: "teacher",
              teacherId: teacher.id,
              active: true
            });

            saveAccounts(accounts);
          }

          saveData(data);
          addActivity(`${editId ? "Cập nhật" : "Tạo"} giáo viên ${teacher.name}`);
          closeModal();
          renderSection("teachers");
        };
      }
    );
  }

  // STUDENT EDIT / ENROLL
  function studentModal(id) {
    const student = studentById(id);

    if (!student) {
      return;
    }

    openModal(
      "Sửa thông tin học viên",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Họ và tên
            <input name="name" value="${esc(student.name)}" required>
          </label>

          <label>
            Email
            <input value="${esc(student.email)}" readonly>
          </label>

          <label>
            Số điện thoại
            <input name="phone" value="${esc(student.phone || "")}">
          </label>

          <label>
            Ngôn ngữ
            <select name="language">
              ${languageOptions(student.language)}
            </select>
          </label>

          <label>
            Mục tiêu
            <select name="goal">
              ${["Giao tiếp", "Luyện thi", "Công việc", "Du học"].map(value =>
                `<option ${student.goal === value ? "selected" : ""}>${value}</option>`
              ).join("")}
            </select>
          </label>

          <label>
            Trạng thái
            <select name="status">
              ${["Đang học","Chưa đăng ký khóa học","Tạm nghỉ"].map(value =>
                `<option ${student.status === value ? "selected" : ""}>${value}</option>`
              ).join("")}
            </select>
          </label>
        </div>

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);

          Object.assign(student, {
            name: String(fd.get("name")).trim(),
            phone: String(fd.get("phone") || "").trim(),
            language: String(fd.get("language") || "").trim(),
            goal: String(fd.get("goal") || "").trim(),
            status: String(fd.get("status"))
          });

          const studentAccounts = getAccounts();
          const studentAccount = studentAccounts.find(account => account.studentId === student.id);
          if (studentAccount) {
            studentAccount.name = student.name;
            saveAccounts(studentAccounts);
          }

          saveData(data);
          closeModal();
          renderSection("students");
        };
      }
    );
  }

  // Mở hộp thoại ghi danh học viên vào lớp/khóa học.
  function enrollModal(studentId) {
    const student = studentById(studentId);

    if (!student) {
      return;
    }

    openModal(
      `Đăng ký khóa cho ${student.name}`,
      `
      <form class="admin-form">
        <label>
          Khóa học
          <select name="courseId">
            ${data.courses.map(course =>
              `<option value="${course.id}">
                ${esc(course.name)}
              </option>`
            ).join("")}
          </select>
        </label>

        <label>
          Lớp
          <select name="classId" id="adminEnrollClass">
            <option value="">Tự chọn lớp phù hợp</option>
            ${data.classes.map(classItem =>
              `<option value="${classItem.id}">
                ${esc(classItem.name)} · ${esc(courseById(classItem.courseId)?.name || "")}
              </option>`
            ).join("")}
          </select>
        </label>

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        const courseSelect = qs('[name="courseId"]', form);
        const classSelect = qs("#adminEnrollClass", form);

        function filterClasses() {
          const courseId = courseSelect.value;

          classSelect.innerHTML = `
            <option value="">Tự chọn lớp phù hợp</option>
            ${data.classes
              .filter(item => item.courseId === courseId)
              .map(item =>
                `<option value="${item.id}">
                  ${esc(item.name)} · ${esc(item.room)}
                </option>`
              ).join("")}`;
        }

        courseSelect.addEventListener("change", filterClasses);
        filterClasses();

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);
          const courseId = String(fd.get("courseId"));
          const classId = String(
            fd.get("classId") ||
            data.classes.find(item => item.courseId === courseId)?.id ||
            ""
          );

          const exists = data.enrollments.some(enrollment =>
            enrollment.studentId === studentId &&
            enrollment.courseId === courseId &&
            enrollment.status !== "cancelled"
          );

          if (exists) {
            alert("Học viên đã có khóa học này.");
            return;
          }

          data.enrollments.push({
            id: uid("enr-"),
            studentId,
            courseId,
            classId,
            status: "approved",
            registeredAt: today(),
            progress: 0
          });

          student.status = "Đang học";

          saveData(data);
          syncAccountRoles(); // Khách được xếp khóa -> tự thành Học viên
          addActivity(
            `Admin đăng ký ${student.name} vào ${courseById(courseId)?.name || "khóa học"}`
          );

          closeModal();
          renderSection("students");
        };
      }
    );
  }

  // Thang trình độ phù hợp với từng ngôn ngữ.
  const testLevelsByLanguage = {
    "Tiếng Anh": ["A1–A2 (CEFR)", "B1–B2 (CEFR)", "C1–C2 (CEFR)"],
    "Tiếng Hàn": ["TOPIK I · cấp 1–2", "TOPIK II · cấp 3–4", "TOPIK II · cấp 5–6"],
    "Tiếng Trung": ["HSK 1–2", "HSK 3–4", "HSK 5–6"],
    "Tiếng Nhật": ["JLPT N5–N4", "JLPT N3", "JLPT N2–N1"],
    "Tiếng Pháp": ["DELF A1–A2", "DELF B1–B2", "DALF C1–C2"]
  };

  function testLevels(language) {
    return testLevelsByLanguage[language] || ["Sơ cấp", "Trung cấp", "Nâng cao"];
  }

  function legacyTestLevelIndex(level) {
    if (/nâng cao|advanced|C1|C2|N2|N1|5–6/i.test(level)) return 2;
    if (/trung cấp|intermediate|B1|B2|N3|3–4/i.test(level)) return 1;
    return 0;
  }

  // TEST MODAL
  function testModal(editId = "") {
    const current = data.tests.find(test => test.id === editId) || {
      title: "",
      language: "Tiếng Anh",
      level: "Cơ bản",
      durationMinutes: 15,
      questions: []
    };

    const questionText = current.questions.map((question, index) => {
      return [
        `Câu ${index + 1}. ${question.q}`,
        `A. ${question.answers[0] || ""}`,
        `B. ${question.answers[1] || ""}`,
        `C. ${question.answers[2] || ""}`,
        `D. ${question.answers[3] || ""}`,
        `Đáp án: ${["A","B","C","D"][question.correct] || "A"}`
      ].join("\n");
    }).join("\n\n");

    openModal(
      editId ? "Sửa bài test" : "Tạo bài test",
      `
      <form class="admin-form test-form">
        <div class="form-grid">
          <label>
            Tên bài test
            <input name="title" value="${esc(current.title)}" required>
          </label>

          <label>
            Thời lượng (phút)
            <input name="durationMinutes" type="number" min="1" value="${current.durationMinutes}">
          </label>

          <label>
            Ngôn ngữ
          <select name="language" required>
              ${["Tiếng Anh","Tiếng Hàn","Tiếng Trung","Tiếng Nhật","Tiếng Pháp"].map(v => `<option value="${esc(v)}" ${current.language === v ? "selected" : ""}>${esc(v)}</option>`).join("")}
            </select>
          </label>

          <label>
            Trình độ
            <select name="level" required>
              ${testLevels(current.language).map((v, index) => `<option value="${esc(v)}" ${(v === current.level || (!testLevels(current.language).includes(current.level) && index === legacyTestLevelIndex(current.level))) ? "selected" : ""}>${esc(v)}</option>`).join("")}
            </select>
          </label>
        </div>

        <label>
          Ngân hàng câu hỏi
          <textarea name="questionsText" id="questionsText" class="question-bank" placeholder="Câu 1. ...\nA. ...\nB. ...\nC. ...\nD. ...\nĐáp án: A">${esc(questionText)}</textarea>
        </label>

        <div class="access-note">
          Mỗi câu có thể viết theo dạng <b>Câu 1.</b> hoặc <b>1.</b>, tiếp theo là A/B/C/D và <b>Đáp án: A</b>.
        </div>

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        const languageSelect = form.elements.language;
        const levelSelect = form.elements.level;
        languageSelect.addEventListener("change", () => {
          const levels = testLevels(languageSelect.value);
          levelSelect.innerHTML = levels.map(level => `<option value="${esc(level)}">${esc(level)}</option>`).join("");
          levelSelect.value = levels[0];
        });

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);
          const test = {
            id: editId || uid("test-"),
            title: String(fd.get("title") || "").trim(),
            durationMinutes: Number(fd.get("durationMinutes")) || 15,
            language: String(fd.get("language") || "Tiếng Anh").trim(),
            level: String(fd.get("level") || "Cơ bản").trim(),
            questions: parseQuestions(String(fd.get("questionsText") || ""))
          };

          if (!test.questions.length) {
            alert("Bài test cần ít nhất 1 câu hỏi hợp lệ.");
            return;
          }

          const index = data.tests.findIndex(item => item.id === editId);
          if (index >= 0) data.tests[index] = test;
          else data.tests.push(test);

          saveData(data);
          addActivity(`${editId ? "Cập nhật" : "Tạo"} bài test ${test.title}`);
          closeModal();
          renderSection("tests");
        };
      }
    );
  }

  // Phân tích văn bản thô thành danh sách câu hỏi.
  function parseQuestions(text) {
    const lines = text
      .replace(/\r/g, "")
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean);

    const questions = [];
    let current = null;

    const push = () => {
      if (!current) return;
      const clean = {
        q: current.q.trim(),
        answers: [current.answers[0] || "", current.answers[1] || "", current.answers[2] || "", current.answers[3] || ""],
        correct: Math.max(0, ["A","B","C","D"].indexOf(current.correct || "A"))
      };
      if (clean.q && clean.answers.some(Boolean)) questions.push(clean);
      current = null;
    };

    lines.forEach(line => {
      const qMatch = line.match(/^(?:câu\s*)?(\d+)\s*[\.:\-]\s*(.+)$/i);
      const aMatch = line.match(/^([A-D])\s*[\.)\:\-]\s*(.+)$/i);
      const ansMatch = line.match(/^(?:đáp\s*án|answer|correct)\s*[:\-]\s*([A-D])/i);

      if (qMatch) {
        push();
        current = { q: qMatch[2], answers: [], correct: "A" };
        return;
      }
      if (!current) return;
      if (aMatch) {
        current.answers["ABCD".indexOf(aMatch[1].toUpperCase())] = aMatch[2];
        return;
      }
      if (ansMatch) {
        current.correct = ansMatch[1].toUpperCase();
        return;
      }
      current.q += ` ${line}`;
    });

    push();
    return questions;
  }

  // TICKET MODAL
  function ticketModal(type, editId = "", readOnly = false) {
    const current = data.tickets.find(ticket => ticket.id === editId) || {
      name: "",
      contact: "",
      subject: "",
      message: "",
      status: "Mới"
    };

    openModal(
      readOnly
        ? "Xem phiếu đã xử lý"
        : type === "care"
          ? "Phiếu chăm sóc khách hàng"
          : "Xử lý khiếu nại",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Khách hàng
            <input name="name" value="${esc(current.name)}" ${readOnly ? "readonly" : "required"}>
          </label>

          <label>
            Liên hệ
            <input name="contact" value="${esc(current.contact || "")}" ${readOnly ? "readonly" : ""}>
          </label>
        </div>

        <label>
          Chủ đề
          <input name="subject" value="${esc(current.subject || "")}" ${readOnly ? "readonly" : ""}>
        </label>

        <label>
          Nội dung
          <textarea name="message" ${readOnly ? "readonly" : ""}>${esc(current.message || "")}</textarea>
        </label>

        <label>
          Trạng thái
          <select name="status" ${readOnly ? "disabled" : ""}>
            ${["Mới","Đang xử lý","Đã liên hệ","Hoàn tất","Từ chối"].map(value =>
              `<option ${current.status === value ? "selected" : ""}>${value}</option>`
            ).join("")}
          </select>
        </label>

        ${readOnly ? `<div class="access-note">Phiếu đã xử lý. Chỉ được xem lại, không thể chỉnh sửa.</div>` : formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          if (readOnly) return;

          const fd = new FormData(form);

          const ticket = {
            id: editId || uid("ticket-"),
            type,
            name: String(fd.get("name")).trim(),
            contact: String(fd.get("contact") || "").trim(),
            subject: String(fd.get("subject") || "").trim(),
            message: String(fd.get("message") || "").trim(),
            status: String(fd.get("status")),
            createdAt: current.createdAt || today()
          };

          const index = data.tickets.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.tickets[index] = ticket;
          } else {
            data.tickets.unshift(ticket);
          }

          saveData(data);
          addActivity(`Cập nhật phiếu ${type === "care" ? "chăm sóc" : "khiếu nại"}`);
          closeModal();
          renderSection(type === "care" ? "care" : "complaints");
        };
      }
    );
  }

  // STAFF MODAL
  function staffModal(editId = "") {
    const current = data.staff.find(item => item.id === editId) || {
      name: "",
      email: "",
      phone: "",
      role: "staff",
      permissions: ["dashboard"]
    };

    openModal(
      editId ? "Sửa nhân viên" : "Thêm nhân viên",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Họ và tên
            <input name="name" value="${esc(current.name)}" required>
          </label>

          <label>
            Email
            <input name="email" type="email" value="${esc(current.email)}" required>
          </label>

          <label>
            Số điện thoại
            <input name="phone" value="${esc(current.phone || "")}">
          </label>

          <label>
            Loại tài khoản
            <select name="role">
              <option value="staff" ${current.role === "staff" ? "selected" : ""}>Nhân viên</option>
              <option value="accountant" ${current.role === "accountant" ? "selected" : ""}>Kế toán</option>
            </select>
          </label>

          <label>
            Lương cơ bản
            <input name="baseSalary" type="number" min="0" value="${Number(current.baseSalary) || 8000000}">
          </label>

          <label>
            Phụ cấp mặc định
            <input name="allowance" type="number" min="0" value="${Number(current.allowance) || 0}">
          </label>

          <label>
            Khấu trừ mặc định
            <input name="deduction" type="number" min="0" value="${Number(current.deduction) || 0}">
          </label>
        </div>

        ${
          editId
            ? `<div class="access-note">Chỉnh sửa hồ sơ không tự đổi mật khẩu.</div>`
            : `<label>Mật khẩu<input name="password" value="staff123" required></label>`
        }

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          const fd = new FormData(form);
          const email = String(fd.get("email")).trim().toLowerCase();

          const staff = {
            id: editId || uid("staff-"),
            name: String(fd.get("name")).trim(),
            email,
            phone: String(fd.get("phone") || "").trim(),
            role: String(fd.get("role")),
            status: "Đang làm",
            baseSalary: Number(fd.get("baseSalary")) || 0,
            allowance: Number(fd.get("allowance")) || 0,
            deduction: Number(fd.get("deduction")) || 0,
            permissions: current.permissions || ["dashboard"]
          };

          const index = data.staff.findIndex(item => item.id === editId);

          if (index >= 0) {
            data.staff[index] = staff;

            const accounts = getAccounts();
            const account = accounts.find(item => item.staffId === staff.id);
            if (account) {
              account.name = staff.name;
              account.email = email;
              account.role = staff.role;
              saveAccounts(accounts);
            }
          } else {
            data.staff.push(staff);

            const accounts = getAccounts();

            if (!accounts.some(account => account.email === email)) {
              accounts.push({
                email,
                password: String(fd.get("password") || "staff123"),
                name: staff.name,
                role: staff.role,
                staffId: staff.id,
                active: true
              });

              saveAccounts(accounts);
            }
          }

          saveData(data);
          addActivity(`${editId ? "Cập nhật" : "Tạo"} tài khoản ${staff.name}`);
          syncAdminUser();
          closeModal();
          renderSection("staff");
          renderSection("permissions");
        };
      }
    );
  }

  // PERMISSION MODAL
  function permissionModal(staffId) {
    if (user.role !== "admin") {
      return;
    }

    const staff = data.staff.find(item => item.id === staffId);

    if (!staff) {
      return;
    }

    openModal(
      `Phân quyền · ${staff.name}`,
      `
      <form class="admin-form">
        <div class="permission-grid">
          ${
            PERMISSIONS
              .filter(([key]) => !["accounts", "permissions", "loginHistory"].includes(key))
              .map(([key, label]) => `
              <label class="permission-item">
                <input
                  type="checkbox"
                  name="permission"
                  value="${key}"
                  ${staff.permissions.includes(key) ? "checked" : ""}
                >
                ${label}
              </label>`
            ).join("")
          }
        </div>

        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);

        form.onsubmit = event => {
          event.preventDefault();

          staff.permissions = [
            ...form.querySelectorAll(
              'input[name="permission"]:checked'
            )
          ].map(input => input.value);

          saveData(data);

          if (staff.id === currentUser()?.staffId) {
            syncAdminUser();
          }

          closeModal();
          renderSection("permissions");
        };
      }
    );
  }
