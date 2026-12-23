// Trang Khóa học của tôi (học viên): danh sách khóa đã đăng ký và tiến độ.

// Khởi tạo trang và hiển thị các khóa học học viên đã đăng ký.
document.addEventListener("DOMContentLoaded", () => {
  const root = qs("#myCourses");
  if (!root) return;

  const user = currentUser();
  if (isGuestUser(user)) {
    root.innerHTML = guestAreaNotice("Khóa học của tôi");
    return;
  }
  if (!user || user.role !== "student") {
    location.href = "index.html";
    return;
  }

  const enrollments = myEnrollments(user.studentId);
  if (!enrollments.length) {
    root.innerHTML = `<div class="notice-inline">Bạn chưa đăng ký khóa học.</div>`;
    return;
  }

  root.innerHTML = enrollments.map(e => {
    const course = courseById(e.courseId);
    const cls = classById(e.classId);
    const progress = Math.max(0, Math.min(100, Number(e.progress) || 0));

    return `
      <article class="my-course">
        <img src="${course?.image || "../../IMG/course-english.png"}" alt="${esc(course?.name || "")}">
        <div>
          <span>${esc(course?.language || "")} · ${esc(course?.format || "")}</span>
          <h3>${esc(course?.name || "Khóa học")}</h3>
          <p>${esc(course?.duration || "")}<br>Lớp: ${esc(cls?.name || "Chưa xếp lớp")}</p>
          <p>${esc(cls?.schedule || course?.schedule || "")}</p>
          <strong>Tiến độ ${progress}%</strong>
          <div class="progress"><span style="width:${progress}%"></span></div>
          <small class="progress-note">Tiến độ được cập nhật theo điểm danh của giáo viên.</small>
        </div>
      </article>`;
  }).join("");

});
