// Hồ sơ học viên: kiểm tra thông tin hợp lệ, xác thực hồ sơ, tự tạo hồ sơ cho tài khoản Khách/Học viên.
// Cần nạp sau tai-khoan.js và dang-ky-khoa-hoc.js.

// ---------- Hồ sơ cá nhân & xác thực thông tin ----------
const PHONE_PATTERN = /^(0|\+84)\d{9}$/;

// Danh sách thông tin còn thiếu / chưa hợp lệ (rỗng = đủ điều kiện xác thực).
function profileIssues(student) {
  const issues = {};
  const s = student || {};

  if (String(s.name || "").trim().length < 2) {
    issues.name = "Vui lòng nhập họ và tên.";
  }

  const phone = String(s.phone || "").replace(/[\s.\-]/g, "");
  if (!phone) issues.phone = "Vui lòng nhập số điện thoại.";
  else if (!PHONE_PATTERN.test(phone)) issues.phone = "Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).";

  if (!s.dob) {
    issues.dob = "Vui lòng chọn ngày sinh.";
  } else {
    const born = new Date(s.dob + "T00:00:00");
    const now = new Date();
    const age = (now - born) / (365.25 * 24 * 3600 * 1000);
    if (Number.isNaN(born.getTime()) || age < 5 || age > 100) {
      issues.dob = "Ngày sinh chưa hợp lệ.";
    }
  }

  if (String(s.address || "").trim().length < 6) {
    issues.address = "Vui lòng nhập địa chỉ (ít nhất 6 ký tự).";
  }

  return issues;
}

// Nhãn các trường hồ sơ cá nhân.
const PROFILE_FIELD_LABEL = {
  name: "Họ và tên",
  phone: "Số điện thoại",
  dob: "Ngày sinh",
  address: "Địa chỉ"
};

// Kiểm tra hồ sơ đã xác thực và hợp lệ chưa.
function isProfileVerified(student) {
  return Boolean(student && student.verified === true) &&
    Object.keys(profileIssues(student)).length === 0;
}

// Bảo đảm tài khoản Khách/Học viên luôn có hồ sơ; chưa có thì tạo và liên kết.
function ensureStudentProfile(user = currentUser()) {
  if (!user || !isMemberRole(user.role)) return null;

  const data = getData();
  let student = user.studentId
    ? data.students.find(item => item.id === user.studentId)
    : null;

  if (student) return student;

  student = data.students.find(item =>
    String(item.email || "").trim().toLowerCase() ===
    String(user.email || "").trim().toLowerCase()
  );

  if (!student) {
    student = {
      id: uid("stu-"),
      name: user.name || "",
      email: String(user.email || "").trim().toLowerCase(),
      phone: "",
      language: "",
      goal: "",
      status: "Chưa đăng ký khóa học",
      verified: false,
      joinedAt: today()
    };
    data.students.push(student);
  }

  // Dữ liệu cũ: các lượt đăng ký bị lưu khi tài khoản chưa có hồ sơ (thiếu studentId)
  // được gán về hồ sơ vừa tạo để học viên không mất khóa học đã đăng ký.
  data.enrollments.forEach(item => {
    if (!item.studentId) item.studentId = student.id;
  });

  saveData(data);
  patchAccount(user.email, { studentId: student.id });

  return student;
}

// Khi tải trang: bảo đảm tài khoản đang đăng nhập có hồ sơ học viên.
document.addEventListener("DOMContentLoaded", () => {
  ensureStudentProfile();
});
