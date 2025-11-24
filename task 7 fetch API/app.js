// app.js — FetchPro: improved UX and hero stats
const API = "https://jsonplaceholder.typicode.com/users";

const output = document.getElementById("output");
const statusBar = document.getElementById("statusBar");
const msg = document.getElementById("msg");
const loadBtn = document.getElementById("load");
const reloadBtn = document.getElementById("reload");
const clearBtn = document.getElementById("clear");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const countEl = document.getElementById("count");

let usersCache = [];
let displayed = [];

function setStatus(text){ statusBar.innerHTML = text; }
function showMessage(text, isError=false){ msg.textContent = text; msg.style.color = isError ? "#ffb4b4" : ""; }

function avatarFor(id){ return `https://i.pravatar.cc/150?img=${(id % 70) + 1}`; }
function coverFor(id){ return `https://picsum.photos/seed/user${id}/1200/600`; }

function formatAddress(a){ if(!a) return ""; return [a.suite, a.street, a.city, a.zipcode].filter(Boolean).join(", "); }
function escapeHtml(s){ if(!s) return ""; return s.replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }

function makeCard(user){
  const el = document.createElement("article");
  el.className = "card";

  const cover = document.createElement("img");
  cover.className = "cover";
  cover.src = coverFor(user.id);
  cover.alt = "";

  const content = document.createElement("div");
  content.className = "content";

  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.src = avatarFor(user.id);
  avatar.alt = `${user.name} avatar`;

  const info = document.createElement("div");
  info.className = "info";
  info.innerHTML = `
    <div class="name">${escapeHtml(user.name)}</div>
    <div class="meta">${escapeHtml(user.email)} · <span style="color:var(--muted)">${escapeHtml(user.phone || "")}</span></div>
    <div class="address">${escapeHtml(formatAddress(user.address))}</div>
    <div class="company">${escapeHtml(user.company?.name || "—")}</div>
  `;

  content.appendChild(avatar);
  content.appendChild(info);

  const foot = document.createElement("div");
  foot.className = "card-footer";

  const left = document.createElement("div");
  left.textContent = `ID • ${user.id}`;
  left.style.color = "var(--muted)";

  const right = document.createElement("div");
  const mapBtn = document.createElement("button");
  mapBtn.className = "action";
  mapBtn.textContent = "Map";
  mapBtn.addEventListener("click", () => {
    const lat = user.address?.geo?.lat || 0;
    const lng = user.address?.geo?.lng || 0;
    window.open(`https://www.google.com/maps?q=${encodeURIComponent(lat + ',' + lng)}`, "_blank");
  });

  const viewBtn = document.createElement("button");
  viewBtn.className = "action";
  viewBtn.textContent = "Details";
  viewBtn.addEventListener("click", () => {
    const detail = `Name: ${user.name}\nEmail: ${user.email}\nPhone: ${user.phone}\nAddress: ${formatAddress(user.address)}\nCompany: ${user.company?.name}`;
    alert(detail);
  });

  right.appendChild(mapBtn);
  right.appendChild(viewBtn);
  foot.appendChild(left);
  foot.appendChild(right);

  el.appendChild(cover);
  el.appendChild(content);
  el.appendChild(foot);

  return el;
}

function render(list){
  output.innerHTML = "";
  if(!list || list.length === 0){
    output.innerHTML = `<div style="color:var(--muted);padding:20px;border-radius:12px">No users to display.</div>`;
    updateCount(0);
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach(u => frag.appendChild(makeCard(u)));
  output.appendChild(frag);
  updateCount(list.length);
}

function updateCount(n){
  const c = document.getElementById("count");
  if(c) c.textContent = n;
}

async function fetchUsers(){
  output.innerHTML = ""; setStatus("Loading users..."); showMessage("");
  try{
    const res = await fetch(API, {cache:"no-store"});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if(!Array.isArray(data)) throw new Error("Unexpected response");
    usersCache = data;
    applyFilters();
    setStatus(`Loaded ${data.length} users • Showing ${displayed.length}`);
  } catch(err){
    console.error(err);
    if(err instanceof TypeError && !navigator.onLine){
      showMessage("Network offline — please check connection.", true);
    } else {
      showMessage("Failed to fetch: " + err.message, true);
    }
    setStatus("Error");
  }
}

function applyFilters(){
  const q = (searchInput.value || "").trim().toLowerCase();
  let list = usersCache.slice();
  if(q){
    list = list.filter(u => (`${u.name} ${u.email} ${u.address?.city || ''}`).toLowerCase().includes(q));
  }
  const s = sortSelect.value;
  if(s === "name-asc") list.sort((a,b)=>a.name.localeCompare(b.name));
  else if(s === "name-desc") list.sort((a,b)=>b.name.localeCompare(a.name));
  else if(s === "city-asc") list.sort((a,b)=> (a.address?.city||'').localeCompare(b.address?.city||''));
  displayed = list;
  render(displayed);
}

function debounce(fn, d=200){ let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a), d) } }

loadBtn.addEventListener("click", fetchUsers);
reloadBtn.addEventListener("click", fetchUsers);
clearBtn.addEventListener("click", ()=>{ usersCache=[]; displayed=[]; output.innerHTML=''; showMessage('Cleared'); setStatus('Cleared'); updateCount(0); });

searchInput.addEventListener("input", debounce(()=> applyFilters()));
sortSelect.addEventListener("change", applyFilters);

// ready
setStatus("Ready — click Load users");
