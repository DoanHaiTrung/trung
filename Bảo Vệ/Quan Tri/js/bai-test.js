// Quản lý bài kiểm tra và kết quả học tập trong trang quản trị.
  // Vẽ bảng quản lý bài kiểm tra.
  function renderTests(host) {
    host.innerHTML = panel(
      "Tạo test & ngân hàng câu hỏi",
      `
      <div class="toolbar">
        <input id="testSearch" placeholder="Tìm tên bài test, ngôn ngữ, cấp độ">
        <button class="admin-btn primary" id="addTest">+ Tạo bài test</button>
        <button class="admin-btn" id="testExport">Xuất Excel</button>
      </div>

      <div class="cards-2" id="testCards">
        ${
          data.tests.length
            ? data.tests.map(test => `
              <div class="mini-card">
                <b>${esc(test.title)}</b>
                <span>
                  ${esc(test.language)}
                  · ${esc(test.level)}
                  · ${test.durationMinutes} phút
                  · ${test.questions.length} câu
                </span>
                <div style="margin-top:8px">
                  <button class="admin-btn" data-edit-test="${test.id}">
                    Chỉnh sửa
                  </button>
                  <button class="admin-btn danger" data-delete-test="${test.id}">
                    Xóa
                  </button>
                </div>
              </div>`
            ).join("")
            : `<div class="empty-admin">Chưa có bài test.</div>`
        }
      </div>`
    );

    qs("#addTest")?.addEventListener("click", () => testModal());

    qsa("[data-edit-test]", host).forEach(button => {
      button.addEventListener("click", () => {
        testModal(button.dataset.editTest);
      });
    });

    qsa("[data-delete-test]", host).forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Xóa bài test này?")) {
          return;
        }

        data.tests = data.tests.filter(
          test => test.id !== button.dataset.deleteTest
        );

        saveData(data);
        renderSection("tests");
      });
    });

    qs("#testSearch", host)?.addEventListener("input", event => {
      const keyword = String(event.target.value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

      qsa(".mini-card", qs("#testCards", host)).forEach(card => {
        const text = card.textContent
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
        card.hidden = Boolean(keyword && !text.includes(keyword));
      });
    });

    qs("#testExport", host)?.addEventListener("click", () => {
      const cards = qsa(".mini-card", qs("#testCards", host))
        .filter(card => !card.hidden);

      const rows = cards.map(card => {
        const test = data.tests.find(item =>
          card.querySelector("[data-edit-test]")?.dataset.editTest === item.id
        );

        return test
          ? [test.title, test.language, test.level, `${test.durationMinutes} phút`, test.questions.length]
          : [];
      }).filter(row => row.length);

      exportRowsAsExcel(
        "bai-test",
        ["Bài test", "Ngôn ngữ", "Cấp độ", "Thời lượng", "Số câu"],
        rows
      );
    });
  }
// Results
  function renderResults(host) {
    host.innerHTML = panel(
      "Kết quả test",
      `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Bài test</th>
              <th>Điểm</th>
              <th>Mục tiêu học viên</th>
              <th>Ngày</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${
              data.testResults.length
                ? data.testResults.map(result => `
                  <tr>
                    <td>${esc(studentById(result.studentId)?.name || "—")}</td>
                    <td>${esc(data.tests.find(test => test.id === result.testId)?.title || "—")}</td>
                    <td>
                      <span class="pill ${result.score >= 70 ? "green" : "red"}">
                        ${result.score}/100
                      </span>
                    </td>
                    <td>${esc(result.goal || "—")}</td>
                    <td>${fmtDate(result.createdAt)}</td>
                    <td>
                      <div class="actions">
                        <button class="admin-btn" data-result-edit="${result.id}">Sửa</button>
                        <button class="admin-btn danger" data-result-delete="${result.id}">Xóa</button>
                      </div>
                    </td>
                  </tr>`
                ).join("")
                : `<tr><td colspan="6"><div class="empty-admin">Chưa có kết quả test.</div></td></tr>`
            }
          </tbody>
        </table>
      </div>`
    );

    qsa("[data-result-edit]", host).forEach(button => {
      button.addEventListener("click", () => resultModal(button.dataset.resultEdit));
    });

    qsa("[data-result-delete]", host).forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.resultDelete;
        if (!confirm("Xóa kết quả test này?")) return;
        data.testResults = data.testResults.filter(item => item.id !== id);
        saveData(data);
        renderSection("results");
      });
    });

    managementTools(host, "ket-qua-test", "Tìm học viên hoặc bài test...");
  }

  // RESULT MODAL
  function resultModal(editId) {
    const result = data.testResults.find(item => item.id === editId);
    if (!result) return;

    openModal(
      "Sửa kết quả test",
      `
      <form class="admin-form">
        <div class="form-grid">
          <label>
            Học viên
            <input value="${esc(studentById(result.studentId)?.name || "—")}" readonly>
          </label>
          <label>
            Bài test
            <input value="${esc(data.tests.find(test => test.id === result.testId)?.title || "—")}" readonly>
          </label>
          <label>
            Điểm
            <input name="score" type="number" min="0" max="100" value="${Number(result.score) || 0}" required>
          </label>
          <label>
            Ngày
            <input name="createdAt" type="date" value="${esc(result.createdAt || today())}">
          </label>
        </div>
        ${formButtons()}
      </form>`,
      form => {
        bindCancel(form);
        form.onsubmit = event => {
          event.preventDefault();
          const fd = new FormData(form);
          result.score = Math.max(0, Math.min(100, Number(fd.get("score")) || 0));
          result.createdAt = String(fd.get("createdAt") || today());
          saveData(data);
          closeModal();
          renderSection("results");
        };
      }
    );
  }

  // CARE / COMPLAINTS
