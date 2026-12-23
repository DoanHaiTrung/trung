// Footer: dựng chân trang từ #site-footer-template.

// Dựng footer từ template.
function buildFooter() {
  const host = qs("#footer");
  const template = qs("#site-footer-template");
  if (!host || !template) return;
  host.replaceChildren(template.content.cloneNode(true));
}

// Dựng footer khi tải trang.
document.addEventListener("DOMContentLoaded", () => {
  buildFooter();
});
