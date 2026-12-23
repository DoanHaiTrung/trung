// Gợi ý khóa học: kết hợp kết quả bài test + mục tiêu người dùng nhập.
(function () {
  //  trình độ, mục tiêu gợi ý, nhóm chủ đề, từ khóa và từ đồng nghĩa ngôn ngữ.
  const LEVELS = ["A1–A2", "B1–B2", "C1–C2"];
  const CERT_LEVELS = {
    "tiếng anh": ["A1–A2 (CEFR)", "B1–B2 (CEFR)", "C1–C2 (CEFR)"],
    "tiếng hàn": ["TOPIK I · cấp 1–2", "TOPIK II · cấp 3–4", "TOPIK II · cấp 5–6"],
    "tiếng trung": ["HSK 1–2", "HSK 3–4", "HSK 5–6"],
    "tiếng nhật": ["JLPT N5–N4", "JLPT N3", "JLPT N2–N1"],
    "tiếng pháp": ["DELF A1–A2", "DELF B1–B2", "DALF C1–C2"]
  };
  function levelsFor(test) {
    const language = plain(test?.language);
    return CERT_LEVELS[language] || LEVELS;
  }

  const GOAL_CHIPS = [
    "Giao tiếp tự tin",
    "Luyện thi chứng chỉ",
    "Phục vụ công việc",
    "Du học / định cư",
    "Đi du lịch",
    "Học lại từ đầu"
  ];

  // Nhóm mục tiêu: từ khóa người dùng hay gõ -> từ khóa trong mô tả khóa học.
  const THEMES = [
    {
      key: "comm",
      label: "giao tiếp",
      goal: ["giao tiep", "noi chuyen", "phan xa", "hoi thoai", "du lich", "tu tin", "nghe noi", "phat am"],
      course: ["giao tiep", "hoi thoai", "phat am", "phan xa"]
    },
    {
      key: "work",
      label: "công việc",
      goal: ["cong viec", "cong so", "di lam", "xin viec", "email", "thuyet trinh", "doanh nghiep", "dong nghiep", "thang tien", "phong van", "hop"],
      course: ["cong so", "email", "thuyet trinh", "hop", "doanh nghiep"]
    },
    {
      key: "exam",
      label: "luyện thi / chứng chỉ",
      goal: ["luyen thi", "chung chi", "ielts", "toeic", "hsk", "topik", "jlpt", "thi", "n5", "n4", "n3", "n2", "n1", "bang cap"],
      course: ["hsk", "topik", "jlpt", "luyen thi", "ielts", "toeic", "chung chi"],
      cert: true
    },
    {
      key: "abroad",
      label: "du học / định cư",
      goal: ["du hoc", "hoc bong", "visa", "dinh cu", "nuoc ngoai", "hoc thuat"],
      course: ["hsk", "topik", "jlpt", "luyen thi", "chung chi"],
      cert: true
    }
  ];

  const BEGINNER_WORDS = ["tu dau", "nen tang", "mat goc", "nhap mon", "hoc lai", "chua biet"];

  const LANG_SYNONYMS = {
    "tieng anh": ["tieng anh", "english", "anh van", "ielts", "toeic"],
    "tieng han": ["tieng han", "korean", "han quoc", "topik"],
    "tieng trung": ["tieng trung", "chinese", "trung quoc", "tieng hoa", "hsk"],
    "tieng nhat": ["tieng nhat", "japanese", "nhat ban", "jlpt"]
  };

  // Chuẩn hóa chuỗi (bỏ dấu, chữ thường) để so khớp.
  function plain(value = "") {
    return String(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  // Quy đổi tên trình độ sang chỉ số 0-2.
  function levelIndex(label, test) {
    if (test && Array.isArray(levelsFor(test))) {
      const found = levelsFor(test).findIndex(level => level === label);
      if (found >= 0) return found;
    }
    const text = plain(label);
    if (/nang cao|cao cap|advanced/.test(text)) return 2;
    if (/trung|intermediate/.test(text)) return 1;
    return 0;
  }

  // Kiểm tra cụm từ có nằm trong danh sách token không.
  function hasPhrase(haystackTokens, phrase) {
    return (" " + haystackTokens.join(" ") + " ").includes(" " + phrase + " ");
  }

  // Đánh giá kết quả bài test.
  function assess(score, test) {
    const levelNames = levelsFor(test);
    const tested = levelIndex(test.level, test);
    let label, advice, rec;

    const grade = score >= 80 ? 1 : score >= 50 ? 0 : -1;
    const assessedIndex = Math.max(0, Math.min(levelNames.length - 1, tested + grade));
    label = levelNames[assessedIndex];

    if (score >= 80) rec = Math.min(tested + 1, LEVELS.length - 1);
    else if (score >= 50) rec = tested;
    else rec = Math.max(tested - 1, 0);

    if (score >= 80) {
      advice = `Bạn đạt ${score}/100 ở bài ${test.language}, cho thấy bạn xử lý khá chắc các nội dung thuộc bậc ${test.level}. Kết quả hiện tại gợi ý bạn có thể thử sức ở bậc ${levelNames[rec]}; hãy chú ý duy trì độ chính xác ở cả phần ngữ pháp, từ vựng và đọc hiểu thay vì chỉ dựa vào một nhóm câu hỏi. Đây là kết quả sàng lọc tham khảo, không thay thế chứng chỉ chính thức hoặc bài đánh giá đủ bốn kỹ năng.`;
    } else if (score >= 50) {
      advice = `Bạn đạt ${score}/100 và đã nắm được một phần kiến thức cốt lõi của bậc ${test.level}. Một số nội dung vẫn cần ôn thêm trước khi chuyển cấp, vì vậy hãy ưu tiên xem lại các câu sai, ghi chú cấu trúc/từ vựng chưa chắc và luyện đọc hiểu trong ngữ cảnh. Bạn nên tiếp tục học ở bậc ${levelNames[rec]} rồi làm lại một đề khác để kiểm tra mức độ tiến bộ; kết quả này chỉ mang tính tham khảo.`;
    } else {
      advice = `Bạn đạt ${score}/100 ở đề ${test.level}; đây là dấu hiệu nên dành thêm thời gian củng cố nền tảng thay vì vội chuyển lên cấp cao hơn. Hãy bắt đầu từ bậc ${levelNames[rec]}, ôn từ vựng thiết yếu và mẫu câu cơ bản, sau đó luyện từng nhóm câu hỏi rồi xem lại lời giải để hiểu vì sao đáp án đúng. Khi đã tự tin hơn, bạn có thể làm lại đề hoặc chọn một đề tương đương khác; điểm sàng lọc này không phải kết quả chứng chỉ chính thức.`;
    }

    return { label, advice, tested, rec, recLabel: levelNames[rec] };
  }

  // Nhận diện ngôn ngữ người dùng muốn học từ mục tiêu.
  function detectLanguage(goalTokens, courses) {
    const candidates = {};

    Object.entries(LANG_SYNONYMS).forEach(([lang, words]) => {
      candidates[lang] = words;
    });

    courses.forEach(course => {
      const key = plain(course.language);
      if (key) candidates[key] = [...new Set([...(candidates[key] || []), key])];
    });

    for (const [lang, words] of Object.entries(candidates)) {
      if (words.some(word => hasPhrase(goalTokens, word))) {
        return lang;
      }
    }

    return "";
  }

  // Tính điểm và xếp hạng các khóa học phù hợp.
  function recommend({ test, score, goal }) {
    // 1) Đánh giá điểm bài test trước khi phân tích mục tiêu bằng từ khóa.
    const result = assess(score, test);

    const data = getData();
    const courses = data.courses.filter(course => course.active !== false);

    // 2) Chuẩn hóa mục tiêu và xử lý từ khóa người dùng nhập.
    const goalTokens = plain(goal).split(/[^a-z0-9]+/).filter(Boolean);
    const testLang = plain(test.language);
    const goalLang = detectLanguage(goalTokens, courses);
    const newLanguage = Boolean(goalLang && goalLang !== testLang);
    const targetLang = goalLang || testLang;

    const themes = THEMES.filter(theme =>
      theme.goal.some(word => hasPhrase(goalTokens, word))
    );
    const beginner = BEGINNER_WORDS.some(word => hasPhrase(goalTokens, word));

    let rec = result.rec;
    let levelNote = "";

    if (newLanguage) {
      rec = 0;
      levelNote = "Bạn muốn học ngôn ngữ khác với bài test nên nên bắt đầu từ trình độ Cơ bản.";
    } else if (beginner) {
      rec = 0;
      levelNote = "Bạn muốn học lại từ đầu nên ưu tiên trình độ Cơ bản.";
    }

    const items = courses.map(course => {
      const courseGoals = Array.isArray(course.MucTieuDaoTao) ? course.MucTieuDaoTao : [];
      const courseSkills = Array.isArray(course.KyNangTapTrung) ? course.KyNangTapTrung : [];
      const targetCertificates = Array.isArray(course.ChungChiMucTieu) ? course.ChungChiMucTieu : [];
      const text = plain([
        course.name, course.desc, course.certificateName, course.language, course.level,
        course.TrinhDoDauVao, course.TrinhDoDauRa, ...courseGoals, ...courseSkills, ...targetCertificates
      ].join(" "));
      const courseLang = plain(course.language);
      const reasons = [];
      let total = 0;

      if (courseLang === targetLang) {
        total += 40;
        reasons.push(
          newLanguage
            ? `Đúng ngôn ngữ bạn muốn học (${course.language})`
            : `Cùng ngôn ngữ bạn vừa kiểm tra (${course.language})`
        );
      } else if (newLanguage && courseLang === testLang) {
        total += 15;
        reasons.push(`Ngôn ngữ bạn vừa kiểm tra (${course.language})`);
      }

      const entryLevel = course.TrinhDoDauVao || course.level;
      const diff = Math.abs(levelIndex(entryLevel) - rec);
      if (diff === 0) {
        total += 25;
        reasons.push(`Đầu vào ${entryLevel} phù hợp với năng lực hiện tại của bạn`);
      } else if (diff === 1) {
        total += 10;
        reasons.push(`Đầu vào ${entryLevel} gần với năng lực hiện tại của bạn`);
      }

      let goalPoints = 0;
      let goalReason = "";

      const nameText = plain(course.name);

      themes.forEach(theme => {
        const nameHit = theme.course.some(word => nameText.includes(word));
        const textHit = theme.course.some(word => text.includes(word));
        const certHit = theme.cert && course.certificate;

        if (nameHit && goalPoints < 30) {
          goalPoints = 30;
          goalReason = `Tên và nội dung khóa sát mục tiêu ${theme.label}`;
        } else if (textHit && goalPoints < 15) {
          goalPoints = 15;
          goalReason = `Nội dung có liên quan đến mục tiêu ${theme.label}`;
        } else if (certHit && goalPoints < 10) {
          goalPoints = 10;
          goalReason = `Có chứng nhận hỗ trợ mục tiêu ${theme.label}`;
        }
      });

      if (goalPoints) {
        total += goalPoints;
        reasons.push(goalReason);
      }

      const goalMetadataHit = courseGoals.some(value => hasPhrase(goalTokens, plain(value))) ||
        (themes.some(theme => courseGoals.some(value => {
          const normalized = plain(value);
          return theme.key === "comm" ? normalized.includes("giao tiep")
            : theme.key === "work" ? normalized.includes("cong viec")
            : theme.key === "exam" ? normalized.includes("luyen thi")
            : theme.key === "abroad" ? normalized.includes("du hoc") : false;
        })));
      if (goalMetadataHit) {
        total += 15;
        reasons.push(`Mục tiêu đào tạo phù hợp: ${courseGoals.join(", ")}`);
      }

      const matchingSkills = courseSkills.filter(skill => hasPhrase(goalTokens, plain(skill)));
      if (matchingSkills.length) {
        total += Math.min(12, matchingSkills.length * 4);
        reasons.push(`Tập trung kỹ năng bạn quan tâm: ${matchingSkills.join(", ")}`);
      }

      const matchingCerts = targetCertificates.filter(cert => hasPhrase(goalTokens, plain(cert)));
      if (matchingCerts.length) {
        total += 12;
        reasons.push(`Có lộ trình chứng chỉ mục tiêu: ${matchingCerts.join(", ")}`);
      }

      const minEntryScore = Number(course.DiemDauVaoToiThieu);
      const hasEntryThreshold = course.DiemDauVaoToiThieu !== null && course.DiemDauVaoToiThieu !== "" && Number.isFinite(minEntryScore);
      const sameTestLanguage = courseLang === testLang;
      const eligible = !hasEntryThreshold || !sameTestLanguage || Number(score) >= minEntryScore;
      if (hasEntryThreshold && sameTestLanguage) {
        reasons.push(eligible
          ? `Đạt điều kiện đầu vào tối thiểu (${minEntryScore}/100)`
          : `Chưa đạt điểm đầu vào tối thiểu ${minEntryScore}/100 (bạn đạt ${score}/100)`);
        if (!eligible) total = Math.max(0, total - 35);
      }

      const openClasses = data.classes.filter(item =>
        item.courseId === course.id && item.status !== "Đã đóng"
      ).length;

      if (openClasses) {
        total += 5;
        reasons.push("Đang có lớp mở, có thể xếp lớp sớm");
      }

      return { course, score: Math.min(99, total), reasons, eligible };
    });

    items.sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score || a.course.price - b.course.price);

    // Chỉ giữ khóa đủ liên quan; nếu không có khóa nào thì vẫn giữ khóa tốt nhất.
    const eligibleItems = items.filter(item => item.eligible);
    const rankedItems = eligibleItems.length ? eligibleItems : items;
    const relevant = rankedItems.filter(item => item.score >= 45);
    const shown = relevant.length ? relevant : rankedItems.slice(0, 1);

    return {
      assessment: result,
      recLabel: levelsFor(test)[rec],
      levelNote,
      themes: themes.map(theme => theme.label),
      goalLanguage: goalLang ? (courses.find(c => plain(c.language) === goalLang)?.language || "") : "",
      items: shown.slice(0, 3)
    };
  }

  // ---------- Hộp thoại ----------
  function open(context = {}) {
    const { test, score, correct, total, onGoal } = context;
    if (!test || !Array.isArray(test.questions) || !test.questions.length ||
        !Number.isFinite(Number(score)) || Number(score) < 0 || Number(score) > 100 ||
        !Number.isFinite(Number(correct)) || !Number.isFinite(Number(total)) || Number(total) <= 0) {
      window.alert("Không thể tạo gợi ý: dữ liệu bài test chưa hợp lệ. Vui lòng tải lại trang và thử lại.");
      return;
    }
    const info = assess(Number(score), test);

    qs("#advisorModal")?.remove();

    const box = document.createElement("div");
    box.id = "advisorModal";
    box.className = "advisor-modal";
    box.innerHTML = `
      <div class="advisor-backdrop" data-advisor-close></div>
      <div class="advisor-dialog" role="dialog" aria-modal="true" aria-labelledby="advisorTitle">
        <button class="advisor-close" type="button" aria-label="Đóng" data-advisor-close>×</button>
        <div id="advisorBody"></div>
      </div>`;

    document.body.appendChild(box);
    document.body.classList.add("advisor-open");

    let lastGoal = "";

    // Đóng hộp thoại gợi ý.
    function close() {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("advisor-open");
      box.remove();
    }

    // Đóng hộp thoại khi nhấn phím Esc.
    function onKey(event) {
      if (event.key === "Escape") close();
    }

    document.addEventListener("keydown", onKey);

    // Hiển thị form nhập mục tiêu học.
    function showForm(error = "") {
      qs("#advisorBody", box).innerHTML = `
        <span class="advisor-eyebrow">GỢI Ý KHÓA HỌC</span>
        <h3 id="advisorTitle">Bạn muốn đạt được điều gì?</h3>
        <p class="advisor-sub">Yuna sẽ kết hợp mục tiêu của bạn với kết quả bài test để chọn khóa học phù hợp nhất.</p>

        <div class="advisor-summary-pill">
          <b>${score}/100</b>
          <span>${esc(test.language)} · ${esc(test.level)} · ${esc(info.label)} (${correct}/${total} câu đúng)</span>
        </div>

        <label class="advisor-label" for="advisorGoal">Mục tiêu của bạn</label>
        <textarea id="advisorGoal" rows="4" maxlength="400"
          placeholder="Ví dụ: Mình muốn giao tiếp tự tin với khách nước ngoài trong 6 tháng tới..."></textarea>

        <div class="advisor-chips">
          ${GOAL_CHIPS.map(chip => `<button type="button" data-goal-chip="${esc(chip)}">${esc(chip)}</button>`).join("")}
        </div>

        <div class="advisor-error" id="advisorError">${esc(error)}</div>

        <div class="advisor-actions">
          <button type="button" class="advisor-btn ghost" data-advisor-close>Hủy</button>
          <button type="button" class="advisor-btn primary" id="advisorSubmit">Xem gợi ý →</button>
        </div>`;

      const textarea = qs("#advisorGoal", box);
      textarea.value = lastGoal;
      setTimeout(() => textarea.focus(), 40);
    }

    // Hiển thị danh sách khóa học được gợi ý.
    function showResult(goal) {
      const rec = recommend({ test, score, goal });
      const themeText = rec.themes.length ? rec.themes.join(", ") : "";

      if (typeof onGoal === "function") {
        onGoal(goal, rec.items.map(item => item.course.id));
      }

      qs("#advisorBody", box).innerHTML = `
        <span class="advisor-eyebrow">KẾT QUẢ TỔNG HỢP</span>
        <h3 id="advisorTitle">Khóa học phù hợp với bạn</h3>
        <p class="advisor-sub">So sánh trình độ đầu vào/đầu ra, kỹ năng, mục tiêu và chứng chỉ. Điểm phù hợp là thứ hạng tham khảo, không phải xác suất thành công.</p>

        <div class="advisor-summary">
          <div>
            <small>Kết quả bài test</small>
            <b>${score}/100 · ${esc(rec.assessment.label)}</b>
            <span>${esc(test.language)} · ${esc(test.level)} · đúng ${correct}/${total} câu</span>
          </div>
          <div>
            <small>Mục tiêu của bạn</small>
            <b class="advisor-goal-text">“${esc(goal)}”</b>
            <span>${themeText ? `Nhóm mục tiêu: ${esc(themeText)}` : "Hệ thống gợi ý theo kết quả bài test"}</span>
          </div>
          <div>
            <small>Trình độ nên bắt đầu</small>
            <b>${esc(rec.recLabel)}</b>
            <span>${esc(rec.levelNote || rec.assessment.advice)}</span>
          </div>
        </div>

        ${
          rec.items.length
            ? rec.items.map((item, index) => {
                const course = item.course;
                return `
                  <article class="advisor-card ${index === 0 ? "best" : ""}">
                    ${index === 0 ? `<span class="advisor-badge">★ Phù hợp nhất</span>` : ""}
                    ${!item.eligible ? `<span class="advisor-requirement-badge">Chưa đạt điều kiện đầu vào</span>` : ""}
                    <div class="advisor-card-top">
                      <div>
                        <h4>${esc(course.name)}</h4>
                        <span>${esc(course.language)} · ${esc(course.level)} · ${esc(course.duration)} · ${esc(course.format)}</span>
                      </div>
                      <div class="advisor-score"><b>${item.score}%</b><small>phù hợp</small></div>
                    </div>
                    <div class="advisor-compare">
                      <div><small>Đầu vào → đầu ra</small><b>${esc(course.TrinhDoDauVao || course.level || "Chưa cập nhật")} → ${esc(course.TrinhDoDauRa || "Chưa cập nhật")}</b></div>
                      <div><small>Kỹ năng tập trung</small><b>${esc((course.KyNangTapTrung || []).join(", ") || "Chưa cập nhật")}</b></div>
                      <div><small>Mục tiêu đào tạo</small><b>${esc((course.MucTieuDaoTao || []).join(", ") || "Chưa cập nhật")}</b></div>
                      <div><small>Chứng chỉ mục tiêu</small><b>${esc((course.ChungChiMucTieu || []).join(", ") || "Không đặt mục tiêu cụ thể")}</b></div>
                      <div><small>Lịch học</small><b>${esc(course.schedule || "Liên hệ trung tâm")}</b></div>
                    </div>
                    <ul>${item.reasons.map(reason => `<li>${esc(reason)}</li>`).join("") || "<li>Khóa học đang mở tại Yuna</li>"}</ul>
                    <div class="advisor-card-foot">
                      <strong>${money(course.price)}</strong>
                      <a class="advisor-btn primary" href="chi-tiet-khoa-hoc.html?id=${encodeURIComponent(course.id)}">Xem khóa học →</a>
                    </div>
                  </article>`;
              }).join("")
            : `<div class="advisor-empty">Hiện chưa có khóa học đang mở. Vui lòng liên hệ trung tâm để được tư vấn.</div>`
        }

        <div class="advisor-actions">
          <button type="button" class="advisor-btn ghost" id="advisorBack">← Đổi mục tiêu</button>
          <button type="button" class="advisor-btn primary" data-advisor-close>Đóng</button>
        </div>`;

      qs(".advisor-dialog", box).scrollTop = 0;
    }

    // Xử lý nhập liệu trong hộp thoại gợi ý.
    box.addEventListener("input", event => {
      if (event.target.id === "advisorGoal") {
        qs("#advisorError", box).textContent = "";
      }
    });

    // Xử lý các nút bấm trong hộp thoại gợi ý.
    box.addEventListener("click", event => {
      if (event.target.closest("[data-advisor-close]")) {
        close();
        return;
      }

      const chip = event.target.closest("[data-goal-chip]");
      if (chip) {
        const textarea = qs("#advisorGoal", box);
        const text = chip.dataset.goalChip;
        if (!textarea.value.includes(text)) {
          textarea.value = textarea.value.trim()
            ? `${textarea.value.trim().replace(/[,.]$/, "")}, ${text.toLowerCase()}`
            : text;
        }
        qs("#advisorError", box).textContent = "";
        textarea.focus();
        return;
      }

      if (event.target.closest("#advisorSubmit")) {
        const goal = qs("#advisorGoal", box).value.trim();
        lastGoal = goal;

        if (goal.length < 3) {
          qs("#advisorError", box).textContent = "Vui lòng nhập mục tiêu của bạn (ít nhất vài chữ).";
          return;
        }
        if (goal.length > 400) {
          qs("#advisorError", box).textContent = "Mục tiêu tối đa 400 ký tự.";
          return;
        }

        showResult(goal);
        return;
      }

      if (event.target.closest("#advisorBack")) {
        showForm();
      }
    });

    showForm();
  }

  // Xuất API CourseAdvisor ra window.
  window.CourseAdvisor = { assess, recommend, open, LEVELS };
})();
