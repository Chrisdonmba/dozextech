/* Behaviour only: menu, theme, dialogs, filtering, delete, image previews, validation.
   All page design lives in the HTML files and css/style.css. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 2600); };
const flash = t => sessionStorage.setItem("ns_msg", t);

/* Sidebar menu and theme */
document.documentElement.dataset.theme = localStorage.getItem("ns_theme") || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
$("#menu").onclick = () => document.body.classList.add("nav-open");
$("#scrim").onclick = () => document.body.classList.remove("nav-open");
$("#theme").onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark"; localStorage.setItem("ns_theme", r.dataset.theme); };
const msg = sessionStorage.getItem("ns_msg"); if (msg) { sessionStorage.removeItem("ns_msg"); setTimeout(() => toast(msg), 100); }

/* Shared delete dialog: remembers which row, removes it on confirm */
let pending = null;
function askDelete(row, text, done) { pending = { row, done }; $("#dmsg").textContent = text; $("#dlg").showModal(); }
if ($("#dlg")) {
  $("#dno").onclick = () => $("#dlg").close();
  $("#dyes").onclick = () => { pending.row.remove(); $("#dlg").close(); toast("Deleted"); pending.done && pending.done(); };
}

/* Products page: search, category filter, delete, edit hand-off */
// if ($("#cf")) {
//   const rows = $$("#tb tbody tr"), q = $("#q"), cf = $("#cf");
//   q.value = new URLSearchParams(location.search).get("q") || "";
//   const filter = () => {
//     let n = 0;
//     rows.forEach(r => {
//       const hit = (!cf.value || r.dataset.cat === cf.value) && (r.dataset.name + r.dataset.sku + r.dataset.brand).toLowerCase().includes(q.value.toLowerCase());
//       r.hidden = !hit; if (hit) n++;
//     });
//     $("#empty").hidden = n > 0; $("#tb").hidden = n === 0;
//   };
//   q.oninput = filter; cf.onchange = filter; filter();
//   $("#tb").onclick = e => {
//     const row = e.target.closest("tr"); if (!row) return;
//     if (e.target.closest("[data-edit]")) sessionStorage.setItem("ns_edit", JSON.stringify(row.dataset));
//     if (e.target.closest("[data-delete]")) askDelete(row, row.dataset.name + " will be removed from the catalogue.", filter);
//   };
// }

/* Add / edit item page */
// if ($("#fm")) {
//   const isService = () => { const o = $("#c").selectedOptions[0]; return o && o.hasAttribute("data-service"); };
//   let imgs = [];
//   const edit = location.hash === "#edit" && JSON.parse(sessionStorage.getItem("ns_edit") || "null");
//   if (edit) {
//     $("#title").textContent = "Edit item"; $("#sub").textContent = "Update the details for " + edit.name; $("#save").textContent = "Save changes";
//     $("#n").value = edit.name; $("#s").value = edit.sku; $("#b").value = edit.brand; $("#st").value = edit.stock;
//     $("#p").value = edit.price; $("#ds").value = edit.desc;
//     [...$("#c").options].forEach(o => { if (o.textContent === edit.cat) o.selected = true; });
//     $("#imgbox").querySelector(".lbl small").textContent = "Optional when editing. Upload new photos to replace the old ones.";
//   }
//   const hint = () => { $("#sthint").textContent = isService() ? "not needed for services" : "products only"; };
//   $("#c").onchange = hint; hint();
//   const draw = () => {
//     $("#pv").innerHTML = "";
//     imgs.forEach((src, i) => {
//       const n = $("#pv-tpl").content.cloneNode(true);
//       n.querySelector("img").src = src; n.querySelector("button").onclick = () => { imgs.splice(i, 1); draw(); };
//       $("#pv").appendChild(n);
//     });
//   };
//   $("#files").onchange = e => {
//     const files = [...e.target.files].filter(f => f.type.startsWith("image/")), room = 4 - imgs.length;
//     if (files.length > room) toast("Only 4 images are allowed");
//     files.slice(0, room).forEach(f => { const r = new FileReader(); r.onload = () => { imgs.push(r.result); draw(); $("#imgbox").classList.remove("bad"); }; r.readAsDataURL(f); });
//     e.target.value = "";
//   };
//   $("#fm").onsubmit = e => {
//     e.preventDefault();
//     let first = null;
//     $$("#fm [data-f]").forEach(box => {
//       const f = box.querySelector("[required]");
//       const bad = box.id === "imgbox" ? !edit && imgs.length < 3 : box.id === "stockbox" ? !isService() && (f.value === "" || +f.value < 0) : f && !f.value.trim();
//       box.classList.toggle("bad", !!bad); if (bad && !first) first = box;
//     });
//     if (first) { first.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
//     flash(edit ? "Changes saved" : "Item added"); location.href = "products.html";
//   };
// }

/* Categories page: add, edit, delete rows */
// if ($("#cfm")) {
//   let editRow = null;
//   const form = $("#cfm"), body = $("#ctb tbody");
//   const fill = (row, name, type, desc) => {
//     Object.assign(row.dataset, { name, type, desc });
//     row.querySelector("b").textContent = name; row.querySelector("small").textContent = desc;
//     const t = row.querySelector(".tag"); t.textContent = type; t.className = "tag" + (type === "Service" ? " svc" : "");
//   };
//   const reset = () => { editRow = null; form.reset(); $("#ftitle").textContent = "Add category"; $("#csave").textContent = "Add category"; $("#ccancel").hidden = true; $("[data-f]").classList.remove("bad"); };
//   form.onsubmit = e => {
//     e.preventDefault();
//     const name = $("#cn").value.trim();
//     const dup = $$("#ctb tbody tr").some(r => r !== editRow && r.dataset.name.toLowerCase() === name.toLowerCase());
//     $("#cerr").textContent = dup ? "A category with this name already exists." : "Enter a category name.";
//     $("[data-f]").classList.toggle("bad", !name || dup);
//     if (!name || dup) return;
//     if (editRow) fill(editRow, name, $("#ct").value, $("#cd").value.trim());
//     else { const r = $("#row-tpl").content.firstElementChild.cloneNode(true); r.dataset.items = 0; fill(r, name, $("#ct").value, $("#cd").value.trim()); body.appendChild(r); }
//     toast(editRow ? "Category saved" : "Category added"); reset();
//   };
//   $("#ccancel").onclick = reset;
//   $("#ctb").onclick = e => {
//     const row = e.target.closest("tr"); if (!row) return;
//     if (e.target.closest("[data-edit]")) {
//       editRow = row; $("#cn").value = row.dataset.name; $("#ct").value = row.dataset.type; $("#cd").value = row.dataset.desc || "";
//       $("#ftitle").textContent = "Edit category"; $("#csave").textContent = "Save changes"; $("#ccancel").hidden = false; $("#cn").focus();
//     }
//     if (e.target.closest("[data-delete]")) {
//       if (+row.dataset.items > 0) toast(row.dataset.name + " still has items. Move them to another category first.");
//       else askDelete(row, row.dataset.name + " will be removed.");
//     }
//   };
// }



const selectedCategory = document.getElementById("cf").value;

const filteredProducts = products.filter(product => {
    const categoryId = product.category?._id || product.category;

    return !selectedCategory ||
        String(categoryId) === selectedCategory;
});
