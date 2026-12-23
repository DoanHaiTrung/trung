// Thành phần giao diện dùng chung: khung panel, tìm kiếm nhanh và xuất bảng ra Excel.
  // Tạo HTML một khung panel gồm tiêu đề, ghi chú và nội dung.
  function panel(title, body, note = "") {
    return `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${title}</h2>
            ${note ? `<div class="panel-sub">${note}</div>` : ""}
          </div>
        </div>
        ${body}
      </div>`;
  }

  // QUICK SEARCH: chỉ cần gõ ký tự là bảng lọc ngay lập tức.
  // Không cần Enter, không dùng A-Z; tìm trên toàn bộ nội dung của từng dòng.
  function managementTools(host, fileName, placeholder = "Tìm kiếm...") {
    const table = qs(".data-table", host);
    const wrap = qs(".table-wrap", host);

    if (!table || !wrap || qs(".management-tools", host)) return;

    const template = qs("#admin-management-tools-template");
    if (!template) return;
    const tools = template.content.firstElementChild.cloneNode(true);
    qs("input[type=search]", tools).placeholder = placeholder;
    wrap.before(tools);

    const search = qs("input", tools);

    const normalize = value => String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

    function filterRows() {
      const keyword = normalize(search.value.trim());
      const rows = qsa("tbody tr", table);
      let visible = 0;

      rows.forEach(row => {
        const text = normalize(row.textContent);
        const matches = !keyword || text.includes(keyword);
        row.hidden = !matches;
        if (matches && !row.querySelector('.empty-admin')) visible++;
      });

      tools.classList.toggle("has-results", Boolean(keyword));
      const counter = qs(".quick-search-count", tools);
      if (counter) counter.textContent = keyword ? `${visible} kết quả` : "";
    }

    const counter = document.createElement("span");
    counter.className = "quick-search-count";
    qs(".management-search-row", tools).appendChild(counter);

    search.addEventListener("input", filterRows);

    qs("[data-quick-all]", tools).addEventListener("click", () => {
      search.value = "";
      filterRows();
      search.focus();
    });

    qs("[data-quick-export]", tools).addEventListener("click", () => {
      exportVisibleTable(table, fileName);
    });

    filterRows();
  }

  // Xuất các dòng đang hiển thị của bảng ra file Excel.
  function exportVisibleTable(table, fileName) {
    const headers = qsa("thead th", table).map(th => th.textContent.trim());
    const rows = qsa("tbody tr", table)
      .filter(row => !row.hidden)
      .map(row => qsa("td", row).map(cell => cell.textContent.trim()));

    if (!rows.length) {
      alert("Không có dữ liệu đang hiển thị để xuất.");
      return;
    }

    exportRowsAsExcel(fileName, headers, rows);
  }

  // Tạo và tải về file Excel (.xls) từ tiêu đề cột và các dòng.
  function exportRowsAsExcel(fileName, headers, rows) {
    const escCell = value => String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");

    const table = `
      <table border="1">
        <thead>
          <tr>${headers.map(item => `<th>${escCell(item)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${rows.map(row => `
            <tr>${row.map(item => `<td>${escCell(item)}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>`;

    const html = `
      <html>
        <head><meta charset="UTF-8"></head>
        <body>${table}</body>
      </html>`;

    const blob = new Blob(["\ufeff", html], {
      type: "application/vnd.ms-excel;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${fileName}.xls`;
    link.click();

    URL.revokeObjectURL(url);
  }
// Dashboard
