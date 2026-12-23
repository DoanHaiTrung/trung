// Trang Hồ sơ cá nhân: thông tin và xác thực hồ sơ của học viên/giáo viên.
// Khởi tạo trang hồ sơ, chọn giao diện theo vai trò.
document.addEventListener("DOMContentLoaded", () => {
  const root = qs("#profileArea");
  if (!root) return;

  const user = currentUser();
  if (!user) {
    location.href = "index.html#account";
    return;
  }

  // Chỉ nhận đường dẫn nội bộ dạng ten-trang.html?id=... để tránh chuyển hướng ra ngoài.
  const rawReturn = new URLSearchParams(location.search).get("return") || "";
  const returnUrl = /^[a-z0-9-]+\.html(\?[A-Za-z0-9=&%_.-]*)?$/i.test(rawReturn) ? rawReturn : "";

  if (isMemberRole(user.role)) {
    renderMember();
    return;
  }

  if (user.role === "teacher") {
    renderTeacher();
    return;
  }

  root.innerHTML = `<div class="notice-inline">Tài khoản ${esc(roleName(user.role))} sử dụng khu vực quản trị.</div>`;

  // ---------- Khách / Học viên ----------
  function renderMember() {
    const account = currentUser();
    const student = ensureStudentProfile(account);

    if (!student) {
      root.innerHTML = `<div class="notice-inline">Không thể tạo hồ sơ. Vui lòng đăng nhập lại.</div>`;
      return;
    }

    const enrolled = hasEnrollment(student.id);
    const verified = isProfileVerified(student);
    const role = currentUser()?.role || account.role;

    const hint = verified
      ? "Thông tin của bạn đã được xác thực. Bạn có thể đăng ký khóa học."
      : returnUrl
        ? "Bạn cần điền đủ các mục có dấu * rồi bấm “Lưu & xác thực thông tin”. Xong hệ thống sẽ đưa bạn quay lại trang đăng ký khóa học."
        : "Bạn cần điền đủ các mục có dấu * rồi bấm “Lưu & xác thực thông tin” trước khi đăng ký khóa học.";

    root.innerHTML = `
      <div class="profile-grid">
        <aside class="profile-card">
          <label class="avatar-upload" title="Bấm vào ảnh để tải ảnh lên">
            <div class="avatar-large">
              ${student.avatar
                ? `<img src="${esc(student.avatar)}" alt="Ảnh đại diện">`
                : esc((student.name || "M")[0].toUpperCase())}
            </div>
            <input id="profileAvatar" type="file" accept="image/*" hidden>
          </label>
          <h2>${esc(student.name)}</h2>
          <p>${esc(student.email)}<br>${esc(student.phone || "Chưa có số điện thoại")}</p>
          <div class="badge-row">
            <span>${esc(roleName(role))}</span>
            <span>${enrolled ? "Đang học" : "Chưa đăng ký khóa"}</span>
          </div>
          <div class="verify-badge ${verified ? "ok" : "todo"}">
            ${verified ? "✔ Đã xác thực thông tin" : "⚠ Chưa xác thực thông tin"}
          </div>
        </aside>

        <form class="form-card" id="profileForm" novalidate>
          <div class="verify-banner ${verified ? "ok" : "todo"}">${esc(hint)}</div>

          <div class="grid-2">
            <label>Họ và tên <em>*</em>
              <input name="name" value="${esc(student.name || "")}" autocomplete="name">
              <small class="field-error" data-error-for="name"></small>
            </label>
            <label>Email (tài khoản)
              <input value="${esc(student.email || "")}" readonly>
            </label>
            <label>Số điện thoại <em>*</em>
              <input name="phone" value="${esc(student.phone || "")}" inputmode="tel" autocomplete="tel" placeholder="Ví dụ: 0912345678">
              <small class="field-error" data-error-for="phone"></small>
            </label>
            <label>Ngày sinh <em>*</em>
              <input name="dob" type="date" value="${esc(student.dob || "")}" max="${today()}">
              <small class="field-error" data-error-for="dob"></small>
            </label>
            <label>Ngôn ngữ quan tâm
              <select name="language">
                ${languageOptions(student.language)}
              </select>
            </label>
            <label>Mục tiêu học
              <select name="goal">
                ${["Giao tiếp", "Luyện thi", "Công việc", "Du học"].map(v =>
                  `<option ${student.goal === v ? "selected" : ""}>${v}</option>`
                ).join("")}
              </select>
            </label>
          </div>

          <label>Địa chỉ <em>*</em>
            <input name="address" value="${esc(student.address || "")}" autocomplete="street-address" placeholder="Số nhà, đường, phường/xã, tỉnh/thành">
            <small class="field-error" data-error-for="address"></small>
          </label>

          <label>Ghi chú
            <textarea name="note">${esc(student.note || "")}</textarea>
          </label>

          <button class="btn primary" type="submit">Lưu & xác thực thông tin</button>
          <div id="profileMessage" class="message"></div>
        </form>
      </div>`;

    const form = qs("#profileForm");

    // Kiểm tra ngay khi người dùng hoàn thành một trường và chuyển sang trường khác.
    // Dùng dữ liệu hiện tại trên form để không phải chờ bấm nút lưu.
    const validateProfileField = field => {
      if (!field?.name || !["name", "phone", "dob", "address"].includes(field.name)) return;

      const formData = new FormData(form);
      const issues = profileIssues({
        name: formData.get("name"),
        phone: formData.get("phone"),
        dob: formData.get("dob"),
        address: formData.get("address")
      });
      const error = qs(`[data-error-for="${field.name}"]`, form);
      const message = issues[field.name] || "";

      if (error) error.textContent = message;
      field.classList.toggle("invalid", Boolean(message));
      field.setAttribute("aria-invalid", message ? "true" : "false");
    };

    qs("#profileAvatar")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const image = qs(".avatar-upload img", root);
        if (image) image.src = String(reader.result);
        else {
          qs(".avatar-large", root).innerHTML = `<img src="${esc(String(reader.result))}" alt="Ảnh đại diện">`;
        }
      };
      reader.readAsDataURL(file);
    });

    // Xóa báo lỗi khi người dùng chỉnh sửa trường.
    form.addEventListener("input", event => {
      const holder = qs(`[data-error-for="${event.target.name}"]`, form);
      if (holder) holder.textContent = "";
      event.target.classList.remove("invalid");
      event.target.removeAttribute("aria-invalid");
    });

    form.querySelectorAll("[name]").forEach(field => {
      field.addEventListener("blur", () => validateProfileField(field));
    });

    // Kiểm tra, lưu và xác thực hồ sơ học viên.
    form.addEventListener("submit", event => {
      event.preventDefault();

      const fd = new FormData(form);
      const data = getData();
      const record = data.students.find(item => item.id === student.id);
      if (!record) return;

      const selectedAvatar = qs("#profileAvatar")?.files?.[0];
      if (selectedAvatar) {
        if (!selectedAvatar.type.startsWith("image/")) {
          qs("#profileMessage").textContent = "Vui lòng chọn đúng file ảnh.";
          return;
        }
        if (selectedAvatar.size > 3 * 1024 * 1024) {
          qs("#profileMessage").textContent = "Ảnh không được vượt quá 3 MB.";
          return;
        }
      }

      ["name", "phone", "dob", "language", "goal", "address", "note"].forEach(key => {
        record[key] = String(fd.get(key) || "").trim();
      });
      record.phone = record.phone.replace(/[\s.\-]/g, "");

      const issues = profileIssues(record);
      const complete = Object.keys(issues).length === 0;

      record.verified = complete;
      record.verifiedAt = complete ? today() : "";
      record.status = hasEnrollment(record.id) ? "Đang học" : "Chưa đăng ký khóa học";

      saveData(data);
      if (selectedAvatar) {
        const reader = new FileReader();
        reader.onload = () => {
          record.avatar = String(reader.result);
          saveData(data);
          patchAccount(account.email, { name: record.name || account.name, avatar: record.avatar });
          if (complete) renderMember();
          buildHeader();
        };
        reader.readAsDataURL(selectedAvatar);
      } else {
        patchAccount(account.email, { name: record.name || account.name, avatar: record.avatar || "" });
      }
      addActivity(`${record.name} cập nhật hồ sơ`);

      qsa("[data-error-for]", form).forEach(item => { item.textContent = ""; });
      qsa("input", form).forEach(item => {
        item.classList.remove("invalid");
        item.removeAttribute("aria-invalid");
      });

      if (!complete) {
        Object.entries(issues).forEach(([key, text]) => {
          const holder = qs(`[data-error-for="${key}"]`, form);
          if (holder) holder.textContent = text;
          const field = qs(`[name="${key}"]`, form);
          field?.classList.add("invalid");
          field?.setAttribute("aria-invalid", "true");
        });

        const missing = Object.keys(issues).map(key => PROFILE_FIELD_LABEL[key]).join(", ");
        buildHeader();
        qs("#profileMessage").textContent =
          `Đã lưu nhưng chưa xác thực. Cần bổ sung hoặc sửa: ${missing}.`;
        qs(`[name="${Object.keys(issues)[0]}"]`, form)?.focus();
        return;
      }

      if (returnUrl) {
        sessionStorage.setItem("yuna_toast", JSON.stringify({
          title: "Xác thực thông tin thành công",
          text: "Bây giờ bạn có thể đăng ký khóa học."
        }));
        qs("#profileMessage").textContent = "Xác thực thành công. Đang quay lại trang khóa học...";
        setTimeout(() => { location.href = returnUrl; }, 800);
        return;
      }

      renderMember();
      buildHeader();
      qs("#profileMessage").textContent = "Đã lưu và xác thực thông tin cá nhân.";
    });
  }

  // Lấy danh sách ngôn ngữ đang có khóa học tại trung tâm.
  function languageOptions(selected) {
    const languages = [...new Set([
      "Tiếng Anh", "Tiếng Hàn", "Tiếng Trung", "Tiếng Nhật", "Tiếng Pháp",
      ...getData().courses.map(course => course.language)
    ].filter(Boolean))];

    return languages.map(language =>
      `<option value="${esc(language)}" ${selected === language ? "selected" : ""}>${esc(language)}</option>`
    ).join("");
  }

  // ---------- Giáo viên ----------
  function renderTeacher() {
    const teacher = teacherById(user.teacherId);
    const data = getData();
    const classes = data.classes.filter(item => item.teacherId === user.teacherId);
    const students = data.enrollments.filter(item =>
      classes.some(cls => cls.id === item.classId) && item.status !== "cancelled"
    );

    root.innerHTML = `
      <div class="profile-grid">
        <aside class="profile-card">
          <label class="avatar-upload" title="Bấm vào ảnh để tải ảnh lên">
            <div class="avatar-large">
              ${user.avatar
                ? `<img src="${esc(user.avatar)}" alt="Ảnh đại diện">`
                : esc((user.name || "G")[0].toUpperCase())}
            </div>
            <input id="teacherAvatar" type="file" accept="image/*" hidden>
          </label>
          <h2>${esc(user.name)}</h2>
          <p>${esc(user.email)}<br>${esc(teacher?.phone || "")}</p>
          <div class="badge-row">
            <span>Giáo viên</span>
            <span>${esc(teacher?.specialty || "")}</span>
          </div>
        </aside>

        <div class="form-card">
          <h3>Thông tin giảng dạy</h3>
          <div class="grid-2">
            <div class="notice-inline">Lớp phụ trách: <b>${classes.length}</b></div>
            <div class="notice-inline">Học viên theo dõi: <b>${students.length}</b></div>
          </div>

          ${teacher ? `
            <form id="teacherForm" novalidate>
              <div class="grid-2">
                <label>Họ và tên <em>*</em>
                  <input name="name" value="${esc(teacher.name || user.name || "")}">
                  <small class="field-error" data-error-for="name"></small>
                </label>
                <label>Email (tài khoản)
                  <input value="${esc(user.email)}" readonly>
                </label>
                <label>Số điện thoại <em>*</em>
                  <input name="phone" value="${esc(teacher.phone || "")}" inputmode="tel" placeholder="Ví dụ: 0912345678">
                  <small class="field-error" data-error-for="phone"></small>
                </label>
              </div>
              <button class="btn primary" type="submit">Lưu thông tin</button>
              <div id="teacherMessage" class="message"></div>
            </form>` : `<div class="notice-inline">Tài khoản chưa được liên kết hồ sơ giáo viên. Vui lòng liên hệ quản trị viên.</div>`}
        </div>
      </div>`;

    // Lưu thông tin hồ sơ giáo viên.
    qs("#teacherAvatar")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file || !file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) return;
      const reader = new FileReader();
      reader.onload = () => {
        const avatar = qs(".avatar-large", root);
        avatar.innerHTML = `<img src="${esc(String(reader.result))}" alt="Ảnh đại diện">`;
      };
      reader.readAsDataURL(file);
    });

    qs("#teacherForm")?.addEventListener("submit", event => {
      event.preventDefault();

      const form = event.currentTarget;
      const fd = new FormData(form);
      const name = String(fd.get("name") || "").trim();
      const phone = String(fd.get("phone") || "").replace(/[\s.\-]/g, "");

      const issues = profileIssues({ name, phone, dob: "2000-01-01", address: "placeholder-address" });
      delete issues.dob;
      delete issues.address;

      qsa("[data-error-for]", form).forEach(item => { item.textContent = ""; });

      if (Object.keys(issues).length) {
        Object.entries(issues).forEach(([key, text]) => {
          const holder = qs(`[data-error-for="${key}"]`, form);
          if (holder) holder.textContent = text;
        });
        return;
      }

      const latest = getData();
      const record = latest.teachers.find(item => item.id === user.teacherId);
      if (!record) return;

      record.name = name;
      record.phone = phone;
      saveData(latest);
      const selectedAvatar = qs("#teacherAvatar")?.files?.[0];
      if (selectedAvatar) {
        const reader = new FileReader();
        reader.onload = () => patchAccount(user.email, { name, avatar: String(reader.result) });
        reader.readAsDataURL(selectedAvatar);
      } else {
        patchAccount(user.email, { name });
      }
      addActivity(`${name} cập nhật hồ sơ giáo viên`);
      renderTeacher();
      buildHeader();
      qs("#teacherMessage").textContent = "Đã lưu thông tin cá nhân.";
    });
  }
});
