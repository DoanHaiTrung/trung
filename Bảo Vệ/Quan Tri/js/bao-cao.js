// Báo cáo thống kê và biểu đồ trong trang quản trị.
  // Vẽ màn hình báo cáo với bộ lọc và biểu đồ.
  function renderReports(host) {
    const languages = [...new Set(data.courses.map(c => c.language).filter(Boolean))];
    const courseOptions = data.courses.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");

    host.innerHTML = panel(
      "Biểu đồ & báo cáo",
      `
      <div class="report-toolbar">
        <label>Loại biểu đồ
          <select id="reportChartType">
            <option value="pie" selected>Tròn</option>
            <option value="bar">Cột</option>
            <option value="line">Đường</option>
            <option value="area">Miền</option>
            <option value="donut">Vòng</option>
            <option value="radar">Radar</option>
          </select>
        </label>
        <label>Chỉ số
          <select id="reportMetric">
            <option value="languages" selected>Ngôn ngữ</option>
            <option value="students">Học viên</option>
            <option value="teachers">Giáo viên</option>
            <option value="courses">Khóa học</option>
            <option value="classes">Lớp học</option>
            <option value="enrollments">Đăng ký</option>
            <option value="attendance">Điểm danh</option>
            <option value="results">Kết quả test</option>
            <option value="revenue">Doanh thu</option>
          </select>
        </label>
        <label>Khoảng thời gian
          <select id="reportRange">
            <option value="all">Tất cả</option>
            <option value="7">7 ngày</option>
            <option value="30" selected>30 ngày</option>
            <option value="90">90 ngày</option>
            <option value="365">365 ngày</option>
          </select>
        </label>
        <label>Ngôn ngữ
          <select id="reportLanguage">
            <option value="">Tất cả</option>
            ${languages.map(v => `<option>${esc(v)}</option>`).join("")}
          </select>
        </label>
        <label>Khóa học
          <select id="reportCourse">
            <option value="">Tất cả</option>${courseOptions}
          </select>
        </label>
        <label>Hình thức
          <select id="reportFormat">
            <option value="">Tất cả</option>
            <option>Online</option><option>Offline</option><option>Hybrid</option>
          </select>
        </label>
      </div>

      <div class="report-summary" id="reportSummary"></div>
      <div class="report-visual-layout">
        <div class="report-chart-wrap" id="reportChart"></div>
        <aside class="report-legend" id="reportLegend" aria-label="Chú thích biểu đồ"></aside>
      </div>`
    );

    ["#reportChartType","#reportMetric","#reportRange","#reportLanguage","#reportCourse","#reportFormat"].forEach(sel => {
      qs(sel, host)?.addEventListener("change", renderChart);
    });

    renderChart();

    function renderChart() {
      const type = qs("#reportChartType", host).value;
      const metric = qs("#reportMetric", host).value;
      const range = qs("#reportRange", host).value;
      const language = qs("#reportLanguage", host).value;
      const courseId = qs("#reportCourse", host).value;
      const format = qs("#reportFormat", host).value;
      const points = buildReportPoints(metric, range, language, courseId, format);
      const total = points.reduce((sum, p) => sum + Number(p.value || 0), 0);
      const max = Math.max(1, ...points.map(p => Number(p.value || 0)));

      qs("#reportSummary", host).innerHTML = [
        [points.length, "Mốc dữ liệu"],
        [total.toLocaleString("vi-VN"), metric === "revenue" ? "Tổng doanh thu" : "Tổng giá trị"],
        [max.toLocaleString("vi-VN"), "Giá trị cao nhất"],
        [typeLabel(type), "Kiểu biểu đồ"]
      ].map(item => `<div class="report"><b>${item[0]}</b><span>${item[1]}</span></div>`).join("");

      qs("#reportChart", host).innerHTML = renderChartMarkup(type, points, max);
      qs("#reportLegend", host).innerHTML = renderLegend(points, total);
    }

    function typeLabel(type) {
      return ({bar:"Cột",line:"Đường",area:"Miền",pie:"Tròn",donut:"Vòng",radar:"Radar"})[type] || "Cột";
    }
  }

  // Tạo danh sách điểm dữ liệu cho biểu đồ theo chỉ số và bộ lọc.
  function buildReportPoints(metric, range, language, courseId, format) {
    const cutoff = range === "all" ? null : Date.now() - Number(range) * 86400000;
    const courses = data.courses.filter(c => c.active !== false && (!language || c.language === language) && (!courseId || c.id === courseId) && (!format || c.format === format));
    const courseIds = new Set(courses.map(c => c.id));
    const groups = new Map();
    const add = (label, value) => groups.set(label, (groups.get(label) || 0) + value);

    if (metric === "languages") {
      courses.forEach(course => add(course.language || "Khác", 1));
      return [...groups.entries()].map(([label, value]) => ({ label, value }));
    }

    if (["students","teachers","courses","classes"].includes(metric)) {
      if (metric === "courses") return courses.map(c => ({label:c.name, value:1}));
      if (metric === "teachers") return data.teachers.map(t => ({label:t.name, value:1}));
      if (metric === "classes") return data.classes.filter(c => courseIds.has(c.courseId)).map(c => ({label:c.name, value:1}));
      return data.students.map(s => ({label:s.name, value:1}));
    }

    const validDate = value => {
      if (!cutoff) return true;
      const d = new Date(value || 0).getTime();
      return Number.isFinite(d) && d >= cutoff;
    };

    if (metric === "enrollments") {
      data.enrollments.filter(e => courseIds.has(e.courseId) && validDate(e.registeredAt)).forEach(e => add(courseById(e.courseId)?.name || "Khác", 1));
    } else if (metric === "attendance") {
      data.attendance.filter(a => {
        const c = classById(a.classId); return c && courseIds.has(c.courseId) && validDate(a.date);
      }).forEach(a => add(courseById(classById(a.classId)?.courseId)?.name || "Khác", 1));
    } else if (metric === "results") {
      data.testResults.filter(r => validDate(r.createdAt)).forEach(r => add(data.tests.find(t => t.id === r.testId)?.title || "Test", 1));
    } else if (metric === "revenue") {
      data.enrollments.filter(e => courseIds.has(e.courseId) && validDate(e.registeredAt)).forEach(e => add(courseById(e.courseId)?.name || "Khác", courseById(e.courseId)?.price || 0));
    }

    const result = [...groups.entries()].map(([label,value]) => ({label,value}));
    return result.length ? result : courses.slice(0, 6).map(c => ({label:c.name, value:0}));
  }

  // Tạo HTML biểu đồ từ các điểm dữ liệu.
  function renderChartMarkup(type, points, max) {
    const values = points.map(p => Number(p.value || 0));
    if (!points.length) return `<div class="empty-admin">Không có dữ liệu phù hợp với bộ lọc.</div>`;

    if (type === "pie" || type === "donut") {
      const actualTotal = values.reduce((a,b)=>a+b,0);
      const chartValues = actualTotal ? values : values.map(() => 1);
      const total = Math.max(1, chartValues.reduce((a,b)=>a+b,0));
      let cursor = 0;
      const stops = chartValues.map((value, i) => {
        const start = cursor / total * 360; cursor += value;
        return `${chartColor(i)} ${start}deg ${cursor/total*360}deg`;
      }).join(",");
      return `<div class="pie-chart ${type === "donut" ? "donut" : ""}" role="img" aria-label="Biểu đồ phân bổ dữ liệu" style="background:conic-gradient(${stops})"><div class="pie-hole"><b>${actualTotal.toLocaleString("vi-VN")}</b><small>Tổng</small></div></div>`;
    }

    if (type === "line" || type === "area") {
      const w=900,h=300,pad=28, step=points.length>1?(w-pad*2)/(points.length-1):w/2;
      const coords=values.map((v,i)=>[pad+i*step,h-pad-(v/max)*(h-pad*2)]);
      const poly=coords.map(c=>c.join(",")).join(" ");
      const area=type === "area" ? `${pad},${h-pad} ${poly} ${pad+(points.length-1)*step},${h-pad}` : "";
      return `<svg class="svg-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line x1="${pad}" y1="${h-pad}" x2="${w-pad}" y2="${h-pad}" class="axis"/><polyline points="${poly}" class="${type}-shape" fill="${type === "area" ? "currentColor" : "none"}"/><polyline points="${poly}" class="line-shape"/>${coords.map((c,i)=>`<circle cx="${c[0]}" cy="${c[1]}" r="4"/>`).join("")}</svg>`;
    }

    if (type === "radar") {
      const n=Math.min(values.length,8), cx=50, cy=50, r=38;
      const pts=Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*2*Math.PI/n; const rr=(values[i]/max)*r; return `${cx+Math.cos(a)*rr},${cy+Math.sin(a)*rr}`;}).join(" ");
      const grid=[1,.75,.5,.25].map(k=>Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return `${cx+Math.cos(a)*r*k},${cy+Math.sin(a)*r*k}`;}).join(" "));
      return `<svg class="radar-chart" viewBox="0 0 100 100" role="img" aria-label="Biểu đồ radar">${grid.map(p=>`<polygon points="${p}" class="radar-grid"/>`).join("")}<polygon points="${pts}" class="radar-shape"/></svg>`;
    }

    return `<div class="bar-chart rich-bars">${points.map((p,i)=>`<div class="bar-item"><span class="bar-value">${Number(p.value||0).toLocaleString("vi-VN")}</span><div class="bar" style="height:${Math.max(8,(Number(p.value||0)/max)*220)}px"></div><span class="bar-label">${esc(p.label)}</span></div>`).join("")}</div>`;
  }

  // Tạo chú thích có màu, số lượng và tỷ lệ của từng thành phần.
  function renderLegend(points, total) {
    return points.map((point, index) => {
      const value = Number(point.value || 0);
      const percent = total ? Math.round(value / total * 100) : 0;
      return `
        <div class="legend-item">
          <i style="background:${chartColor(index)}"></i>
          <span class="legend-label">${esc(point.label)}</span>
          <b>${value.toLocaleString("vi-VN")}</b>
          <small>${percent}%</small>
        </div>`;
    }).join("") || `<div class="empty-admin">Chưa có dữ liệu.</div>`;
  }

  // Giữ màu ổn định giữa các lát biểu đồ và phần chú thích.
  function chartColor(index) {
    return `hsl(${190 + (index * 37) % 150} 65% ${45 + (index % 3) * 8}%)`;
  }

  // MODAL
