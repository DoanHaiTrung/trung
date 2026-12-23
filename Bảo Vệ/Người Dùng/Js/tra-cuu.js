// Tra cứu nhanh một bản ghi theo id: khóa học, lớp, giáo viên, học viên.

// Tìm khóa học theo id.
function courseById(id) {
  return getData().courses.find(item => item.id === id) || null;
}

// Tìm lớp học theo id.
function classById(id) {
  return getData().classes.find(item => item.id === id) || null;
}

// Tìm giáo viên theo id.
function teacherById(id) {
  return getData().teachers.find(item => item.id === id) || null;
}

// Tìm học viên theo id.
function studentById(id) {
  return getData().students.find(item => item.id === id) || null;
}
