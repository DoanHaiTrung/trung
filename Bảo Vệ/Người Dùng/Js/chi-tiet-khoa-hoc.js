// Trang chi tiết khóa học.

// Hiển thị thông tin khóa học.
document.addEventListener("DOMContentLoaded", () => {
  const root = qs("#courseDetail");
  if (!root) return;

  const id = new URLSearchParams(location.search).get("id") || "c-eng";
  const course = courseById(id) || getData().courses[0];
  const user = currentUser();

  const already = user && isMemberRole(user.role)
    && myEnrollments(user.studentId).some(e => e.courseId === course.id);

  const classes = getData().classes.filter(c =>
    c.courseId === course.id && c.status !== "Đã đóng"
  );

  root.innerHTML = `
    <div class="detail-shell">
      <div class="detail-image">
        <img src="${course.image}" alt="${esc(course.name)}">
      </div>

      <div class="detail-main">
        <span class="eyebrow">${esc(course.language)} · ${esc(course.level)}</span>
        <h1 class="course-detail-title">${esc(course.name)}</h1>
        <p class="lead">${esc(course.desc)}</p>

        <div class="detail-stats">
          <div><small>Thời lượng</small><strong>${esc(course.duration)}</strong></div>
          <div><small>Hình thức</small><strong>${esc(course.format)}</strong></div>
          <div><small>Chứng chỉ</small><strong>${course.certificate ? esc(course.certificateName || "Có") : "Không"}</strong></div>
          <div><small>Học phí</small><strong>${money(course.price)}</strong></div>
          <div><small>Trình độ đầu vào</small><strong>${esc(course.TrinhDoDauVao || course.level || "Chưa cập nhật")}</strong></div>
          <div><small>Trình độ đầu ra</small><strong>${esc(course.TrinhDoDauRa || "Chưa cập nhật")}</strong></div>
        </div>

        <div class="detail-block">
          <h3>Lộ trình và mục tiêu</h3>
          <p><b>Kỹ năng tập trung:</b> ${esc((course.KyNangTapTrung || []).join(", ") || "Đang cập nhật")}</p>
          <p><b>Mục tiêu đào tạo:</b> ${esc((course.MucTieuDaoTao || []).join(", ") || "Đang cập nhật")}</p>
          <p><b>Chứng chỉ mục tiêu:</b> ${esc((course.ChungChiMucTieu || []).join(", ") || "Không đặt mục tiêu chứng chỉ cụ thể")}</p>
          ${course.DiemDauVaoToiThieu !== null && course.DiemDauVaoToiThieu !== undefined && course.DiemDauVaoToiThieu !== "" ? `<p><b>Điểm đầu vào tối thiểu:</b> ${esc(course.DiemDauVaoToiThieu)}/100 trong bài kiểm tra xếp lớp.</p>` : ""}
        </div>

        <div class="detail-block">
          <h3>Lịch học dự kiến</h3>
          <p>${esc(course.schedule)}</p>
        </div>

        <div class="detail-block">
          <h3>Lớp đang mở</h3>
          <div class="class-list">
            ${
              classes.length
                ? classes.map(c => {
                    const teacher = teacherById(c.teacherId);
                    return `
                      <div>
                        <b>${esc(c.name)}</b>
                        <span>
                          ${esc(c.format)} · ${esc(c.room)}<br>
                          GV ${esc(teacher?.name || "Chưa phân công")}<br>
                          ${esc(c.schedule)}
                        </span>
                      </div>`;
                  }).join("")
                : `<div><b>Đang cập nhật</b><span>Liên hệ để được xếp lớp.</span></div>`
            }
          </div>
        </div>

        <div class="detail-block">
          <ul>
            <li>Theo dõi lịch, thông báo và tiến độ ngay trên website.</li>
            <li>Giáo viên điểm danh và cập nhật nhận xét theo từng buổi.</li>
            <li>Học viên có biểu mẫu xin nghỉ/đổi lịch.</li>
          </ul>
        </div>

        <div class="enroll-box">
          <div>
            <small>Học phí</small>
            <strong>${money(course.price)}</strong>
          </div>
          <div>
            ${
              already
                ? `<a class="btn ghost" href="khoa-hoc-cua-toi.html">Đã đăng ký · Xem khóa học</a>`
                : `<button class="btn primary" id="enrollBtn">Đăng ký khóa học →</button>`
            }
          </div>
        </div>

        <div id="enrollMessage" class="notice-line"></div>
      </div>
    </div>`;

  // Xử lý đăng ký khóa học.
  qs("#enrollBtn")?.addEventListener("click", () => {
    const current = currentUser();

    if (!current) {
      window.AccountUI?.requireLogin({
        courseId: course.id,
        text: "Hãy đăng nhập để thực hiện đăng ký khóa học."
      });
      return;
    }
    if (!isMemberRole(current.role)) {
      qs("#enrollMessage").textContent = "Chỉ tài khoản khách hoặc học viên mới đăng ký khóa học.";
      return;
    }

    const profile = ensureStudentProfile(current);

    if (!isProfileVerified(profile)) {
      const missing = Object.keys(profileIssues(profile))
        .map(key => PROFILE_FIELD_LABEL[key]);
      const detail = missing.length
        ? ` Còn thiếu hoặc chưa hợp lệ: ${missing.join(", ")}.`
        : " Bạn chỉ cần bấm “Lưu & xác thực thông tin”.";

      window.AccountUI?.confirmDialog({
        title: "Cần xác thực thông tin",
        text: `Bạn cần cập nhật và xác thực thông tin cá nhân trước khi đăng ký khóa học.${detail}`,
        okText: "Cập nhật ngay",
        cancelText: "Để sau",
        onOk: () => {
          const back = `chi-tiet-khoa-hoc.html?id=${encodeURIComponent(course.id)}`;
          location.href = `thong-tin-hoc-vien.html?return=${encodeURIComponent(back)}`;
        }
      });
      return;
    }

    openPaymentQR(current, profile);
  });

  // Mở mã QR thanh toán.
  function openPaymentQR(current, profile) {
    const existing = document.querySelector("#paymentQrModal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "paymentQrModal";
    modal.className = "payment-qr-modal";
    modal.innerHTML = `
      <div class="payment-qr-backdrop" data-close-payment></div>
      <div class="payment-qr-dialog" role="dialog" aria-modal="true" aria-labelledby="paymentQrTitle">
        <button class="payment-qr-close" type="button" aria-label="Đóng" data-close-payment>×</button>
        <div class="payment-qr-head">
          <span class="payment-qr-eyebrow">THANH TOÁN KHÓA HỌC</span>
          <h2 id="paymentQrTitle">Quét mã QR để đăng ký</h2>
          <p>Đăng nhập thành công. Vui lòng quét mã QR bên dưới để thanh toán học phí <strong>${money(course.price)}</strong>.</p>
        </div>
        <div class="payment-qr-image-wrap">
          <img src="../../IMG/qr-thanh-toan-vietcombank.jpg" alt="Mã QR thanh toán Vietcombank">
        </div>
        <div class="payment-qr-info">
          <strong>${esc(current.name || "Học viên")}</strong>
          <span>${esc(course.name)}</span>
        </div>
        <small class="payment-qr-note">Vui lòng quét mã QR để thanh toán học phí. Bạn có thể đóng cửa sổ bằng nút × hoặc bấm ra ngoài.</small>
      </div>`;

    document.body.appendChild(modal);
    document.body.classList.add("payment-modal-open");

    modal.querySelectorAll("[data-close-payment]").forEach(el =>
      el.addEventListener("click", closePaymentQR)
    );
    // Ghi nhận đăng ký.
    enrollStudent(profile.id);
  }

  // Đóng mã QR thanh toán.
  function closePaymentQR() {
    document.querySelector("#paymentQrModal")?.remove();
    document.body.classList.remove("payment-modal-open");
  }

  // Lưu thông tin đăng ký khóa học.
  function enrollStudent(studentId) {
    const data = getData();
    const student = data.students.find(item => item.id === studentId);

    // Kiểm tra xác thực thông tin.
    if (!isProfileVerified(student)) {
      qs("#enrollMessage").textContent = "Vui lòng xác thực thông tin cá nhân trước khi đăng ký.";
      return;
    }

    if (data.enrollments.some(e =>
      e.studentId === studentId && e.courseId === course.id && e.status !== "cancelled"
    )) {
      qs("#enrollMessage").textContent = "Bạn đã đăng ký khóa học này.";
      return;
    }

    const openClass = data.classes.find(c =>
      c.courseId === course.id && c.status !== "Đã đóng"
    );

    data.enrollments.push({
      id: uid("enr-"),
      studentId,
      courseId: course.id,
      classId: openClass?.id || "",
      status: "approved",
      registeredAt: today(),
      progress: 0
    });

    student.status = "Đang học";

    data.notifications.unshift({
      id: uid("n-"),
      title: "Đăng ký khóa học thành công",
      content: `Bạn đã đăng ký ${course.name}.`,
      audience: "student",
      targetId: studentId,
      createdAt: today()
    });

    data.activity.unshift(`${student.name || currentUser().name} đăng ký ${course.name}`);
    saveData(data);

    // Cập nhật vai trò học viên.
    patchAccount(currentUser().email, { role: "student" });

    qs("#enrollMessage").textContent =
      "Đăng ký thành công. Menu tài khoản đã mở thêm Khóa học của tôi, Lịch học, Thông báo và Xin nghỉ.";

    buildHeader();
  }
});
