// Loaded by the share pages that api/v/[slug].ts renders: follows the
// page's own link, so the page needs no inline script.
const link = document.getElementById("go");
if (link?.href) location.replace(link.href);
