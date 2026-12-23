/* =====================================================================
   DATADEMO.JS — TOÀN BỘ DỮ LIỆU DEMO CỦA HỆ THỐNG YUNA
   =====================================================================
   File này là nơi DUY NHẤT chứa dữ liệu mẫu. kho-du-lieu.js / tai-khoan.js chỉ đọc từ đây
   (qua window.YUNA_DEMO) để tạo dữ liệu lần đầu vào localStorage.
   Phải nạp TRƯỚC kho-du-lieu.js trong mọi trang (người dùng + quản trị).

   Các bảng dữ liệu khớp khóa ngoại với nhau:
     courses ─┬─ classes ─┬─ enrollments ─── students ─── accounts
              │           ├─ attendance (theo lớp + học viên)
              │           └─ leaveRequests (đơn nghỉ của học viên / giáo viên)
     teachers ─┴─ classes     rooms ─ classes (theo tên phòng)
     tests ─── testResults ─── students
     staff ─── payroll        staff/teachers/students ─── accounts
     tickets, notifications, activity, loginHistory

   Ngày tháng tính TƯƠNG ĐỐI theo ngày hôm nay lúc khởi tạo, nên buổi học,
   điểm danh, lịch sử đăng nhập... luôn trông "mới".

   ---------------------------------------------------------------------
   TÀI KHOẢN ĐĂNG NHẬP DEMO
   ---------------------------------------------------------------------
   Vai trò        Email                       Mật khẩu
   Quản trị viên  admin@gmail.com             Mduyen952004
   Giáo viên      thu.ha@yuna.vn              teacher123   (Tiếng Anh, lớp ENG-GT01)
                  hai.yen@yuna.vn             teacher123   (Tiếng Hàn, KOR-SC01 + TOPIK-01)
                  quoc.bao@yuna.vn            teacher123   (Tiếng Trung, CHN-CS01)
                  khanh.linh@yuna.vn          teacher123   (Tiếng Nhật, JPN-N5-01)
                  hoang.nam@yuna.vn           teacher123   (Tiếng Anh công sở, ENG-CS01 + ENG-GT02)
   Nhân viên      hong.nhung@yuna.vn          staff123     (CSKH / học vụ)
                  duc.huy@yuna.vn             staff123     (học vụ, có quyền Tạo test)
   Kế toán        ngoc.tram@yuna.vn           staff123     (lương, báo cáo)
   NV tạm nghỉ    gia.bao@yuna.vn             staff123     (tài khoản đang bị tạm dừng)
   Học viên       an.nguyen@gmail.com         123456       (ENG-GT01) — mọi học viên khác cũng dùng 123456
                  ngoc.tran@gmail.com         123456       (2 khóa: Anh + Hàn)
   Khách          nhi.lam@gmail.com           123456       (đã xác thực, chưa chọn khóa, đã làm test)
                  vinh.ta@gmail.com           123456       (chưa xác thực hồ sơ)

   Nhân viên/KT thêm: kim.ngan@yuna.vn, cong.danh@yuna.vn (KT), my.linh@yuna.vn, minh.quan@yuna.vn (tạm dừng)
   Giáo viên thêm: thanh.hang@yuna.vn, minh.tam@yuna.vn, dieu.linh@yuna.vn  (mật khẩu teacher123)
   Học viên/Khách sinh thêm (~100 người): email dạng ten.ho@gmail.com, mật khẩu 123456 — xem ở mục Tài khoản của admin.

   Quy mô: 12 khóa, 17 lớp, 12 phòng, 8 GV, 8 NV, 118 học viên, ~150 đăng ký, ~1100 điểm danh,
           9 bài test, ~80 kết quả test, ~50 đơn nghỉ, ~40 phiếu CSKH/khiếu nại, 200 lượt đăng nhập, lương 6 tháng.

   Muốn nạp lại dữ liệu demo từ đầu: mở Console và gọi  resetDemoData()
   ===================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
     TIỆN ÍCH NỘI BỘ (chỉ dùng để dựng dữ liệu, không lộ ra ngoài)
     ------------------------------------------------------------------ */
  const DAY_MS = 86400000;

  // Ngày YYYY-MM-DD lệch n ngày so với hôm nay (giống today() của tien-ich.js, theo UTC).
  const isoDate = (offset = 0) => new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);

  // Cộng n ngày vào một chuỗi YYYY-MM-DD.
  const addDays = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * DAY_MS).toISOString().slice(0, 10);

  // Tháng YYYY-MM lệch k tháng so với tháng hiện tại.
  const monthKey = k => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
  };

  // Thứ trong tuần (0 = CN … 6 = T7) của một chuỗi ngày.
  const weekdayOf = date => new Date(date + "T00:00:00Z").getUTCDay();

  // Bộ sinh số ngẫu nhiên cố định theo "hạt giống" -> dữ liệu demo luôn giống nhau mỗi lần nạp.
  function makeRng(seedText) {
    let h = 1779033703 ^ seedText.length;
    for (let i = 0; i < seedText.length; i++) {
      h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    let a = (h ^ (h >>> 16)) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // "T2 · T4 · T6 | 18:30 - 20:00" -> [1, 3, 5]
  function scheduleWeekdays(schedule) {
    const map = { T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, CN: 0 };
    return (String(schedule).split("|")[0].match(/T[2-7]|CN/g) || []).map(key => map[key]);
  }

  //data:khóa học
  const courses = [
    {
      id: "c-eng", name: "Tiếng Anh Giao Tiếp", language: "Tiếng Anh", level: "Cơ bản",
      duration: "3 tháng", durationGroup: "1-3", format: "Offline",
      certificate: true, certificateName: "Chứng nhận Yuna", price: 3200000,
      TrinhDoDauVao: "Cơ bản", TrinhDoDauRa: "Sơ cấp (A2)", KyNangTapTrung: ["Nghe", "Nói"],
      MucTieuDaoTao: ["Giao tiếp", "Du lịch"], ChungChiMucTieu: [], DiemDauVaoToiThieu: null,
      schedule: "T2 · T4 · T6 | 18:30 - 20:00", image: "../../IMG/course-english.png",
      desc: "Phát âm, phản xạ và giao tiếp thực tế.", active: true
    },
    {
      id: "c-kor", name: "Tiếng Hàn Sơ cấp", language: "Tiếng Hàn", level: "Cơ bản",
      duration: "4 tháng", durationGroup: "3-6", format: "Online",
      certificate: true, certificateName: "Chứng nhận hoàn thành", price: 4200000,
      TrinhDoDauVao: "Cơ bản", TrinhDoDauRa: "TOPIK I cấp 2", KyNangTapTrung: ["Nghe", "Nói", "Đọc"],
      MucTieuDaoTao: ["Giao tiếp", "Du học"], ChungChiMucTieu: ["TOPIK"], DiemDauVaoToiThieu: null,
      schedule: "T3 · T5 | 19:00 - 20:30", image: "../../IMG/course-korean.png",
      desc: "Học bảng chữ cái, phát âm và hội thoại.", active: true
    },
    {
      id: "c-chn", name: "Tiếng Trung Chuyên sâu", language: "Tiếng Trung", level: "Trung cấp",
      duration: "5 tháng", durationGroup: "3-6", format: "Offline",
      certificate: true, certificateName: "Lộ trình HSK", price: 4800000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "HSK 4", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Công việc", "Du học", "Luyện thi"], ChungChiMucTieu: ["HSK"], DiemDauVaoToiThieu: null,
      schedule: "T2 · T4 · T6 | 19:00 - 20:30", image: "../../IMG/course-chinese.png",
      desc: "Nghe, nói, đọc, viết và luyện HSK.", active: true
    },
    {
      id: "c-jpn", name: "Tiếng Nhật N5–N4", language: "Tiếng Nhật", level: "Cơ bản",
      duration: "5 tháng", durationGroup: "3-6", format: "Offline",
      certificate: true, certificateName: "Luyện thi JLPT", price: 3500000,
      TrinhDoDauVao: "Cơ bản", TrinhDoDauRa: "JLPT N4", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Giao tiếp", "Du học", "Luyện thi"], ChungChiMucTieu: ["JLPT"], DiemDauVaoToiThieu: null,
      schedule: "T3 · T5 · T7 | 18:30 - 20:00", image: "../../IMG/course-japanese.png",
      desc: "Kana, ngữ pháp, hội thoại và JLPT.", active: true
    },
    {
      id: "c-eng2", name: "Tiếng Anh Công Sở", language: "Tiếng Anh", level: "Trung cấp",
      duration: "6 tháng", durationGroup: "3-6", format: "Online",
      certificate: true, certificateName: "Chứng nhận Yuna", price: 5600000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "Trung cao cấp (B2)", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Công việc"], ChungChiMucTieu: ["TOEIC"], DiemDauVaoToiThieu: null,
      schedule: "T2 · T4 | 20:00 - 21:30", image: "../../IMG/course-english.png",
      desc: "Email, họp, thuyết trình và giao tiếp công sở.", active: true
    },
    {
      id: "c-topik", name: "Luyện TOPIK II", language: "Tiếng Hàn", level: "Nâng cao",
      duration: "8 tháng", durationGroup: "6-9", format: "Hybrid",
      certificate: false, certificateName: "", price: 6500000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "TOPIK II cấp 4", KyNangTapTrung: ["Đọc", "Viết"],
      MucTieuDaoTao: ["Du học", "Luyện thi"], ChungChiMucTieu: ["TOPIK"], DiemDauVaoToiThieu: 50,
      schedule: "T7 · CN | 08:30 - 10:00", image: "../../IMG/course-korean.png",
      desc: "Luyện đọc, viết, từ vựng và chiến lược TOPIK.", active: true
    },
    {
      id: "c-ielts", name: "IELTS Cam kết 6.5+", language: "Tiếng Anh", level: "Nâng cao",
      duration: "6 tháng", durationGroup: "3-6", format: "Offline",
      certificate: true, certificateName: "Chứng nhận IELTS Preparation", price: 9800000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "IELTS 6.5+", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Du học", "Luyện thi"], ChungChiMucTieu: ["IELTS"], DiemDauVaoToiThieu: 55,
      schedule: "T3 · T5 · T7 | 19:00 - 21:00", image: "../../IMG/course-english.png",
      desc: "Luyện thi IELTS 4 kỹ năng, chữa đề và thi thử định kỳ.", active: true
    },
    {
      id: "c-chn2", name: "Tiếng Trung Sơ cấp HSK 1–2", language: "Tiếng Trung", level: "Cơ bản",
      duration: "3 tháng", durationGroup: "1-3", format: "Online",
      certificate: true, certificateName: "Chứng nhận hoàn thành", price: 3600000,
      TrinhDoDauVao: "Cơ bản", TrinhDoDauRa: "HSK 2", KyNangTapTrung: ["Nghe", "Nói", "Đọc"],
      MucTieuDaoTao: ["Giao tiếp", "Du học"], ChungChiMucTieu: ["HSK"], DiemDauVaoToiThieu: null,
      schedule: "T3 · T5 | 20:00 - 21:30", image: "../../IMG/course-chinese.png",
      desc: "Pinyin, thanh điệu, từ vựng và hội thoại cơ bản.", active: true
    },
    {
      id: "c-jpn2", name: "Tiếng Nhật N3", language: "Tiếng Nhật", level: "Trung cấp",
      duration: "6 tháng", durationGroup: "3-6", format: "Offline",
      certificate: true, certificateName: "Luyện thi JLPT", price: 5900000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "JLPT N3", KyNangTapTrung: ["Nghe", "Đọc", "Viết"],
      MucTieuDaoTao: ["Du học", "Luyện thi"], ChungChiMucTieu: ["JLPT"], DiemDauVaoToiThieu: null,
      schedule: "T2 · T4 | 19:00 - 20:30", image: "../../IMG/course-japanese.png",
      desc: "Ngữ pháp N3, Kanji, đọc hiểu và luyện đề JLPT.", active: true
    },
    {
      id: "c-kor2", name: "Tiếng Hàn Trung cấp", language: "Tiếng Hàn", level: "Trung cấp",
      duration: "5 tháng", durationGroup: "3-6", format: "Hybrid",
      certificate: true, certificateName: "Chứng nhận Yuna", price: 5200000,
      TrinhDoDauVao: "Trung cấp", TrinhDoDauRa: "TOPIK II cấp 3", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Công việc", "Giao tiếp", "Luyện thi"], ChungChiMucTieu: ["TOPIK"], DiemDauVaoToiThieu: null,
      schedule: "T2 · T4 | 19:00 - 20:30", image: "../../IMG/course-korean.png",
      desc: "Ngữ pháp trung cấp, giao tiếp công việc và luyện TOPIK I.", active: true
    },
    {
      id: "c-kids", name: "Tiếng Anh Thiếu nhi", language: "Tiếng Anh", level: "Cơ bản",
      duration: "4 tháng", durationGroup: "3-6", format: "Offline",
      certificate: true, certificateName: "Chứng nhận Yuna Kids", price: 2900000,
      TrinhDoDauVao: "Người mới bắt đầu", TrinhDoDauRa: "Sơ cấp thiếu nhi", KyNangTapTrung: ["Nghe", "Nói"],
      MucTieuDaoTao: ["Giao tiếp"], ChungChiMucTieu: [], DiemDauVaoToiThieu: null,
      schedule: "T7 · CN | 14:00 - 15:30", image: "../../IMG/course-english.png",
      desc: "Học qua trò chơi, bài hát và hoạt động nhóm cho bé 6–12 tuổi.", active: true
    },
    // Khóa đang tạm dừng (để thử trạng thái "Tạm dừng" ở trang quản trị; không hiện ở website).
    {
      id: "c-fr", name: "Tiếng Pháp Cơ bản", language: "Tiếng Pháp", level: "Cơ bản",
      duration: "4 tháng", durationGroup: "3-6", format: "Offline",
      certificate: false, certificateName: "", price: 4500000,
      TrinhDoDauVao: "Người mới bắt đầu", TrinhDoDauRa: "DELF A2", KyNangTapTrung: ["Nghe", "Nói", "Đọc", "Viết"],
      MucTieuDaoTao: ["Giao tiếp", "Du học"], ChungChiMucTieu: ["DELF"], DiemDauVaoToiThieu: null,
      schedule: "T3 · T5 | 18:30 - 20:00", image: "../../IMG/course-english.png",
      desc: "Phát âm, từ vựng và hội thoại tiếng Pháp cho người mới bắt đầu.", active: false
    }
  ];
  const courseOf = id => courses.find(item => item.id === id);

  //data:giáo viên
  const teachers = [
    { id: "teacher-01", name: "Nguyễn Thu Hà", email: "thu.ha@yuna.vn", phone: "0938100201", specialty: "Tiếng Anh giao tiếp · Phát âm", status: "Đang dạy" },
    { id: "teacher-02", name: "Lê Hải Yến", email: "hai.yen@yuna.vn", phone: "0938100202", specialty: "Tiếng Hàn sơ cấp · TOPIK", status: "Đang dạy" },
    { id: "teacher-03", name: "Trần Quốc Bảo", email: "quoc.bao@yuna.vn", phone: "0938100203", specialty: "Tiếng Trung · HSK", status: "Đang dạy" },
    { id: "teacher-04", name: "Phạm Khánh Linh", email: "khanh.linh@yuna.vn", phone: "0938100204", specialty: "Tiếng Nhật · JLPT N5–N4", status: "Đang dạy" },
    { id: "teacher-05", name: "Đỗ Hoàng Nam", email: "hoang.nam@yuna.vn", phone: "0938100205", specialty: "Tiếng Anh công sở · IELTS", status: "Đang dạy" },
    { id: "teacher-06", name: "Vương Thanh Hằng", email: "thanh.hang@yuna.vn", phone: "0938100206", specialty: "IELTS · Writing & Speaking", status: "Đang dạy" },
    { id: "teacher-07", name: "Châu Minh Tâm", email: "minh.tam@yuna.vn", phone: "0938100207", specialty: "Tiếng Trung sơ cấp · HSK 1–3", status: "Đang dạy" },
    { id: "teacher-08", name: "Hồ Diệu Linh", email: "dieu.linh@yuna.vn", phone: "0938100208", specialty: "Tiếng Nhật N3 · Kanji", status: "Đang dạy" }
  ];

  //data:phòng học
  const rooms = [
    { id: "room-101", name: "P101", capacity: 20, location: "Tầng 1", equipment: "Máy chiếu, bảng trắng, điều hòa, loa", status: "Đang sử dụng" },
    { id: "room-102", name: "P102", capacity: 18, location: "Tầng 1", equipment: "Màn hình LED 55 inch, bảng trắng, điều hòa", status: "Đang sử dụng" },
    { id: "room-201", name: "P201", capacity: 15, location: "Tầng 2", equipment: "Máy chiếu, bảng trắng, bộ loa nghe HSK", status: "Đang sử dụng" },
    { id: "room-202", name: "P202", capacity: 15, location: "Tầng 2", equipment: "Máy chiếu, camera, micro (dạy Hybrid)", status: "Sẵn sàng" },
    { id: "room-203", name: "P203", capacity: 25, location: "Tầng 2", equipment: "Máy chiếu, 25 bàn ghế, điều hòa", status: "Trống" },
    { id: "room-z1", name: "Phòng Zoom 1", capacity: 25, location: "Trực tuyến", equipment: "Tài khoản Zoom Pro, ghi hình buổi học", status: "Đang sử dụng" },
    { id: "room-z2", name: "Phòng Zoom 2", capacity: 25, location: "Trực tuyến", equipment: "Tài khoản Zoom Pro, ghi hình buổi học", status: "Đang sử dụng" },
    { id: "room-z3", name: "Phòng Zoom 3", capacity: 25, location: "Trực tuyến", equipment: "Tài khoản Zoom Pro, ghi hình buổi học", status: "Đang sử dụng" },
    { id: "room-204", name: "P204", capacity: 20, location: "Tầng 2", equipment: "Máy chiếu, bảng trắng, điều hòa", status: "Đang sử dụng" },
    { id: "room-301", name: "P301", capacity: 16, location: "Tầng 3", equipment: "Màn hình LED 55 inch, bảng trắng", status: "Đang sử dụng" },
    { id: "room-302", name: "P302", capacity: 18, location: "Tầng 3", equipment: "Máy chiếu, bảng trắng, điều hòa", status: "Đang sử dụng" },
    { id: "room-303", name: "P303 (Thư viện)", capacity: 12, location: "Tầng 3", equipment: "Sách tham khảo, 12 chỗ tự học, wifi", status: "Sẵn sàng" }
  ];

  //data:lớp học
  const classes = [
    { id: "cl-eng-a", name: "ENG-GT01", courseId: "c-eng", teacherId: "teacher-01", room: "P101", format: "Offline", schedule: "T2 · T4 · T6 | 18:30 - 20:00", startDate: isoDate(-70), capacity: 20, status: "Đang mở" },
    { id: "cl-kor-a", name: "KOR-SC01", courseId: "c-kor", teacherId: "teacher-02", room: "Phòng Zoom 1", format: "Online", schedule: "T3 · T5 | 19:00 - 20:30", startDate: isoDate(-63), capacity: 25, status: "Đang mở" },
    { id: "cl-chn-a", name: "CHN-CS01", courseId: "c-chn", teacherId: "teacher-03", room: "P201", format: "Offline", schedule: "T2 · T4 · T6 | 19:00 - 20:30", startDate: isoDate(-56), capacity: 15, status: "Đang mở" },
    { id: "cl-jpn-a", name: "JPN-N5-01", courseId: "c-jpn", teacherId: "teacher-04", room: "P102", format: "Offline", schedule: "T3 · T5 · T7 | 18:30 - 20:00", startDate: isoDate(-60), capacity: 18, status: "Đang mở" },
    { id: "cl-eng2-a", name: "ENG-CS01", courseId: "c-eng2", teacherId: "teacher-05", room: "Phòng Zoom 2", format: "Online", schedule: "T2 · T4 | 20:00 - 21:30", startDate: isoDate(-45), capacity: 25, status: "Đang mở" },
    { id: "cl-topik-a", name: "TOPIK-01", courseId: "c-topik", teacherId: "teacher-02", room: "P202", format: "Hybrid", schedule: "T7 · CN | 08:30 - 10:00", startDate: isoDate(-35), capacity: 15, status: "Đang mở" },
    // Lớp sắp khai giảng: chưa có học viên, chưa có điểm danh.
    { id: "cl-eng-b", name: "ENG-GT02", courseId: "c-eng", teacherId: "teacher-05", room: "P101", format: "Offline", schedule: "T3 · T5 · T7 | 18:30 - 20:00", startDate: isoDate(10), capacity: 20, status: "Đang mở" },
    { id: "cl-eng-c", name: "ENG-GT03", courseId: "c-eng", teacherId: "teacher-01", room: "P102", format: "Offline", schedule: "T2 · T4 · T6 | 09:00 - 10:30", startDate: isoDate(-42), capacity: 18, status: "Đang mở" },
    { id: "cl-ielts-a", name: "IELTS-01", courseId: "c-ielts", teacherId: "teacher-06", room: "P203", format: "Offline", schedule: "T3 · T5 · T7 | 19:00 - 21:00", startDate: isoDate(-50), capacity: 20, status: "Đang mở" },
    { id: "cl-ielts-b", name: "IELTS-02", courseId: "c-ielts", teacherId: "teacher-06", room: "P204", format: "Offline", schedule: "T2 · T4 · T6 | 18:30 - 20:30", startDate: isoDate(-28), capacity: 15, status: "Đang mở" },
    { id: "cl-chn-b", name: "CHN-HSK1-01", courseId: "c-chn2", teacherId: "teacher-07", room: "Phòng Zoom 3", format: "Online", schedule: "T3 · T5 | 20:00 - 21:30", startDate: isoDate(-33), capacity: 25, status: "Đang mở" },
    { id: "cl-chn-c", name: "CHN-CS02", courseId: "c-chn", teacherId: "teacher-03", room: "P201", format: "Offline", schedule: "T3 · T5 · T7 | 19:00 - 20:30", startDate: isoDate(-21), capacity: 15, status: "Đang mở" },
    { id: "cl-jpn-b", name: "JPN-N3-01", courseId: "c-jpn2", teacherId: "teacher-08", room: "P301", format: "Offline", schedule: "T2 · T4 | 19:00 - 20:30", startDate: isoDate(-38), capacity: 16, status: "Đang mở" },
    { id: "cl-jpn-c", name: "JPN-N5-02", courseId: "c-jpn", teacherId: "teacher-04", room: "P302", format: "Offline", schedule: "T2 · T4 · T6 | 18:30 - 20:00", startDate: isoDate(-25), capacity: 16, status: "Đang mở" },
    { id: "cl-kor-b", name: "KOR-TC01", courseId: "c-kor2", teacherId: "teacher-02", room: "P202", format: "Hybrid", schedule: "T2 · T4 | 19:00 - 20:30", startDate: isoDate(-30), capacity: 15, status: "Đang mở" },
    { id: "cl-kids", name: "KIDS-01", courseId: "c-kids", teacherId: "teacher-05", room: "P203", format: "Offline", schedule: "T7 · CN | 14:00 - 15:30", startDate: isoDate(-26), capacity: 15, status: "Đang mở" },
    // Lớp đã kết thúc (trạng thái "Đã đóng"): không nhận đăng ký mới, không có học viên.
    { id: "cl-eng-old", name: "ENG-GT00", courseId: "c-eng", teacherId: "teacher-01", room: "P101", format: "Offline", schedule: "T2 · T4 · T6 | 18:30 - 20:00", startDate: isoDate(-200), capacity: 20, status: "Đã đóng" }
  ];
  const classOf = id => classes.find(item => item.id === id);

  //data:bài test + câu hỏi
  const tests = [
    {
      id: "test-eng-basic", title: "Kiểm tra trình độ Tiếng Anh · Cơ bản", language: "Tiếng Anh", level: "Cơ bản", durationMinutes: 15,
      questions: [
        { q: "She ___ to school every day.", answers: ["go", "goes", "going", "gone"], correct: 1 },
        { q: "I ___ a student.", answers: ["am", "is", "are", "be"], correct: 0 },
        { q: "What is the opposite of \"hot\"?", answers: ["warm", "cold", "cool", "sunny"], correct: 1 },
        { q: "How ___ apples do you have?", answers: ["much", "many", "long", "old"], correct: 1 },
        { q: "We ___ dinner at 7 p.m. yesterday.", answers: ["have", "has", "had", "having"], correct: 2 },
        { q: "Choose the correct sentence.", answers: ["He don't like coffee.", "He doesn't like coffee.", "He not like coffee.", "He doesn't likes coffee."], correct: 1 }
      ]
    },
    {
      id: "test-eng-mid", title: "Kiểm tra trình độ Tiếng Anh · Trung cấp", language: "Tiếng Anh", level: "Trung cấp", durationMinutes: 20,
      questions: [
        { q: "If I ___ more time, I would learn another language.", answers: ["have", "had", "will have", "having"], correct: 1 },
        { q: "The report ___ by the manager before Friday.", answers: ["must finish", "must be finished", "must finishing", "must to finish"], correct: 1 },
        { q: "She has worked here ___ 2019.", answers: ["for", "since", "during", "from"], correct: 1 },
        { q: "I look forward to ___ from you.", answers: ["hear", "hearing", "heard", "be hearing"], correct: 1 },
        { q: "He suggested ___ the meeting to Monday.", answers: ["move", "to move", "moving", "moved"], correct: 2 }
      ]
    },
    {
      id: "test-kor-basic", title: "Kiểm tra trình độ Tiếng Hàn · Cơ bản", language: "Tiếng Hàn", level: "Cơ bản", durationMinutes: 15,
      questions: [
        { q: "\"Xin chào\" trong tiếng Hàn là gì?", answers: ["안녕하세요", "감사합니다", "미안합니다", "잘 가요"], correct: 0 },
        { q: "\"감사합니다\" nghĩa là gì?", answers: ["Xin lỗi", "Cảm ơn", "Tạm biệt", "Xin chào"], correct: 1 },
        { q: "Chọn câu đúng nghĩa \"Tôi là học sinh\".", answers: ["저는 학생이에요", "저는 학교예요", "저는 선생님이에요", "저는 회사원이에요"], correct: 0 },
        { q: "Số 3 (số Hán Hàn) đọc là gì?", answers: ["이", "삼", "사", "오"], correct: 1 },
        { q: "\"물\" nghĩa là gì?", answers: ["Lửa", "Nước", "Gió", "Đất"], correct: 1 }
      ]
    },
    {
      id: "test-chn-basic", title: "Kiểm tra trình độ Tiếng Trung · Cơ bản", language: "Tiếng Trung", level: "Cơ bản", durationMinutes: 15,
      questions: [
        { q: "\"你好\" nghĩa là gì?", answers: ["Tạm biệt", "Xin chào", "Cảm ơn", "Xin lỗi"], correct: 1 },
        { q: "\"谢谢\" phiên âm là gì?", answers: ["xièxie", "zàijiàn", "duìbuqǐ", "nǐ hǎo"], correct: 0 },
        { q: "Số 8 trong tiếng Trung là chữ nào?", answers: ["六", "七", "八", "九"], correct: 2 },
        { q: "\"我是学生\" nghĩa là gì?", answers: ["Tôi là giáo viên", "Tôi là học sinh", "Tôi là bác sĩ", "Tôi là người Việt"], correct: 1 },
        { q: "\"水\" nghĩa là gì?", answers: ["Lửa", "Nước", "Cây", "Núi"], correct: 1 }
      ]
    },
    {
      id: "test-jpn-basic", title: "Kiểm tra trình độ Tiếng Nhật · Cơ bản", language: "Tiếng Nhật", level: "Cơ bản", durationMinutes: 15,
      questions: [
        { q: "\"こんにちは\" dùng khi nào?", answers: ["Chào buổi sáng", "Chào ban ngày", "Chúc ngủ ngon", "Tạm biệt"], correct: 1 },
        { q: "Chữ \"あ\" đọc là gì?", answers: ["i", "u", "a", "e"], correct: 2 },
        { q: "\"ありがとう\" nghĩa là gì?", answers: ["Xin lỗi", "Cảm ơn", "Xin chào", "Vâng"], correct: 1 },
        { q: "Điền từ: 私は学生___。", answers: ["です", "ます", "でした", "ください"], correct: 0 },
        { q: "\"みず\" nghĩa là gì?", answers: ["Lửa", "Nước", "Cây", "Núi"], correct: 1 }
      ]
    },
    {
      id: "test-eng-adv", title: "Kiểm tra trình độ Tiếng Anh · Nâng cao", language: "Tiếng Anh", level: "Nâng cao", durationMinutes: 25,
      questions: [
        { q: "Hardly had she arrived ___ the phone rang.", answers: ["when", "than", "then", "as soon"], correct: 0 },
        { q: "The project, ___ was delayed, finally launched.", answers: ["that", "which", "what", "who"], correct: 1 },
        { q: "She insisted that he ___ the contract before signing.", answers: ["reads", "read", "reading", "to read"], correct: 1 },
        { q: "Choose the word closest in meaning to \"meticulous\".", answers: ["careless", "thorough", "quick", "generous"], correct: 1 },
        { q: "Not only ___ the exam, but she also won a scholarship.", answers: ["she passed", "did she pass", "she did pass", "passed she"], correct: 1 }
      ]
    },
    {
      id: "test-kor-mid", title: "Kiểm tra trình độ Tiếng Hàn · Trung cấp", language: "Tiếng Hàn", level: "Trung cấp", durationMinutes: 20,
      questions: [
        { q: "\"-고 싶다\" có nghĩa là gì?", answers: ["Muốn làm gì", "Phải làm gì", "Đã làm gì", "Đừng làm gì"], correct: 0 },
        { q: "Chọn câu đúng nghĩa \"Hôm qua tôi đã gặp bạn\".", answers: ["어제 친구를 만나요", "어제 친구를 만났어요", "어제 친구를 만날 거예요", "어제 친구를 만나고 싶어요"], correct: 1 },
        { q: "\"비싸다\" nghĩa là gì?", answers: ["Rẻ", "Đắt", "Ngon", "Xa"], correct: 1 },
        { q: "Điền trợ từ: 학교___ 공부해요.", answers: ["에서", "을", "가", "도"], correct: 0 },
        { q: "\"-(으)ㄹ 거예요\" diễn tả điều gì?", answers: ["Quá khứ", "Hiện tại", "Dự định tương lai", "Phủ định"], correct: 2 }
      ]
    },
    {
      id: "test-chn-mid", title: "Kiểm tra trình độ Tiếng Trung · Trung cấp", language: "Tiếng Trung", level: "Trung cấp", durationMinutes: 20,
      questions: [
        { q: "\"我昨天去了商店\" nghĩa là gì?", answers: ["Hôm nay tôi đi cửa hàng", "Hôm qua tôi đã đi cửa hàng", "Ngày mai tôi đi cửa hàng", "Tôi không đi cửa hàng"], correct: 1 },
        { q: "Điền từ: 他汉语说___很好。", answers: ["的", "得", "地", "着"], correct: 1 },
        { q: "\"因为…所以…\" biểu thị quan hệ gì?", answers: ["Nhượng bộ", "Nguyên nhân – kết quả", "Điều kiện", "Đối lập"], correct: 1 },
        { q: "\"虽然\" nghĩa là gì?", answers: ["Bởi vì", "Mặc dù", "Nếu như", "Cho nên"], correct: 1 },
        { q: "\"银行\" nghĩa là gì?", answers: ["Bệnh viện", "Ngân hàng", "Trường học", "Siêu thị"], correct: 1 }
      ]
    },
    {
      id: "test-jpn-mid", title: "Kiểm tra trình độ Tiếng Nhật · Trung cấp", language: "Tiếng Nhật", level: "Trung cấp", durationMinutes: 20,
      questions: [
        { q: "\"食べたいです\" nghĩa là gì?", answers: ["Muốn ăn", "Đã ăn", "Không ăn", "Đang ăn"], correct: 0 },
        { q: "Thể て của \"のむ\" là gì?", answers: ["のんで", "のみて", "のむて", "のって"], correct: 0 },
        { q: "\"もし雨が降ったら、行きません\" nghĩa là gì?", answers: ["Nếu mưa thì tôi không đi", "Vì mưa nên tôi đi", "Dù mưa tôi vẫn đi", "Mưa xong tôi đi"], correct: 0 },
        { q: "\"むずかしい\" nghĩa là gì?", answers: ["Dễ", "Khó", "Vui", "Buồn"], correct: 1 },
        { q: "Điền trợ từ: 友だち___映画を見ます。", answers: ["と", "が", "の", "は"], correct: 0 }
      ]
    }
  ];
  const testOf = id => tests.find(item => item.id === id);

  // Chuẩn hóa trình độ theo thang chứng chỉ quen thuộc của từng ngôn ngữ.
  const testLevelNames = {
    "Tiếng Anh": ["A1–A2 (CEFR)", "B1–B2 (CEFR)", "C1–C2 (CEFR)"],
    "Tiếng Hàn": ["TOPIK I · cấp 1–2", "TOPIK II · cấp 3–4", "TOPIK II · cấp 5–6"],
    "Tiếng Trung": ["HSK 1–2", "HSK 3–4", "HSK 5–6"],
    "Tiếng Nhật": ["JLPT N5–N4", "JLPT N3", "JLPT N2–N1"],
    "Tiếng Pháp": ["DELF A1–A2", "DELF B1–B2", "DALF C1–C2"]
  };
  const levelIndexFromOldName = value => /nâng cao/i.test(value) ? 2 : /trung cấp/i.test(value) ? 1 : 0;
  const languagePractice = {
    "Tiếng Anh": [
      ["Choose the correct response: “How are you?”", ["I'm fine, thanks.", "I'm 20 years.", "I have fine.", "I fine."], 0],
      ["Complete: They ___ watching a film now.", ["is", "are", "was", "be"], 1],
      ["Choose the best word: We arrived ___ the station at noon.", ["at", "in", "on", "to"], 0],
      ["Read: “Mina missed the bus, so she took a taxi.” Why did Mina take a taxi?", ["She missed the bus.", "She likes taxis.", "The bus was early.", "She lost her ticket."], 0],
      ["Choose the most natural request.", ["Could you open the window, please?", "You open window.", "Open you the window?", "Could open window you?"], 0],
      ["Complete: I have lived here ___ 2021.", ["since", "for", "during", "by"], 0],
      ["Choose the correct reported speech: He said, “I am tired.”", ["He said he was tired.", "He says I tired.", "He said he is tiring.", "He told tired."], 0],
      ["Read: “The museum is closed on Mondays but open until 8 p.m. on Fridays.” When can you visit after 6 p.m.?", ["Friday", "Monday", "Tuesday", "Never"], 0],
      ["Choose the best connector: ___ it was raining, the match continued.", ["Although", "Because", "So", "Unless"], 0],
      ["Choose the most precise word: The instructions were ___, so nobody made a mistake.", ["clear", "clearly", "clarity", "clearing"], 0]
    ],
    "Tiếng Hàn": [
      ["Chọn cách nói lịch sự phù hợp khi gặp lần đầu.", ["처음 뵙겠습니다.", "잘 자.", "안녕히 가세요.", "잘 먹겠습니다."], 0],
      ["Điền trợ từ: 저는 학교___ 갑니다.", ["에", "을", "가", "도"], 0],
      ["“주말에 친구를 만날 거예요.” diễn tả điều gì?", ["Kế hoạch cuối tuần", "Thói quen quá khứ", "Mệnh lệnh", "Lời xin lỗi"], 0],
      ["Đọc: “비가 와서 집에 있었어요.” Vì sao người nói ở nhà?", ["Trời mưa", "Có khách", "Đang đi học", "Nhà đóng cửa"], 0],
      ["Chọn đuôi câu trang trọng thường dùng trong thông báo.", ["-습니다", "-아", "-자", "-네"], 0],
      ["Điền từ nối chỉ nguyên nhân: 늦잠을 ___ 지각했어요.", ["자서", "자지만", "자거나", "자도록"], 0],
      ["“회의가 끝난 후에 이메일을 보내 주세요.” Khi nào cần gửi email?", ["Sau cuộc họp", "Trước cuộc họp", "Ngày hôm qua", "Trong giờ nghỉ"], 0],
      ["Chọn cách nói gián tiếp phù hợp: 민수 씨가 온다고 했어요.", ["Minsu nói sẽ đến.", "Minsu đã đi rồi.", "Minsu hỏi đường.", "Minsu không biết."], 0],
      ["Chọn từ trái nghĩa với “복잡하다”.", ["간단하다", "비싸다", "조용하다", "따뜻하다"], 0],
      ["Đọc: “약속 시간보다 10분 일찍 도착해 주세요.” Nên đến khi nào?", ["Sớm hơn 10 phút", "Muộn hơn 10 phút", "Đúng ngày mai", "Sau khi cuộc hẹn kết thúc"], 0]
    ],
    "Tiếng Trung": [
      ["Chọn câu chào hỏi phù hợp khi gặp buổi sáng.", ["早上好", "晚安", "再见", "对不起"], 0],
      ["Điền lượng từ: 一___书", ["本", "只", "条", "张"], 0],
      ["“虽然很忙，但是他每天学习。” thể hiện quan hệ nào?", ["Nhượng bộ", "Nguyên nhân", "Điều kiện", "Mục đích"], 0],
      ["Đọc: “小王坐地铁去公司，因为路上很堵。” Vì sao Tiểu Vương đi tàu điện?", ["Đường đông", "Công ty xa", "Trời mưa", "Không có vé"], 0],
      ["Chọn cách nói lịch sự để nhờ người khác giúp.", ["请帮我一下，好吗？", "你帮我！", "我不帮你。", "帮我了昨天。"], 0],
      ["Điền từ chỉ kết quả: 他跑___很快。", ["得", "的", "地", "了"], 0],
      ["“除了星期天以外，我每天都去图书馆。” Người nói không đến thư viện ngày nào?", ["Chủ nhật", "Thứ hai", "Thứ sáu", "Mỗi ngày"], 0],
      ["Chọn từ gần nghĩa nhất với “立刻”.", ["马上", "从来", "已经", "终于"], 0],
      ["Hoàn thành câu điều kiện: 如果明天有空，我___去看你。", ["就", "才", "又", "还"], 0],
      ["Đọc: “这家店的衣服比那家便宜一些。” Nhận xét nào đúng?", ["Cửa hàng này rẻ hơn một chút.", "Cửa hàng kia đóng cửa.", "Hai cửa hàng bằng giá.", "Quần áo ở đây đắt hơn."], 0]
    ],
    "Tiếng Nhật": [
      ["Chọn lời chào phù hợp khi gặp buổi sáng.", ["おはようございます", "こんばんは", "おやすみなさい", "さようなら"], 0],
      ["Điền trợ từ: 図書館___本を読みます。", ["で", "へ", "を", "が"], 0],
      ["“雨が降ったら、出かけません。” nghĩa là gì?", ["Nếu mưa thì không ra ngoài", "Vì mưa nên đã đi", "Dù mưa vẫn đi", "Mưa tạnh rồi đi"], 0],
      ["Đọc: “駅まで歩いて十分です。” Đi bộ đến ga mất bao lâu?", ["Mười phút", "Một giờ", "Hai phút", "Không rõ"], 0],
      ["Chọn cách nhờ vả lịch sự.", ["窓を開けていただけませんか", "窓を開ける", "窓を開けた", "窓を開けよう"], 0],
      ["Chọn dạng bị động của “先生が学生をほめました”。", ["学生は先生にほめられました", "学生が先生をほめました", "先生に学生をほめます", "学生を先生にほめる"], 0],
      ["“電車が遅れたため、会議に間に合いませんでした。” Vì sao người nói lỡ cuộc họp?", ["Tàu bị trễ", "Quên lịch", "Cuộc họp bị hủy", "Đến nhầm phòng"], 0],
      ["Chọn từ trái nghĩa với “増加する”.", ["減少する", "到着する", "説明する", "成功する"], 0],
      ["Hoàn thành câu nhượng bộ: 雨が降っている___、出発します。", ["のに", "ので", "ため", "なら"], 0],
      ["Chọn cách diễn đạt trang trọng tương đương “ちょっと待ってください”.", ["少々お待ちください", "待ってね", "待つよ", "待て"], 0]
    ],
    "Tiếng Pháp": [
      ["Chọn lời chào phù hợp vào buổi sáng.", ["Bonjour", "Bonne nuit", "Au revoir", "Pardon"], 0],
      ["Điền động từ: Nous ___ étudiants.", ["sommes", "êtes", "sont", "suis"], 0],
      ["Chọn mạo từ đúng: ___ école est près d'ici.", ["L’", "Le", "La", "Les"], 0],
      ["Đọc: “Le train est en retard, alors Paul prend le bus.” Vì sao Paul đi xe buýt?", ["Tàu bị trễ", "Trời mưa", "Xe buýt miễn phí", "Paul không có vé"], 0],
      ["Chọn cách đề nghị lịch sự.", ["Pourriez-vous m’aider, s’il vous plaît ?", "Aide moi hier.", "Tu aides moi.", "Je aider vous."], 0],
      ["Chọn từ đồng nghĩa gần nhất với “rapide”.", ["vite", "lent", "calme", "ancien"], 0],
      ["Hoàn thành: Si j’avais le temps, je ___ davantage.", ["voyagerais", "voyage", "voyagerai", "voyagé"], 0],
      ["Đọc: “Camille travaille à Lyon depuis trois ans.” Camille làm việc ở Lyon bao lâu?", ["Ba năm", "Ba tháng", "Một tuần", "Không rõ"], 0],
      ["Chọn đại từ thay cho “Marie et moi”.", ["Nous", "Vous", "Elles", "Ils"], 0],
      ["Chọn câu diễn đạt ý kiến trang trọng.", ["Il me semble que cette solution est efficace.", "Moi solution efficace hier.", "Solution est moi.", "Je semble solution."], 0],
      ["Complétez : Bien qu’il ___ tard, nous continuons.", ["soit", "est", "sera", "était"], 0],
      ["Lisez : “Le magasin ferme à 19 h, sauf le jeudi où il reste ouvert jusqu’à 21 h.” Quel jour peut-on faire des achats après 19 h ?", ["Jeudi", "Lundi", "Mardi", "Dimanche"], 0],
      ["Choisissez le synonyme le plus proche de “cependant”.", ["pourtant", "parce que", "ensuite", "toujours"], 0],
      ["Complétez : Si nous avions réservé, nous ___ une table.", ["aurions eu", "avons", "aurons", "avions"], 0],
      ["Choisissez la formulation la plus professionnelle pour conclure un courriel.", ["Je vous prie d’agréer mes salutations distinguées.", "Salut, à plus demain !", "Moi finir message.", "Tu dois répondre vite."], 0]
    ]
  };
  const sourceQuestionBank = tests.map(test => ({ language: test.language, questions: test.questions.slice() }));
  tests.forEach(test => {
    const index = levelIndexFromOldName(test.level);
    test.level = (testLevelNames[test.language] || ["A1", "A2–B1", "B2–C1"])[index];
    test.title = `Bài đánh giá ${test.language} · ${test.level}`;
    const supplements = languagePractice[test.language] || languagePractice["Tiếng Anh"];
    supplements.forEach(([q, answers, correct], i) => test.questions.push({
      q: `[${["Giao tiếp", "Ngữ pháp", "Từ vựng", "Đọc hiểu", "Tình huống"][i % 5]}] ${q}`,
      answers, correct
    }));
    test.durationMinutes = Math.max(test.durationMinutes, Math.ceil(test.questions.length * 1.5));
  });
  const englishDemo = tests.find(test => test.id === "test-eng-basic");
  if (englishDemo) {
    [
      ["[Từ vựng] Choose the word closest in meaning to “begin”.", ["start", "finish", "forget", "wait"], 0],
      ["[Ngữ pháp] There ___ two chairs in the room.", ["is", "are", "was", "be"], 1],
      ["[Giao tiếp] Choose the best reply: “Would you like some tea?”", ["Yes, please.", "I like yesterday.", "Tea is at home.", "You would."], 0],
      ["[Đọc hiểu] “Lena works at a bakery. She starts at six in the morning.” Where does Lena work?", ["At a bakery", "At a school", "At a bank", "At a hospital"], 0],
      ["[Ngữ pháp] My brother is ___ than me.", ["tall", "taller", "tallest", "more tall"], 1],
      ["[Tình huống] You did not hear someone. What is a polite response?", ["Could you repeat that, please?", "Speak yesterday.", "I don't hearing.", "What you say me?"], 0],
      ["[Từ vựng] Which word means the opposite of “expensive”?", ["cheap", "large", "busy", "late"], 0],
      ["[Ngữ pháp] We ___ TV when the lights went out.", ["watch", "watched", "were watching", "are watching"], 2],
      ["[Đọc hiểu] “The library is open from 9 a.m. to 5 p.m., Monday to Friday.” When is it open?", ["On Wednesday afternoon", "On Sunday morning", "Every day until 9 p.m.", "Only on Saturday"], 0]
    ].slice(0, 4).forEach(([q, answers, correct]) => englishDemo.questions.push({ q, answers, correct }));
    englishDemo.durationMinutes = 25;
  }
  ["DELF A1–A2", "DELF B1–B2", "DALF C1–C2"].forEach((level, index) => {
    const questions = languagePractice["Tiếng Pháp"].map(([q, answers, correct], i) => ({
      q: `[${["Giao tiếp", "Ngữ pháp", "Từ vựng", "Đọc hiểu", "Tình huống"][i]}] ${q}`,
      answers, correct
    }));
    tests.push({
      id: `test-fr-${index + 1}`, title: `Bài đánh giá Tiếng Pháp · ${level}`,
      language: "Tiếng Pháp", level, durationMinutes: 15 + index * 5,
      questions
    });
  });
  // Mỗi đề demo có đúng 20 câu; bù bằng câu hỏi từ đề cùng ngôn ngữ để đa dạng độ khó.
  tests.forEach(test => {
    const bank = sourceQuestionBank.filter(item => item.language === test.language)
      .flatMap(item => item.questions);
    if (!bank.length) bank.push(...test.questions);
    const existing = new Set(test.questions.map(question => question.q));
    for (const question of bank) {
      if (test.questions.length >= 20) break;
      if (existing.has(question.q)) continue;
      test.questions.push({ ...question, q: `[Luyện tập bổ sung] ${question.q}` });
      existing.add(question.q);
    }
    let extraIndex = 0;
    while (test.questions.length < 20 && bank.length) {
      const question = bank[extraIndex % bank.length];
      test.questions.push({ ...question, q: `[Ôn tập ${extraIndex + 1}] ${question.q}` });
      extraIndex++;
    }
    test.durationMinutes = 25;
  });

  //data:học viên
  const studentRows = [
    ["stu-01", "Nguyễn Văn An", "an.nguyen@gmail.com", "0912345601", "Tiếng Anh", "Giao tiếp", "2001-03-12", "25 Nguyễn Trãi, P. Bến Thành, Quận 1, TP.HCM", "Muốn giao tiếp tự tin với khách nước ngoài."],
    ["stu-02", "Trần Thị Bích Ngọc", "ngoc.tran@gmail.com", "0912345602", "Tiếng Hàn", "Du học", "2003-07-21", "112 Lê Văn Việt, TP. Thủ Đức, TP.HCM", "Dự định du học Hàn Quốc, học thêm tiếng Anh."],
    ["stu-03", "Lê Hoàng Phúc", "phuc.le@gmail.com", "0912345603", "Tiếng Anh", "Công việc", "1998-11-05", "48 Cách Mạng Tháng 8, P. 10, Quận 3, TP.HCM", "Nhân viên kinh doanh, cần viết email và họp bằng tiếng Anh."],
    ["stu-04", "Phạm Minh Châu", "chau.pham@gmail.com", "0912345604", "Tiếng Anh", "Giao tiếp", "2005-01-30", "9 Phan Văn Trị, P. 7, Quận Gò Vấp, TP.HCM", ""],
    ["stu-05", "Võ Thanh Tùng", "tung.vo@gmail.com", "0912345605", "Tiếng Anh", "Giao tiếp", "1995-09-17", "77 Hoàng Văn Thụ, P. 4, Quận Tân Bình, TP.HCM", "Đi làm ca, hay xin nghỉ đột xuất."],
    ["stu-06", "Đặng Khánh Vy", "vy.dang@gmail.com", "0912345606", "Tiếng Hàn", "Luyện thi", "2002-05-09", "36 Nguyễn Văn Linh, P. Tân Phong, Quận 7, TP.HCM", "Mục tiêu TOPIK cấp 5."],
    ["stu-07", "Bùi Quốc Khánh", "khanh.bui@gmail.com", "0912345607", "Tiếng Hàn", "Luyện thi", "2000-12-25", "15 Lý Thường Kiệt, P. 7, Quận 10, TP.HCM", ""],
    ["stu-08", "Hồ Thị Mai Anh", "maianh.ho@gmail.com", "0912345608", "Tiếng Hàn", "Giao tiếp", "2004-04-14", "201 Điện Biên Phủ, P. 15, Quận Bình Thạnh, TP.HCM", "Thích K-pop, học để xem phim không cần phụ đề."],
    ["stu-09", "Ngô Đình Long", "long.ngo@gmail.com", "0912345609", "Tiếng Trung", "Công việc", "1996-08-08", "63 Trường Chinh, P. Tân Hưng Thuận, Quận 12, TP.HCM", "Làm xuất nhập khẩu, làm việc với đối tác Trung Quốc."],
    ["stu-10", "Dương Thùy Linh", "linh.duong@gmail.com", "0912345610", "Tiếng Trung", "Luyện thi", "2001-02-19", "5 Nguyễn Thị Minh Khai, P. Đa Kao, Quận 1, TP.HCM", "Ôn HSK 4."],
    ["stu-11", "Lý Gia Huy", "huy.ly@gmail.com", "0912345611", "Tiếng Trung", "Du học", "2003-10-03", "88 Võ Văn Tần, P. 6, Quận 3, TP.HCM", ""],
    ["stu-12", "Trịnh Bảo Ngọc", "baongoc.trinh@gmail.com", "0912345612", "Tiếng Nhật", "Luyện thi", "2002-06-28", "140 Nguyễn Hữu Cảnh, P. 22, Quận Bình Thạnh, TP.HCM", "Thi JLPT N4 vào tháng 12 năm sau."],
    ["stu-13", "Phan Nhật Minh", "minh.phan@gmail.com", "0912345613", "Tiếng Nhật", "Công việc", "1999-01-11", "29 Quang Trung, P. 10, Quận Gò Vấp, TP.HCM", "Làm IT, muốn sang Nhật làm việc."],
    ["stu-14", "Vũ Thảo Nguyên", "nguyen.vu@gmail.com", "0912345614", "Tiếng Nhật", "Giao tiếp", "2004-09-22", "52 Âu Cơ, P. Phú Trung, Quận Tân Phú, TP.HCM", ""],
    ["stu-15", "Đỗ Thành Đạt", "dat.do@gmail.com", "0912345615", "Tiếng Anh", "Công việc", "1997-03-27", "17 Nguyễn Đình Chiểu, P. Đa Kao, Quận 1, TP.HCM", "Quản lý dự án, cần thuyết trình bằng tiếng Anh."],
    ["stu-16", "Mai Phương Thảo", "thao.mai@gmail.com", "0912345616", "Tiếng Anh", "Công việc", "1994-12-01", "304 Lê Quang Định, P. 11, Quận Bình Thạnh, TP.HCM", ""],
    ["stu-17", "Cao Hữu Nghĩa", "nghia.cao@gmail.com", "0912345617", "Tiếng Nhật", "Giao tiếp", "2000-07-07", "71 Trần Hưng Đạo, P. 2, Quận 5, TP.HCM", "Đã hủy khóa Nhật vì chuyển công tác, tạm nghỉ học."],
    ["stu-18", "Lâm Tuyết Nhi", "nhi.lam@gmail.com", "0912345618", "Tiếng Anh", "Du học", "2004-02-15", "10 Hồ Tùng Mậu, P. Bến Nghé, Quận 1, TP.HCM", "Đã làm bài test, đang cân nhắc khóa Tiếng Anh."],
    ["stu-19", "Tạ Quang Vinh", "vinh.ta@gmail.com", "0912345619", "", "", "", "", ""],
    ["stu-20", "Châu Anh Khoa", "khoa.chau@gmail.com", "0912345620", "Tiếng Hàn", "Luyện thi", "2001-11-18", "86 Cộng Hòa, P. 13, Quận Tân Bình, TP.HCM", ""]
  ];

  // Học viên chưa đăng ký khóa: id -> thông tin riêng (ngày tạo tài khoản, đã xác thực chưa, trạng thái).
  const guestInfo = {
    "stu-17": { joinOffset: -108, verified: true, status: "Tạm nghỉ" },
    "stu-18": { joinOffset: -14, verified: true, status: "Chưa đăng ký khóa học" },
    "stu-19": { joinOffset: -6, verified: false, status: "Chưa đăng ký khóa học" }
  };

  //data:đăng ký khóa học
  const enrollmentRows = [
    ["enr-01", "stu-01", "c-eng", "cl-eng-a", -75, "approved", "Phát âm tốt, cần luyện thêm phản xạ nghe."],
    ["enr-02", "stu-02", "c-eng", "cl-eng-a", -64, "approved", ""],
    ["enr-03", "stu-04", "c-eng", "cl-eng-a", -72, "approved", "Cần đi học đều hơn để theo kịp lộ trình."],
    ["enr-04", "stu-05", "c-eng", "cl-eng-a", -70, "approved", ""],
    ["enr-05", "stu-02", "c-kor", "cl-kor-a", -66, "approved", ""],
    ["enr-06", "stu-07", "c-kor", "cl-kor-a", -63, "approved", "Tiến bộ nhanh, nên luyện thêm bảng chữ cái Hangul."],
    ["enr-07", "stu-08", "c-kor", "cl-kor-a", -30, "approved", ""],
    ["enr-08", "stu-06", "c-topik", "cl-topik-a", -40, "approved", ""],
    ["enr-09", "stu-20", "c-topik", "cl-topik-a", -39, "approved", ""],
    ["enr-10", "stu-09", "c-chn", "cl-chn-a", -58, "approved", ""],
    ["enr-11", "stu-10", "c-chn", "cl-chn-a", -57, "approved", ""],
    ["enr-12", "stu-11", "c-chn", "cl-chn-a", -52, "approved", "Nên ôn lại thanh điệu."],
    ["enr-13", "stu-12", "c-jpn", "cl-jpn-a", -62, "approved", ""],
    ["enr-14", "stu-13", "c-jpn", "cl-jpn-a", -60, "approved", ""],
    ["enr-15", "stu-14", "c-jpn", "cl-jpn-a", -55, "approved", ""],
    ["enr-16", "stu-17", "c-jpn", "cl-jpn-a", -61, "cancelled", ""],
    ["enr-17", "stu-03", "c-eng2", "cl-eng2-a", -44, "approved", ""],
    ["enr-18", "stu-15", "c-eng2", "cl-eng2-a", -46, "approved", "Làm bài tập viết email rất tốt."],
    ["enr-19", "stu-16", "c-eng2", "cl-eng2-a", -42, "approved", ""]
  ];

  //data:kết quả test
  const resultRows = [
    ["stu-01", "test-eng-basic", 5, -95, "Giao tiếp tự tin", ["c-eng", "c-eng2"]],
    ["stu-02", "test-kor-basic", 3, -90, "Du học / định cư", ["c-kor", "c-topik"]],
    ["stu-05", "test-eng-basic", 3, -78, "", []],
    ["stu-12", "test-jpn-basic", 4, -75, "Luyện thi chứng chỉ", ["c-jpn"]],
    ["stu-09", "test-chn-basic", 3, -70, "Phục vụ công việc", ["c-chn"]],
    ["stu-14", "test-jpn-basic", 3, -64, "", []],
    ["stu-10", "test-chn-basic", 4, -62, "Luyện thi chứng chỉ", ["c-chn"]],
    ["stu-03", "test-eng-mid", 4, -60, "Phục vụ công việc", ["c-eng2"]],
    ["stu-06", "test-kor-basic", 5, -50, "Luyện thi chứng chỉ", ["c-topik"]],
    ["stu-16", "test-eng-mid", 3, -50, "Phục vụ công việc", ["c-eng2"]],
    ["stu-20", "test-kor-basic", 4, -45, "Luyện thi chứng chỉ", ["c-topik"]],
    ["stu-17", "test-jpn-basic", 2, -100, "", []],
    ["stu-18", "test-eng-basic", 4, -12, "Du học / định cư", ["c-eng", "c-eng2"]],
    ["stu-19", "test-eng-basic", 2, -5, "Học lại từ đầu", ["c-eng"]]
  ];

  //data:nhân sự + lương
  const staff = [
    {
      id: "staff-01", name: "Lê Thị Hồng Nhung", email: "hong.nhung@yuna.vn", phone: "0903111201", role: "staff", status: "Đang làm",
      baseSalary: 9000000, allowance: 500000, deduction: 0,
      permissions: ["dashboard", "students", "courses", "classes", "rooms", "attendance", "leave", "care", "complaints"]
    },
    {
      id: "staff-02", name: "Trần Đức Huy", email: "duc.huy@yuna.vn", phone: "0903111202", role: "staff", status: "Đang làm",
      baseSalary: 9500000, allowance: 700000, deduction: 100000,
      permissions: ["dashboard", "students", "teachers", "classes", "attendance", "leave", "tests", "results"]
    },
    {
      id: "staff-03", name: "Võ Ngọc Trâm", email: "ngoc.tram@yuna.vn", phone: "0903111203", role: "accountant", status: "Đang làm",
      baseSalary: 12000000, allowance: 1000000, deduction: 200000,
      permissions: ["dashboard", "students", "courses", "payroll", "reports"]
    },
    {
      id: "staff-04", name: "Hoàng Gia Bảo", email: "gia.bao@yuna.vn", phone: "0903111204", role: "staff", status: "Tạm nghỉ",
      baseSalary: 8000000, allowance: 0, deduction: 0,
      permissions: ["dashboard", "care"]
    },
    {
      id: "staff-05", name: "Phan Thị Kim Ngân", email: "kim.ngan@yuna.vn", phone: "0903111205", role: "staff", status: "Đang làm",
      baseSalary: 8500000, allowance: 400000, deduction: 0,
      permissions: ["dashboard", "students", "courses", "care", "complaints", "reports"]
    },
    {
      id: "staff-06", name: "Đinh Công Danh", email: "cong.danh@yuna.vn", phone: "0903111206", role: "accountant", status: "Đang làm",
      baseSalary: 11000000, allowance: 800000, deduction: 150000,
      permissions: ["dashboard", "payroll", "reports", "students"]
    },
    {
      id: "staff-07", name: "Lương Mỹ Linh", email: "my.linh@yuna.vn", phone: "0903111207", role: "staff", status: "Đang làm",
      baseSalary: 9200000, allowance: 600000, deduction: 50000,
      permissions: ["dashboard", "teachers", "classes", "rooms", "attendance", "leave", "tests", "results", "staff"]
    },
    {
      id: "staff-08", name: "Tô Minh Quân", email: "minh.quan@yuna.vn", phone: "0903111208", role: "staff", status: "Tạm nghỉ",
      baseSalary: 8200000, allowance: 0, deduction: 0,
      permissions: ["dashboard", "students"]
    }
  ];

  // Bảng lương 6 tháng gần nhất (tháng hiện tại để trống để thử nút "Tính lương").
  // Công thức giống trang quản trị: lương cơ bản / 26 × ngày công + phụ cấp − khấu trừ.
  const payroll = [];
  [
    [1, 26, 0],
    [2, 25, 300000],
    [3, 24, 0],
    [4, 26, 500000],
    [5, 26, 0],
    [6, 25, 200000]
  ].forEach(([monthsAgo, workDays, bonus]) => {
    staff.forEach((member, memberIndex) => {
      // Nhân viên đang tạm nghỉ chỉ có lương của các tháng cũ.
      if (member.status === "Tạm nghỉ" && monthsAgo <= 2) return;
      const days = Math.max(18, workDays - (memberIndex % 3));
      const allowance = member.allowance + (member.role === "staff" ? bonus : 0);
      payroll.push({
        id: `pay-${member.id}-${monthKey(monthsAgo)}`,
        staffId: member.id,
        month: monthKey(monthsAgo),
        workDays: days,
        allowance,
        deduction: member.deduction,
        netSalary: Math.round((member.baseSalary / 26) * days + allowance - member.deduction)
      });
    });
  });

  //data:sinh thêm học viên + đăng ký + kết quả test (dữ liệu lớn để test mọi chức năng)
  const genAttendRate = {};
  {
    const rnd = makeRng("yuna-bulk-students");
    const pick = list => list[Math.floor(rnd() * list.length)];
    const fold = text => text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z]/g, "");
    const daysFromToday = date => Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(isoDate(0) + "T00:00:00Z")) / DAY_MS);

    const lastNames = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đinh", "Lâm", "Mai", "Tô"];
    const maleMid = ["Văn", "Minh", "Quốc", "Hữu", "Đức", "Gia", "Thành", "Anh"];
    const femaleMid = ["Thị", "Ngọc", "Thu", "Thùy", "Khánh", "Bảo", "Mỹ", "Hồng"];
    const maleGiven = ["Hùng", "Dũng", "Nam", "Phong", "Khôi", "Kiệt", "Sơn", "Tài", "Thịnh", "Đạt", "Trung", "Hiếu", "Lâm", "Quang", "Toàn"];
    const femaleGiven = ["Lan", "Hương", "Trang", "Linh", "Hà", "Yến", "Quỳnh", "Thảo", "Ngân", "Trâm", "Diệp", "Phương", "Châu", "Uyên", "Vân"];
    const streets = ["Nguyễn Huệ", "Lê Lợi", "Hai Bà Trưng", "Pasteur", "Nguyễn Thị Minh Khai", "Lý Tự Trọng", "Cách Mạng Tháng 8", "Nguyễn Văn Cừ", "Phạm Văn Đồng", "Quang Trung", "Lê Văn Sỹ", "Hoàng Diệu"];
    const districts = ["P. Bến Nghé, Quận 1", "P. 6, Quận 3", "P. 9, Quận 5", "P. Tân Phú, Quận 7", "P. 12, Quận Gò Vấp", "P. 2, Quận Tân Bình", "P. 25, Quận Bình Thạnh", "P. Linh Trung, TP. Thủ Đức", "P. Phú Mỹ, Quận Phú Nhuận", "P. Tây Thạnh, Quận Tân Phú"];
    const goals = ["Giao tiếp", "Luyện thi", "Công việc", "Du học"];
    const notes = ["Học buổi tối sau giờ làm.", "Cần lộ trình học nhanh.", "Muốn luyện phát âm nhiều hơn.", "Đã học nền tảng ở nơi khác.", "Ưu tiên nghe – nói.", "Cần học bù khi bận công tác."];
    const teacherNotes = ["Chăm chỉ, làm bài tập đầy đủ.", "Cần luyện thêm kỹ năng nghe.", "Phát âm tiến bộ rõ rệt.", "Nên ôn lại từ vựng tuần trước.", "Tích cực phát biểu trong lớp.", "Cần tập trung hơn khi làm bài kiểm tra."];
    const courseTest = { "c-eng": "test-eng-basic", "c-kids": "test-eng-basic", "c-eng2": "test-eng-mid", "c-ielts": "test-eng-adv", "c-kor": "test-kor-basic", "c-topik": "test-kor-mid", "c-kor2": "test-kor-mid", "c-chn": "test-chn-mid", "c-chn2": "test-chn-basic", "c-jpn": "test-jpn-basic", "c-jpn2": "test-jpn-mid" };
    const advisorGoals = ["Giao tiếp tự tin", "Luyện thi chứng chỉ", "Phục vụ công việc", "Du học / định cư", "Đi du lịch", "Học lại từ đầu"];

    // Chuẩn bị danh sách học viên mới: 76 người lớn, 10 bé học Thiếu nhi, 12 khách chưa đăng ký.
    const ADULTS = 76, KIDS = 10, GUESTS = 12;
    const usedNames = new Set(studentRows.map(row => row[1]));
    const usedEmails = new Set(studentRows.map(row => row[2]));
    const usedPhones = new Set(studentRows.map(row => row[3]));
    const generated = [];
    let seq = studentRows.length;

    while (generated.length < ADULTS + KIDS + GUESTS) {
      const male = rnd() < 0.5;
      const name = `${pick(lastNames)} ${pick(male ? maleMid : femaleMid)} ${pick(male ? maleGiven : femaleGiven)}`;
      if (usedNames.has(name)) continue;
      usedNames.add(name);
      seq++;

      const parts = name.split(" ");
      let email = `${fold(parts[2])}.${fold(parts[0])}@gmail.com`;
      if (usedEmails.has(email)) email = `${fold(parts[2])}.${fold(parts[0])}${seq}@gmail.com`;
      usedEmails.add(email);

      let phone;
      do { phone = "09" + String(10000000 + Math.floor(rnd() * 89999999)); } while (usedPhones.has(phone));
      usedPhones.add(phone);

      const index = generated.length;
      const kind = index < ADULTS ? "learner" : index < ADULTS + KIDS ? "kid" : "guest";
      const year = kind === "kid" ? 2013 + Math.floor(rnd() * 6) : 1984 + Math.floor(rnd() * 24);
      generated.push({
        id: "stu-" + String(seq).padStart(2, "0"), kind, name, email, phone,
        dob: `${year}-${String(1 + Math.floor(rnd() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rnd() * 28)).padStart(2, "0")}`,
        address: `${1 + Math.floor(rnd() * 320)} ${pick(streets)}, ${pick(districts)}, TP.HCM`,
        enrolled: []
      });
    }

    // Hai lớp bị trùng giờ nếu cùng thứ và khung giờ giao nhau (học viên không đăng ký 2 lớp trùng giờ).
    const span = c => {
      const m = c.schedule.match(/(\d+):(\d+)\s*-\s*(\d+):(\d+)/);
      return [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])];
    };
    const clash = (a, b) => {
      const da = scheduleWeekdays(a.schedule), db = scheduleWeekdays(b.schedule);
      if (!da.some(day => db.includes(day))) return false;
      const [s1, e1] = span(a), [s2, e2] = span(b);
      return s1 < e2 && s2 < e1;
    };

    // Đổ học viên vào từng lớp đang mở (đã khai giảng) ở mức 45–70% sức chứa.
    const adults = generated.filter(item => item.kind === "learner");
    const kids = generated.filter(item => item.kind === "kid");
    const cursor = { learner: 0, kid: 0 };
    let enrollSeq = enrollmentRows.length;

    classes
      .filter(item => item.status !== "Đã đóng" && daysFromToday(item.startDate) < -2)
      .forEach(cls => {
        const have = enrollmentRows.filter(row => row[3] === cls.id && row[5] !== "cancelled").length;
        const target = Math.min(cls.capacity, Math.round(cls.capacity * (0.45 + rnd() * 0.25)));
        const kind = cls.courseId === "c-kids" ? "kid" : "learner";
        const pool = kind === "kid" ? kids : adults;
        const startOffset = daysFromToday(cls.startDate);
        let need = target - have;
        let guard = 0;

        while (need > 0 && guard++ < pool.length * 3) {
          const student = pool[cursor[kind]++ % pool.length];
          const mine = student.enrolled;
          if (mine.length >= 2 || mine.some(c => c.courseId === cls.courseId || clash(c, cls))) continue;

          const low = startOffset - 12;
          const regOffset = low + Math.floor(rnd() * (-2 - low + 1));
          enrollSeq++;
          enrollmentRows.push([
            "enr-" + String(enrollSeq).padStart(2, "0"), student.id, cls.courseId, cls.id,
            regOffset, "approved", rnd() < 0.18 ? pick(teacherNotes) : ""
          ]);
          mine.push(cls);
          student.firstReg = student.firstReg === undefined ? regOffset : Math.min(student.firstReg, regOffset);
          if (!student.firstCourse) student.firstCourse = cls.courseId;
          const roll = rnd();
          genAttendRate[student.id] = roll < 0.15 ? 0.55 + rnd() * 0.2 : 0.85 + rnd() * 0.14;
          need--;
        }
      });

    // Một vài lượt đăng ký bị hủy (học viên chỉ có 1 khóa) -> học viên chuyển trạng thái "Tạm nghỉ".
    adults.filter(item => item.enrolled.length === 1).filter((item, i) => i % 11 === 3).forEach(item => {
      const row = enrollmentRows.find(r => r[1] === item.id);
      if (row) row[5] = "cancelled";
    });

    // Tạo hồ sơ + kết quả test cho từng học viên mới.
    generated.forEach(item => {
      const learner = item.kind !== "guest" && item.enrolled.length > 0;

      if (learner) {
        const course = courseOf(item.firstCourse);
        const goal = item.firstCourse === "c-ielts" ? pick(["Du học", "Luyện thi"])
          : item.firstCourse === "c-eng2" ? "Công việc"
          : item.firstCourse === "c-kids" ? "Giao tiếp" : pick(goals);
        const note = item.kind === "kid"
          ? `Phụ huynh liên hệ: ${item.phone}.`
          : (rnd() < 0.25 ? pick(notes) : "");
        studentRows.push([item.id, item.name, item.email, item.phone, course.language, goal, item.dob, item.address, note]);

        // 70% đã làm bài test trình độ trước khi đăng ký (có thể làm lại lần 2 sau khi lên điểm).
        if (item.kind === "learner" && rnd() < 0.7) {
          const testId = courseTest[item.firstCourse];
          const total = testOf(testId).questions.length;
          const first = item.firstReg - (2 + Math.floor(rnd() * 25));
          if (rnd() < 0.15) {
            resultRows.push([item.id, testId, Math.max(1, Math.floor(rnd() * 3)), first - (3 + Math.floor(rnd() * 15)), "", []]);
          }
          resultRows.push([
            item.id, testId, Math.max(1, Math.min(total, 2 + Math.floor(rnd() * total))), first,
            rnd() < 0.6 ? pick(advisorGoals) : "", [item.firstCourse]
          ]);
        }
        return;
      }

      // Khách (hoặc học viên chưa có khóa nào): chưa đăng ký khóa học.
      const verified = rnd() < 0.6;
      const joinOffset = -(1 + Math.floor(rnd() * 60));
      guestInfo[item.id] = { joinOffset, verified, status: "Chưa đăng ký khóa học" };
      studentRows.push([item.id, item.name, item.email, item.phone, "", "", verified ? item.dob : "", verified ? item.address : "", ""]);

      if (rnd() < 0.55) {
        const test = pick(tests);
        const course = courses.filter(c => c.active !== false && c.language === test.language)[0];
        resultRows.push([
          item.id, test.id, Math.max(1, Math.floor(rnd() * test.questions.length)),
          joinOffset + Math.floor(rnd() * -joinOffset), pick(advisorGoals), course ? [course.id] : []
        ]);
      }
    });
  }

  //data:dựng học viên / đăng ký / kết quả test
  const enrollments = enrollmentRows.map(([id, studentId, courseId, classId, offset, status, note]) => {
    const item = { id, studentId, courseId, classId, status, registeredAt: isoDate(offset), progress: 0 };
    if (note) item.teacherNote = note;
    return item;
  });

  const testResults = resultRows.map(([studentId, testId, correct, offset, goal, suggested], index) => {
    const total = testOf(testId).questions.length;
    const item = {
      id: `res-${String(index + 1).padStart(2, "0")}`,
      testId, studentId,
      score: Math.round((correct / total) * 100),
      correct, total,
      createdAt: isoDate(offset)
    };
    if (goal) { item.goal = goal; item.suggestedCourseIds = suggested; }
    return item;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); // mới nhất ở trên, giống lúc lưu thật

  const students = studentRows.map(([id, name, email, phone, language, goal, dob, address, note]) => {
    const own = enrollments.filter(item => item.studentId === id);
    const active = own.some(item => item.status !== "cancelled");
    const guest = guestInfo[id];

    // Ngày tạo tài khoản: trước mọi hoạt động đầu tiên (test / đăng ký) vài ngày.
    const firstDates = [
      ...own.map(item => item.registeredAt),
      ...testResults.filter(item => item.studentId === id).map(item => item.createdAt)
    ].sort();
    const joinedAt = guest ? isoDate(guest.joinOffset) : addDays(firstDates[0], -(4 + (Number(id.slice(-2)) % 5)));
    const verified = guest ? guest.verified : true;

    const student = {
      id, name, email, phone, language, goal,
      status: active ? "Đang học" : (guest?.status || "Tạm nghỉ"),
      verified, joinedAt
    };
    if (dob) student.dob = dob;
    if (address) student.address = address;
    if (note) student.note = note;
    if (verified) student.verifiedAt = addDays(joinedAt, 1);
    return student;
  });

  //data:điểm danh
  // Tỉ lệ đi học của từng học viên (mặc định 0.92).
  const attendRate = { ...genAttendRate, "stu-04": 0.62, "stu-05": 0.74, "stu-10": 0.8, "stu-15": 0.85 };

  // Các buổi học đã diễn ra (đến hôm qua) của một lớp, tối đa `limit` buổi gần nhất.
  function pastSessions(classItem, limit = 10) {
    const days = scheduleWeekdays(classItem.schedule);
    const list = [];
    for (let offset = -1; offset >= -120; offset--) {
      const date = isoDate(offset);
      if (date < classItem.startDate) break;
      if (days.includes(weekdayOf(date))) list.push(date);
    }
    return list.slice(0, limit).reverse(); // cũ -> mới
  }
  // Buổi học gần nhất thứ k của lớp (k = 1: gần nhất).
  const recentSession = (classId, k) => {
    const list = pastSessions(classOf(classId));
    return list[list.length - k];
  };

  const attendance = [];
  classes.forEach(classItem => {
    const sessions = pastSessions(classItem);
    enrollments
      .filter(item => item.classId === classItem.id && item.status !== "cancelled")
      .forEach(enrollment => {
        const random = makeRng(`${classItem.id}|${enrollment.studentId}`);
        const rate = attendRate[enrollment.studentId] ?? 0.92;
        sessions
          .filter(date => date >= enrollment.registeredAt)
          .forEach(date => {
            const roll = random();
            let status = "present";
            if (roll > rate) status = random() < 0.45 ? "excused" : "absent";
            else if (roll > rate * 0.86) status = "late";
            attendance.push({
              id: `att-${classItem.id}-${date.replaceAll("-", "")}-${enrollment.studentId}`,
              classId: classItem.id,
              studentId: enrollment.studentId,
              date,
              status,
              teacherId: classItem.teacherId
            });
          });
      });
  });

  //data:đơn xin nghỉ
  const leaveSeeds = [
    // Quá khứ (khớp điểm danh)
    { who: ["student", "stu-04"], ref: "enr-03", date: recentSession("cl-eng-a", 3), type: "Xin nghỉ", reason: "Em bị sốt, xin phép nghỉ buổi học hôm nay.", status: "Đã duyệt", mark: "excused" },
    { who: ["student", "stu-05"], ref: "enr-04", date: recentSession("cl-eng-a", 6), type: "Xin nghỉ", reason: "Em có việc đột xuất ở công ty, xin phép vắng buổi học.", status: "Đã duyệt", mark: "excused" },
    { who: ["student", "stu-10"], ref: "enr-11", date: recentSession("cl-chn-a", 2), type: "Xin nghỉ", reason: "Em xin nghỉ đi chơi cùng gia đình.", status: "Từ chối", mark: "absent" },
    // Sắp tới
    { who: ["student", "stu-07"], ref: "enr-06", date: isoDate(3), type: "Đổi lịch", reason: "Em có lịch thi ở trường, xin đổi sang buổi học bù.", status: "Chờ duyệt" },
    { who: ["student", "stu-16"], ref: "enr-19", date: isoDate(2), type: "Xin nghỉ", reason: "Em đi công tác, không kịp tham gia lớp online.", status: "Chờ duyệt" },
    { who: ["student", "stu-13"], ref: "enr-14", date: isoDate(5), type: "Xin học bù", reason: "Xin học bù buổi trước do trùng lịch tăng ca.", status: "Đã duyệt" },
    { who: ["teacher", "teacher-02"], ref: "cl-kor-a", date: isoDate(4), type: "Đổi lịch", reason: "Xin đổi buổi dạy sang tối thứ 6 do có lịch hội thảo.", status: "Chờ duyệt" },
    { who: ["teacher", "teacher-03"], ref: "cl-chn-a", date: isoDate(6), type: "Xin nghỉ", reason: "Việc gia đình, xin nghỉ một buổi và dạy bù sau.", status: "Đã duyệt" },
    { who: ["teacher", "teacher-01"], ref: "cl-eng-a", date: isoDate(8), type: "Khác", reason: "Xin dùng phòng P203 cho buổi dạy thêm cuối tuần.", status: "Từ chối" }
  ];

  //data:thêm đơn nghỉ / đổi lịch (học viên + giáo viên, nhiều trạng thái)
  {
    const rnd = makeRng("yuna-bulk-leaves");
    const pick = list => list[Math.floor(rnd() * list.length)];
    const reasons = {
      "Xin nghỉ": ["Em bị ốm, xin phép nghỉ buổi học.", "Gia đình có việc đột xuất, xin nghỉ một buổi.", "Em phải đi công tác, không thể tham gia lớp.", "Em có lịch khám sức khỏe định kỳ.", "Xe hỏng giữa đường nên không kịp đến lớp."],
      "Đổi lịch": ["Em trùng lịch họp ở công ty, xin đổi sang buổi khác.", "Xin đổi giờ học vì phải đưa đón con.", "Em có lịch thi ở trường, mong được sắp xếp lại."],
      "Xin học bù": ["Xin học bù buổi đã nghỉ tuần trước.", "Em muốn học bù phần ngữ pháp đã bỏ lỡ.", "Xin xếp lịch học bù cuối tuần."],
      "Khác": ["Xin cấp lại giáo trình bị thất lạc.", "Xin xác nhận đang theo học để nộp cho công ty.", "Xin tham dự dự thính một buổi lớp khác."]
    };
    const used = new Set(leaveSeeds.map(seed => `${seed.ref}|${seed.date}`));
    const nextSession = cls => {
      const days = scheduleWeekdays(cls.schedule);
      const options = [];
      for (let offset = 1; offset <= 14; offset++) {
        const date = isoDate(offset);
        if (date >= cls.startDate && days.includes(weekdayOf(date))) options.push(date);
      }
      return options.length ? pick(options) : null;
    };

    const active = enrollments.filter(item => item.status !== "cancelled");
    for (let i = 0; i < 160 && leaveSeeds.filter(s => s.who[0] === "student").length < 42; i++) {
      const enrollment = pick(active);
      const cls = classOf(enrollment.classId);
      const past = rnd() < 0.6;
      const roll = rnd();
      let date, type, status, mark;

      if (past) {
        date = recentSession(cls.id, 1 + Math.floor(rnd() * 8));
        if (!date || date < enrollment.registeredAt) continue;
        type = rnd() < 0.8 ? "Xin nghỉ" : "Xin học bù";
        status = roll < 0.55 ? "Đã duyệt" : roll < 0.8 ? "Từ chối" : "Chờ duyệt";
        mark = status === "Đã duyệt" ? "excused" : status === "Từ chối" ? "absent" : undefined;
      } else {
        date = nextSession(cls);
        if (!date) continue;
        type = pick(["Xin nghỉ", "Xin nghỉ", "Đổi lịch", "Xin học bù", "Khác"]);
        status = roll < 0.6 ? "Chờ duyệt" : roll < 0.85 ? "Đã duyệt" : "Từ chối";
      }
      if (used.has(`${enrollment.id}|${date}`)) continue;
      used.add(`${enrollment.id}|${date}`);
      leaveSeeds.push({ who: ["student", enrollment.studentId], ref: enrollment.id, date, type, reason: pick(reasons[type]), status, mark });
    }

    // Đơn của giáo viên (chỉ cho các buổi sắp tới).
    const teacherClasses = classes.filter(item => item.status !== "Đã đóng" && item.startDate < isoDate(0));
    for (let i = 0; i < 60 && leaveSeeds.filter(s => s.who[0] === "teacher").length < 10; i++) {
      const cls = pick(teacherClasses);
      const date = nextSession(cls);
      if (!date || used.has(`${cls.id}|${date}`)) continue;
      used.add(`${cls.id}|${date}`);
      const type = pick(["Xin nghỉ", "Đổi lịch", "Xin học bù", "Khác"]);
      const roll = rnd();
      leaveSeeds.push({
        who: ["teacher", cls.teacherId], ref: cls.id, date, type,
        reason: pick({
          "Xin nghỉ": ["Việc gia đình, xin nghỉ một buổi và dạy bù sau.", "Giáo viên bị ốm, xin nghỉ buổi dạy."],
          "Đổi lịch": ["Xin đổi buổi dạy sang khung giờ khác do trùng lịch hội thảo.", "Xin dời buổi dạy sang cuối tuần."],
          "Xin học bù": ["Xin xếp buổi dạy bù cho lớp sau kỳ nghỉ lễ."],
          "Khác": ["Xin mượn thêm thiết bị cho buổi thi thử.", "Xin bổ sung tài liệu giảng dạy cho lớp."]
        }[type]),
        status: roll < 0.5 ? "Chờ duyệt" : roll < 0.8 ? "Đã duyệt" : "Từ chối"
      });
    }
  }


  const leaveRequests = leaveSeeds.map((seed, index) => {
    const isPast = seed.date < isoDate(0);
    if (seed.mark) {
      const record = attendance.find(item =>
        item.classId === enrollments.find(e => e.id === seed.ref).classId &&
        item.studentId === seed.who[1] &&
        item.date === seed.date
      );
      if (record) record.status = seed.mark;
    }
    return {
      id: `leave-${String(index + 1).padStart(2, "0")}`,
      requesterId: seed.who[1],
      requesterRole: seed.who[0],
      courseOrClassId: seed.ref,
      date: seed.date,
      type: seed.type,
      reason: seed.reason,
      status: seed.status,
      createdAt: isPast ? addDays(seed.date, -2) : isoDate(-1)
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Tiến độ = % buổi có mặt / đi muộn trên tổng số bản ghi (giống updateEnrollmentProgress ở dang-ky-khoa-hoc.js).
  enrollments.forEach(enrollment => {
    if (enrollment.status === "cancelled") return;
    const records = attendance.filter(item =>
      item.classId === enrollment.classId && item.studentId === enrollment.studentId
    );
    const attended = records.filter(item => ["present", "late"].includes(item.status)).length;
    enrollment.progress = records.length ? Math.round((attended / records.length) * 100) : 0;
  });

  //data:phiếu chăm sóc + khiếu nại
  const ticketSeeds = [
    { type: "care", name: "Nguyễn Hải Đăng", contact: "0987000111", subject: "Tư vấn khóa Tiếng Anh giao tiếp", message: "Mình đi làm văn phòng, muốn học buổi tối. Cho mình hỏi lớp ENG-GT02 khai giảng khi nào và học phí thế nào?", status: "Mới", offset: 0 },
    { type: "complaint", name: "Lý Gia Huy", contact: "huy.ly@gmail.com", subject: "Lịch học bị thay đổi đột xuất", message: "Buổi học Tiếng Trung tuần trước bị đổi giờ nhưng em chỉ nhận được thông báo sát giờ học. Mong trung tâm báo sớm hơn.", status: "Mới", offset: -1 },
    { type: "care", name: "Lâm Tuyết Nhi", contact: "nhi.lam@gmail.com", subject: "Hỏi lộ trình du học", message: "Mình vừa làm bài test Tiếng Anh, muốn được tư vấn lộ trình học để chuẩn bị du học.", status: "Đang xử lý", offset: -3 },
    { type: "complaint", name: "Phạm Minh Châu", contact: "chau.pham@gmail.com", subject: "Máy chiếu phòng P101 bị hỏng", message: "Hai buổi gần đây máy chiếu ở phòng P101 bị mờ và nhiễu hình, ảnh hưởng đến việc xem tài liệu.", status: "Đang xử lý", offset: -4 },
    { type: "care", name: "Công ty TNHH An Phát", contact: "hr@anphat.vn", subject: "Đào tạo tiếng Anh cho nhân viên", message: "Công ty cần mở lớp Tiếng Anh công sở cho 12 nhân viên. Nhờ trung tâm gửi báo giá và lộ trình.", status: "Đang xử lý", offset: -6 },
    { type: "care", name: "Tạ Quang Vinh", contact: "vinh.ta@gmail.com", subject: "Xin tư vấn học lại từ đầu", message: "Mình mất gốc tiếng Anh, muốn học lại từ đầu. Nhờ trung tâm tư vấn khóa phù hợp.", status: "Đã liên hệ", offset: -5 },
    { type: "complaint", name: "Cao Hữu Nghĩa", contact: "nghia.cao@gmail.com", subject: "Yêu cầu hoàn học phí khóa Nhật", message: "Mình phải chuyển công tác nên hủy khóa Tiếng Nhật N5–N4, mong được xem xét hoàn học phí.", status: "Đang xử lý", offset: -12 },
    { type: "care", name: "Phạm Thu Trang", contact: "0911222333", subject: "Hỏi học phí trả góp", message: "Cho mình hỏi khóa Tiếng Trung chuyên sâu có hỗ trợ chia nhỏ học phí không?", status: "Hoàn tất", offset: -20 },
    { type: "complaint", name: "Bùi Quốc Khánh", contact: "khanh.bui@gmail.com", subject: "Âm thanh lớp online chập chờn", message: "Lớp KOR-SC01 buổi thứ 5 bị rè âm thanh, nhiều bạn không nghe rõ giáo viên.", status: "Hoàn tất", offset: -25 },
    { type: "care", name: "Trần Thị Bích Ngọc", contact: "ngoc.tran@gmail.com", subject: "Đăng ký thêm khóa Tiếng Anh", message: "Em đang học tiếng Hàn, muốn đăng ký thêm lớp Tiếng Anh giao tiếp ENG-GT01.", status: "Hoàn tất", offset: -66 }
  ];

  //data:thêm phiếu chăm sóc + khiếu nại
  {
    const rnd = makeRng("yuna-bulk-tickets");
    const pick = list => list[Math.floor(rnd() * list.length)];
    const careTopics = [
      ["Hỏi lịch khai giảng", "Mình muốn biết các lớp sắp khai giảng trong tháng này, nhờ trung tâm gửi lịch cụ thể."],
      ["Tư vấn chọn khóa phù hợp", "Mình chưa biết nên học khóa nào, nhờ tư vấn viên liên hệ giúp."],
      ["Hỏi chính sách học thử", "Trung tâm có cho học thử một buổi trước khi đóng học phí không?"],
      ["Xin báo giá học phí", "Nhờ trung tâm gửi bảng học phí và các ưu đãi hiện có."],
      ["Hỏi về chứng chỉ cuối khóa", "Sau khi hoàn thành khóa học mình sẽ nhận được chứng nhận gì?"],
      ["Xin xác nhận học viên", "Mình cần giấy xác nhận đang học để nộp cho công ty."],
      ["Đổi lớp học", "Mình muốn chuyển sang lớp khác vì trùng lịch làm. Nhờ học vụ hỗ trợ."],
      ["Hỏi học bổng", "Trung tâm có chương trình học bổng cho sinh viên không?"]
    ];
    const complaintTopics = [
      ["Giáo viên đến lớp trễ", "Hai buổi gần đây lớp bắt đầu trễ 15 phút, ảnh hưởng đến thời gian học."],
      ["Phòng học quá nóng", "Điều hòa phòng học hoạt động kém, buổi tối rất oi bức."],
      ["Sai sót thông tin học phí", "Hóa đơn học phí của mình ghi sai số tiền, nhờ kiểm tra lại."],
      ["Tài liệu học thiếu", "Mình chưa nhận đủ giáo trình theo như đã cam kết khi đăng ký."],
      ["Link học online không vào được", "Link Zoom của buổi học hôm qua bị lỗi, mình mất 20 phút mới vào được lớp."],
      ["Điểm danh chưa chính xác", "Mình có mặt nhưng bị ghi vắng, nhờ kiểm tra lại điểm danh."],
      ["Thái độ nhân viên tư vấn", "Nhân viên tư vấn trả lời chưa nhiệt tình khi mình hỏi về học phí."]
    ];
    const outsiders = ["Nguyễn Thảo Vy", "Trần Quang Hải", "Lê Bích Phượng", "Phạm Đức Thịnh", "Công ty CP Minh Long", "Võ Thanh Hà", "Đặng Hoài Nam", "Trường THPT Lê Quý Đôn"];

    for (let i = 0; i < 32; i++) {
      const type = rnd() < 0.62 ? "care" : "complaint";
      const [subject, message] = pick(type === "care" ? careTopics : complaintTopics);
      const fromStudent = rnd() < 0.7;
      const student = pick(studentRows);
      ticketSeeds.push({
        type,
        name: fromStudent ? student[1] : pick(outsiders),
        contact: fromStudent ? student[2] : "09" + String(10000000 + Math.floor(rnd() * 89999999)),
        subject, message,
        status: pick(type === "care" ? ["Mới", "Đang xử lý", "Đã liên hệ", "Hoàn tất", "Hoàn tất"] : ["Mới", "Đang xử lý", "Đang xử lý", "Hoàn tất", "Từ chối"]),
        offset: -Math.floor(rnd() * 70)
      });
    }
  }
  const tickets = ticketSeeds.map((item, index) => {
    const { offset, ...ticket } = item;
    return { id: `tk-${String(index + 1).padStart(2, "0")}`, ...ticket, createdAt: isoDate(offset) };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  //data:thông báo
  const noticeSeeds = [];

  // Thông báo chung của trung tâm.
  noticeSeeds.push(
    { title: "Khai giảng lớp Tiếng Anh giao tiếp ENG-GT02", content: "Lớp ENG-GT02 (T3 · T5 · T7, 18:30 - 20:00, phòng P101) sẽ khai giảng trong 10 ngày tới. Còn nhiều chỗ, đăng ký sớm để nhận ưu đãi.", audience: "all", offset: -2 },
    { title: "Lịch nghỉ lễ Tết Dương lịch 2027", content: "Trung tâm nghỉ các lớp ngày 01/01/2027. Các buổi học sẽ được dạy bù theo thông báo của giáo viên chủ nhiệm.", audience: "all", offset: -4 },
    { title: "Ưu đãi học phí tháng 12", content: "Giảm 10% học phí khi đăng ký thêm khóa thứ hai trong tháng 12 và giảm thêm 5% khi giới thiệu bạn bè.", audience: "all", offset: -8 },
    { title: "Nhắc nhở nộp học phí", content: "Học viên vui lòng hoàn tất học phí đúng hạn để được giữ chỗ trong lớp. Liên hệ phòng học vụ nếu cần hỗ trợ.", audience: "student", offset: -10 },
    { title: "Bảo trì hệ thống cuối tuần", content: "Website và hệ thống điểm danh sẽ bảo trì từ 23:00 tối thứ 7 đến 01:00 sáng Chủ nhật. Mong học viên thông cảm.", audience: "all", offset: -15 }
  );

  // Thông báo chung bổ sung + nhắc nhở riêng từng học viên.
  noticeSeeds.push(
    { title: "Lớp Tiếng Anh ENG-GT03 mở ca sáng", content: "Lớp ENG-GT03 học T2 · T4 · T6, 09:00 - 10:30 tại phòng P102, phù hợp học viên rảnh buổi sáng.", audience: "all", offset: -9 },
    { title: "Thi thử TOPIK II cuối tháng", content: "Trung tâm tổ chức thi thử TOPIK II vào sáng Chủ nhật cuối tháng. Học viên lớp TOPIK-01 vui lòng đăng ký với giáo viên.", audience: "student", offset: -6 },
    { title: "Workshop kỹ năng phỏng vấn tiếng Anh", content: "Workshop miễn phí dành cho học viên các lớp Tiếng Anh công sở và IELTS vào chiều thứ 7 tuần sau.", audience: "all", offset: -12 },
    { title: "Đổi phòng lớp TOPIK-01", content: "Từ tuần này lớp TOPIK-01 học tại phòng P202 (có camera hỗ trợ học viên online).", audience: "student", offset: -18 },
    { title: "Cập nhật chính sách xin nghỉ", content: "Học viên cần gửi đơn xin nghỉ trước giờ học ít nhất 2 giờ qua mục Xin nghỉ / Đơn mẫu để được tính có phép.", audience: "student", offset: -22 },
    { title: "Chúc mừng học viên đạt chứng chỉ", content: "Chúc mừng các học viên vừa đạt HSK 4 và JLPT N4 trong kỳ thi vừa qua. Yuna tự hào về các bạn!", audience: "all", offset: -30 },
    { title: "Hướng dẫn thanh toán học phí qua QR", content: "Học viên có thể thanh toán học phí bằng mã QR Vietcombank trong trang chi tiết khóa học. Nội dung chuyển khoản ghi họ tên và tên khóa.", audience: "student", offset: -35 },
    { title: "Tuyển sinh lớp IELTS-02", content: "Lớp IELTS-02 đã khai giảng, còn một số chỗ cho học viên có trình độ tương đương 5.0.", audience: "all", offset: -26 }
  );

  {
    const rnd = makeRng("yuna-bulk-notices");
    const active = enrollments.filter(item => item.status !== "cancelled");
    for (let i = 0; i < 18; i++) {
      const item = active[Math.floor(rnd() * active.length)];
      const course = courseOf(item.courseId).name;
      const kind = i % 3;
      noticeSeeds.push({
        title: kind === 0 ? "Nhắc đóng học phí" : kind === 1 ? "Nhắc làm bài tập về nhà" : "Thông báo kiểm tra giữa khóa",
        content: kind === 0 ? `Học phí khóa ${course} còn chờ thanh toán, vui lòng hoàn tất để giữ chỗ.`
          : kind === 1 ? `Bạn còn bài tập chưa nộp của khóa ${course}. Vui lòng hoàn thành trước buổi học tới.`
          : `Lớp ${classOf(item.classId).name} sẽ có bài kiểm tra giữa khóa vào tuần sau, hãy ôn tập kỹ nhé.`,
        audience: "student",
        targetId: item.studentId,
        offset: -(1 + Math.floor(rnd() * 14))
      });
    }
  }

  // Thông báo đăng ký thành công của từng lượt đăng ký (đúng nội dung mà luồng đăng ký tạo ra).
  enrollments.filter(item => item.status !== "cancelled").forEach(item => {
    noticeSeeds.push({
      title: "Đăng ký khóa học thành công",
      content: `Bạn đã đăng ký ${courseOf(item.courseId).name}.`,
      audience: "student",
      targetId: item.studentId,
      date: item.registeredAt
    });
  });

  // Thông báo nhận xét của giáo viên (khớp teacherNote ở bảng đăng ký).
  enrollments.filter(item => item.teacherNote).forEach(item => {
    noticeSeeds.push({
      title: "Cập nhật theo dõi học tập",
      content: item.teacherNote,
      audience: "student",
      targetId: item.studentId,
      date: addDays(isoDate(0), -(3 + (Number(item.id.slice(-2)) % 9)))
    });
  });

  const notifications = noticeSeeds
    .map(seed => ({
      title: seed.title,
      content: seed.content,
      audience: seed.audience,
      targetId: seed.targetId || "",
      createdAt: seed.date || isoDate(seed.offset)
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item, index) => ({ id: `n-${String(index + 1).padStart(3, "0")}`, ...item }));

  //data:tài khoản đăng nhập
  const admin = {
    email: "admin@gmail.com",
    password: "Mduyen952004",
    name: "Vũ Thị Mỹ Duyên",
    role: "admin",
    active: true
  };

  const accounts = [
    admin,
    ...teachers.map(item => ({ email: item.email, password: "teacher123", name: item.name, role: "teacher", teacherId: item.id, active: true })),
    ...staff.map(item => ({ email: item.email, password: "staff123", name: item.name, role: item.role, staffId: item.id, active: item.status !== "Tạm nghỉ" })),
    ...students.map(item => ({
      email: item.email,
      password: "123456",
      name: item.name,
      role: enrollments.some(e => e.studentId === item.id && e.status !== "cancelled") ? "student" : "guest",
      studentId: item.id,
      active: true
    }))
  ];

  //data:lịch sử đăng nhập
  const loginHistory = [];
  {
    const random = makeRng("yuna-login-history");
    const joinedOf = new Map(students.map(item => [item.email, item.joinedAt]));
    const pool = accounts.filter(item => item.active !== false);
    const now = Date.now();

    for (let offset = -30; offset <= 0; offset++) {
      const date = isoDate(offset);
      const sessions = 6 + Math.floor(random() * 8);
      for (let i = 0; i < sessions; i++) {
        // Quản trị / nhân viên đăng nhập nhiều hơn học viên.
        const account = pool[Math.floor(random() * pool.length)];
        if (joinedOf.has(account.email) && date < joinedOf.get(account.email)) continue;

        const minutes = (1 + Math.floor(random() * 14)) * 60 + Math.floor(random() * 60);
        const loginAt = Date.parse(`${date}T00:00:00.000Z`) + minutes * 60000;
        if (loginAt > now) continue;

        const entry = (action, time) => ({ name: account.name, email: account.email, role: account.role, action, time: new Date(time).toISOString() });
        loginHistory.push(entry("Đăng nhập", loginAt));

        const logoutAt = loginAt + (20 + Math.floor(random() * 160)) * 60000;
        if (random() < 0.75 && logoutAt <= now) loginHistory.push(entry("Đăng xuất", logoutAt));
      }
    }
    loginHistory.sort((a, b) => b.time.localeCompare(a.time));
    loginHistory.splice(200);
    loginHistory.forEach((item, index) => { item.id = `login-${String(index + 1).padStart(3, "0")}`; });
    // Đưa id lên đầu object cho giống dữ liệu thật.
    loginHistory.forEach((item, index) => { loginHistory[index] = { id: item.id, name: item.name, email: item.email, role: item.role, action: item.action, time: item.time }; });
  }

  //data:nhật ký hoạt động
  const activity = [];
  {
    const events = [];
    const stu = id => students.find(item => item.id === id).name;
    const adminEnrolled = new Set(["enr-02", "enr-05"]); // do quản trị ghi danh hộ

    enrollments.filter(item => item.status !== "cancelled").forEach(item => {
      const course = courseOf(item.courseId).name;
      events.push({
        date: item.registeredAt,
        text: adminEnrolled.has(item.id)
          ? `Admin đăng ký ${stu(item.studentId)} vào ${course}`
          : `${stu(item.studentId)} đăng ký ${course}`
      });
    });
    classes.forEach(item => events.push({ date: addDays(item.startDate, -14), text: `${admin.name} tạo lớp ${item.name}` }));
    tests.forEach((item, index) => events.push({ date: isoDate(-110 - index), text: `${admin.name} tạo bài test ${item.title}` }));
    teachers.forEach((item, index) => events.push({ date: isoDate(-130 - index), text: `${admin.name} tạo giáo viên ${item.name}` }));
    leaveRequests.forEach(item => {
      const name = item.requesterRole === "student" ? stu(item.requesterId) : teachers.find(t => t.id === item.requesterId).name;
      events.push({ date: item.createdAt, text: `${name} gửi ${item.type}` });
      if (item.status !== "Chờ duyệt") events.push({ date: addDays(item.createdAt, 1), text: `${admin.name} ${item.status === "Đã duyệt" ? "đã duyệt" : "từ chối"} một đơn nghỉ` });
    });
    tickets.forEach(item => events.push({ date: item.createdAt, text: `${item.name} gửi yêu cầu chăm sóc` }));
    events.push({ date: isoDate(-3), text: `${admin.name} đã tính lương tháng ${monthKey(1)}` });
    events.push({ date: isoDate(-1), text: "Giáo viên cập nhật điểm danh" });

    events.sort((a, b) => b.date.localeCompare(a.date));
    events.slice(0, 60).forEach(item => activity.push(item.text));
  }

  // Kiểm tra nhanh dữ liệu mẫu: email, khóa ngoại, câu hỏi và kết quả test.
  function validateDemoData() {
    const issues = [];
    const unique = (items, key, label) => {
      const seen = new Set();
      items.forEach(item => {
        const value = String(item?.[key] || "").trim().toLowerCase();
        if (!value) issues.push(`${label}: thiếu ${key}`);
        else if (seen.has(value)) issues.push(`${label}: trùng ${key} ${value}`);
        else seen.add(value);
      });
    };
    unique(accounts, "email", "Tài khoản");
    unique(students, "id", "Học viên");
    unique(courses, "id", "Khóa học");

    const courseIds = new Set(courses.map(item => item.id));
    const teacherIds = new Set(teachers.map(item => item.id));
    const studentIds = new Set(students.map(item => item.id));
    const testMap = new Map(tests.map(item => [item.id, item]));

    accounts.forEach(item => {
      if (!/^\S+@\S+\.\S+$/.test(String(item.email || ""))) issues.push(`Email tài khoản không hợp lệ: ${item.email || "(trống)"}`);
      if (!item.password) issues.push(`Thiếu mật khẩu tài khoản: ${item.email || "(trống)"}`);
      if (!["admin", "staff", "accountant", "teacher", "student", "guest"].includes(item.role)) issues.push(`Vai trò không hợp lệ: ${item.email || "(trống)"}`);
    });
    classes.forEach(item => {
      if (!courseIds.has(item.courseId)) issues.push(`Lớp ${item.id}: không tìm thấy khóa học ${item.courseId}`);
      if (!teacherIds.has(item.teacherId)) issues.push(`Lớp ${item.id}: không tìm thấy giáo viên ${item.teacherId}`);
    });
    tests.forEach(test => {
      if (!Array.isArray(test.questions) || !test.questions.length) issues.push(`Bài test ${test.id}: chưa có câu hỏi`);
      (test.questions || []).forEach((q, i) => {
        if (!Array.isArray(q.answers) || !q.answers.length || !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.answers.length) {
          issues.push(`Bài test ${test.id}, câu ${i + 1}: đáp án đúng không hợp lệ`);
        }
      });
    });
    testResults.forEach(item => {
      const test = testMap.get(item.testId);
      if (!test) issues.push(`Kết quả ${item.id}: không tìm thấy bài test ${item.testId}`);
      if (!studentIds.has(item.studentId)) issues.push(`Kết quả ${item.id}: không tìm thấy học viên ${item.studentId}`);
      if (!Number.isFinite(item.score) || item.score < 0 || item.score > 100 || item.correct < 0 || item.correct > item.total) {
        issues.push(`Kết quả ${item.id}: điểm hoặc số câu không hợp lệ`);
      }
    });
    if (issues.length) console.warn(`[YUNA DEMO] Có ${issues.length} cảnh báo dữ liệu:`, issues);
    else console.info("[YUNA DEMO] Dữ liệu mẫu hợp lệ.");
    return issues;
  }
  validateDemoData();

  //data:xuất ra window.YUNA_DEMO
  window.YUNA_DEMO = {
    // Dữ liệu nghiệp vụ -> lưu vào localStorage khóa MK.data
    data: {
      courses,
      teachers,
      students,
      classes,
      rooms,
      enrollments,
      attendance,
      leaveRequests,
      payroll,
      loginHistory,
      tests,
      testResults,
      tickets,
      staff,
      notifications,
      activity
    },
    accounts,
    //data:liên hệ nổi (Facebook / Zalo) 
    contacts: {
      facebook: "https://www.facebook.com/TrungNe.1110",
      zalo: "https://zalo.me/0357794506"
    },

  };

  // Xóa dữ liệu cũ và nạp lại dữ liệu demo (gọi trong Console: resetDemoData()).
  window.resetDemoData = function () {
    if (typeof MK !== "undefined") {
      Object.values(MK).forEach(key => localStorage.removeItem(key));
    }
    location.reload();
  };
})();
