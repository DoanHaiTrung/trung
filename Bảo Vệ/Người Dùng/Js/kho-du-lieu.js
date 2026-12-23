// Kho dữ liệu hệ thống trong localStorage: khóa lưu trữ, dữ liệu mẫu, đọc/ghi, nhật ký hoạt động, thông báo.
// Cần nạp sau datademo.js và tien-ich.js.

const MK = {
  data: "yuna_data_v8",
  accounts: "yuna_accounts_v8",
  user: "yuna_user_v8",
  login: "yuna_login_v8",
  pending: "yuna_pending_course_v8",
  pendingTest: "mermaid_pending_test_v1"
};

// Tạo dữ liệu mẫu ban đầu: lấy toàn bộ từ datademo.js (window.YUNA_DEMO).
// Nếu thiếu datademo.js thì khởi tạo hệ thống rỗng để trang vẫn chạy được.
function seedData() {
  if (window.YUNA_DEMO?.data) return clone(window.YUNA_DEMO.data);

  console.warn("Chưa nạp datademo.js — dùng dữ liệu rỗng.");
  return {
    courses: [], teachers: [], students: [], classes: [], rooms: [],
    enrollments: [], attendance: [], leaveRequests: [], payroll: [],
    loginHistory: [], tests: [], testResults: [], tickets: [],
    staff: [], notifications: [], activity: []
  };
}

// Đọc dữ liệu hệ thống từ localStorage (tạo mẫu nếu chưa có).
function getData() {
  try {
    const raw = localStorage.getItem(MK.data);

    if (!raw) {
      const data = seedData();
      saveData(data);
      return data;
    }

    const data = JSON.parse(raw);

    // Update stale demo tests in localStorage while preserving admin-created tests.
    let demoDataChanged = false;
    const courseFields = [
      "TrinhDoDauVao", "TrinhDoDauRa", "KyNangTapTrung", "MucTieuDaoTao",
      "ChungChiMucTieu", "DiemDauVaoToiThieu"
    ];
    const demoCourses = window.YUNA_DEMO?.data?.courses || [];
    if (!Array.isArray(data.courses)) data.courses = [];
    data.courses.forEach(course => {
      const demoCourse = demoCourses.find(item => item.id === course.id);
      courseFields.forEach(field => {
        if (course[field] !== undefined) return;
        if (demoCourse?.[field] !== undefined) {
          course[field] = clone(demoCourse[field]);
        } else if (field === "TrinhDoDauVao") {
          course[field] = course.level || "";
        } else if (field === "DiemDauVaoToiThieu") {
          course[field] = null;
        } else if (field === "KyNangTapTrung" || field === "MucTieuDaoTao" || field === "ChungChiMucTieu") {
          course[field] = [];
        } else {
          course[field] = "";
        }
        demoDataChanged = true;
      });
    });
    const demoTests = window.YUNA_DEMO?.data?.tests || [];
    if (!Array.isArray(data.tests)) data.tests = [];
    demoTests.forEach(demoTest => {
      const savedTest = data.tests.find(test => test.id === demoTest.id);
      if (!savedTest) {
        data.tests.push(clone(demoTest));
        demoDataChanged = true;
        return;
      }

      const questions = Array.isArray(savedTest.questions) ? savedTest.questions : [];
      const seededQuestions = Array.isArray(demoTest.questions) ? demoTest.questions : [];
      questions.forEach((question, index) => {
        if (typeof question?.q === "string" && question.q.startsWith("[undefined]") && seededQuestions[index]) {
          question.q = seededQuestions[index].q;
          demoDataChanged = true;
        }
      });
      if (questions.length !== 20 && seededQuestions.length === 20) {
        const merged = questions.slice(0, 20);
        const knownQuestions = new Set(merged.map(question => question.q));
        for (const question of seededQuestions) {
          if (merged.length >= 20) break;
          if (knownQuestions.has(question.q)) continue;
          merged.push(clone(question));
          knownQuestions.add(question.q);
        }
        savedTest.questions = merged;
        demoDataChanged = true;
      }
    });
    if (demoDataChanged) saveData(data);

    // Migration: chỉ chạy và ghi lại khi dữ liệu cũ còn thiếu trường,
    // tránh ghi localStorage ở mỗi lần đọc dữ liệu.
    const staffList = Array.isArray(data.staff) ? data.staff : [];
    const needsMigration =
      !Array.isArray(data.staff) ||
      !Array.isArray(data.payroll) ||
      !Array.isArray(data.loginHistory) ||
      staffList.some(staff =>
        staff.baseSalary === undefined ||
        staff.allowance === undefined ||
        staff.deduction === undefined ||
        !staff.status ||
        !Array.isArray(staff.permissions)
      );

    if (needsMigration) {
      data.staff = staffList.map(staff => ({
        baseSalary: 8000000,
        allowance: 0,
        deduction: 0,
        ...staff,
        status: staff.status || "Đang làm",
        permissions: Array.isArray(staff.permissions) ? staff.permissions : ["dashboard"]
      }));
      data.payroll = Array.isArray(data.payroll) ? data.payroll : [];
      data.loginHistory = Array.isArray(data.loginHistory) ? data.loginHistory : [];
      saveData(data);
    }

    return data;
  } catch (error) {
    const data = seedData();
    saveData(data);
    return data;
  }
}

// Lưu dữ liệu hệ thống vào localStorage.
function saveData(data) {
  localStorage.setItem(MK.data, JSON.stringify(data));
}

// Ghi nhật ký hoạt động.
function addActivity(text) {
  const data = getData();
  data.activity.unshift(text);
  data.activity = data.activity.slice(0, 60);
  saveData(data);
}

// Thêm thông báo mới.
function addNotice(title, content, audience = "all", targetId = "") {
  const data = getData();
  data.notifications.unshift({
    id: uid("n-"),
    title,
    content,
    audience,
    targetId,
    createdAt: today()
  });
  saveData(data);
}

// Tạo dữ liệu hệ thống ngay khi tải trang.
document.addEventListener("DOMContentLoaded", () => {
  getData();
});
