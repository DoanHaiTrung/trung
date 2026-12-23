// Đăng ký khóa học: các lượt đăng ký của học viên và tiến độ học theo điểm danh.

// Lấy các lượt đăng ký của một học viên.
function myEnrollments(studentId) {
  if (!studentId) return [];

  return getData().enrollments.filter(
    item => item.studentId === studentId && item.status !== "cancelled"
  );
}

// Kiểm tra học viên đã có khóa học nào chưa.
function hasEnrollment(studentId) {
  return myEnrollments(studentId).length > 0;
}

// Cập nhật tiến độ học viên dựa trên điểm danh.
function updateEnrollmentProgress(data, classId) {
  if (!classId) return;

  const classAttendance = data.attendance.filter(
    record => record.classId === classId
  );

  const studentIds = new Set(
    classAttendance.map(record => record.studentId)
  );

  studentIds.forEach(studentId => {
    const enrollment = data.enrollments.find(item =>
      item.classId === classId &&
      item.studentId === studentId &&
      item.status !== "cancelled"
    );

    if (!enrollment) return;

    const records = classAttendance.filter(
      record => record.studentId === studentId
    );

    const attended = records.filter(record =>
      ["present", "late"].includes(record.status)
    ).length;

    enrollment.progress = records.length
      ? Math.round((attended / records.length) * 100)
      : 0;
  });
}
