// Trang chủ: banner cho khách và danh sách khóa học nổi bật.
// Khởi tạo trang chủ: hiện banner khách và các khóa học nổi bật.
document.addEventListener("DOMContentLoaded",()=>{
  const box=qs("#coursePreview");
  if(!box)return;
  const data=getData();
  const me=currentUser();
  if(isGuestUser(me) && !qs("#guestHomeBanner")){
    box.insertAdjacentHTML("beforebegin",`
      <div class="guest-panel guest-home" id="guestHomeBanner">
        <span class="guest-panel-badge">Tài khoản Khách</span>
        <h3>Chào ${esc(me.name||"bạn")}, bạn chưa chọn khóa học nào</h3>
        <p>Hãy cập nhật hồ sơ và chọn khóa học đầu tiên để mở Khóa học của tôi, Lịch học, Thông báo và Xin nghỉ.</p>
        <div class="guest-panel-actions">
          <a class="btn primary small" href="khoa-hoc.html">Chọn khóa học →</a>
          <a class="btn small" href="thong-tin-hoc-vien.html">Cập nhật hồ sơ</a>
        </div>
      </div>`);
  }
  box.innerHTML=data.courses.filter(c=>c.active!==false).slice(0,4).map(c=>`
    <article class="home-course-card">
      <img src="${c.image}" alt="${esc(c.name)}">
      <div class="card-body">
        <span class="tag">${esc(c.language)}</span>
        <h3>${esc(c.name)}</h3>
        <p>${esc(c.desc)}</p>
        <div class="card-actions">
          <strong class="price">${money(c.price)}</strong>
          <a class="btn primary small" href="chi-tiet-khoa-hoc.html?id=${encodeURIComponent(c.id)}">Xem chi tiết →</a>
        </div>
      </div>
    </article>`).join("");
});
