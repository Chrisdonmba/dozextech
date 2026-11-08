/* Login behaviour only: theme, show/hide password, validation, redirect.
   This is a front-end demo. Connect the form to your server to check real credentials. */
const $ = s => document.querySelector(s);
document.documentElement.dataset.theme = localStorage.getItem("ns_theme") || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
$("#theme").onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark"; localStorage.setItem("ns_theme", r.dataset.theme); };

// $("#pwt").onclick = () => {
//   const show = $("#pw").type === "password";
//   $("#pw").type = show ? "text" : "password";
//   $("#pwt").textContent = show ? "Hide" : "Show";
//   $("#pwt").setAttribute("aria-pressed", show); $("#pwt").setAttribute("aria-label", show ? "Hide password" : "Show password");
// };

$("#forgot").onclick = e => { e.preventDefault(); const t = $("#toast"); t.textContent = "Contact your system administrator to reset your password."; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 3000); };
$("#lf").onsubmit = e => {
  e.preventDefault();
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("#email").value.trim()), okPw = $("#pw").value.length > 0;
  $("#email").closest(".field").classList.toggle("bad", !okEmail);
  $("#pw").closest(".field").classList.toggle("bad", !okPw);
  if (!okEmail) return $("#email").focus();
  if (!okPw) return $("#pw").focus();
  location.href = "index.html";
};
