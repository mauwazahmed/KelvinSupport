const { CATEGORIES, PRIORITIES, DEFAULT_POLICY, decide, classify, replyFor } = window.Policy;
const data = window.INBOX_DATA;
let policy = JSON.parse(localStorage.getItem("kelvin-policy") || "null") || structuredClone(DEFAULT_POLICY);
let selectedId = data.inbox[0].id;
let activeFilter = "All messages";
let docs = JSON.parse(localStorage.getItem("kelvin-docs") || "{}");

const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const result = msg => ({...msg, ...decide(msg, policy), reply: replyFor(msg, data.tickets)});
const allResults = () => data.inbox.map(result);

function render() {
  renderStats(); renderPolicy(); renderRows(); renderDetail(); renderDocs();
}
function renderStats() {
  const rows = allResults();
  const auto = rows.filter(x => x.mode === "Auto-send eligible").length;
  document.querySelector("#stat-total").textContent = rows.length;
  document.querySelector("#stat-auto").textContent = auto;
  document.querySelector("#stat-review").textContent = rows.length - auto;
  document.querySelector("#auto-count").textContent = `${auto} eligible`;
}
function renderPolicy() {
  const head = `<div class="matrix-row matrix-head"><span>Category</span>${PRIORITIES.map(p=>`<span>${p}</span>`).join("")}</div>`;
  const body = CATEGORIES.map(cat => `<div class="matrix-row"><div class="category-name">${esc(cat)}${["Safety","Warranty & documents","Complaints","Billing & vendor","Cancellation"].includes(cat)?'<small>Protected review</small>':''}</div>${PRIORITIES.map(p=>`<label class="switch-cell" title="${esc(cat)} · ${p}"><input type="checkbox" data-cat="${esc(cat)}" data-priority="${p}" ${policy[cat]?.[p]?'checked':''}><span class="switch"></span></label>`).join("")}</div>`).join("");
  document.querySelector("#policy-matrix").innerHTML = head + body;
  document.querySelectorAll("#policy-matrix input").forEach(input => input.onchange = () => {
    policy[input.dataset.cat][input.dataset.priority] = input.checked;
    localStorage.setItem("kelvin-policy", JSON.stringify(policy)); render();
  });
}
function renderRows() {
  const rows = allResults().filter(x => activeFilter === "All messages" || (activeFilter === "Needs review" ? x.mode === "Human review" : x.category === activeFilter));
  document.querySelector("#message-list").innerHTML = rows.map(x => `<button class="message-row ${selectedId===x.id?'selected':''}" data-id="${x.id}"><span class="msg-top"><b>${esc(x.subject)}</b><span class="priority ${x.priority}">${x.priority}</span></span><span class="msg-snippet">${esc(x.body)}</span><span class="msg-bottom"><span>${esc(x.category)}</span><span class="decision ${x.mode==='Auto-send eligible'?'ready':''}">${x.mode==='Auto-send eligible'?'Ready to send':'Review'}</span></span></button>`).join("") || `<div class="empty">No messages in this view.</div>`;
  document.querySelectorAll(".message-row").forEach(b => b.onclick = () => { selectedId=b.dataset.id; renderRows(); renderDetail(); });
}
function renderDetail() {
  const x = result(data.inbox.find(m => m.id === selectedId) || data.inbox[0]);
  document.querySelector("#detail-subject").textContent = x.subject;
  document.querySelector("#detail-meta").innerHTML = `<span>${esc(x.id)} · ${new Date(x.received).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</span><span class="priority ${x.priority}">${x.priority} priority</span><span class="tag">${esc(x.category)}</span>`;
  document.querySelector("#detail-body").textContent = x.body;
  document.querySelector("#decision-banner").className = `decision-banner ${x.mode==='Auto-send eligible'?'banner-ready':'banner-review'}`;
  document.querySelector("#decision-title").textContent = x.mode;
  document.querySelector("#decision-reason").textContent = x.reason;
  document.querySelector("#reply-text").textContent = x.reply;
  document.querySelector("#send-demo").disabled = x.mode !== "Auto-send eligible";
  document.querySelector("#send-demo").textContent = x.mode === "Auto-send eligible" ? "Simulate send" : "Review required";
  document.querySelector("#send-demo").onclick = () => alert("Demo only — no email was sent.");
  document.querySelector("#copy-reply").onclick = async () => { await navigator.clipboard?.writeText(x.reply); document.querySelector("#copy-reply").textContent="Copied"; setTimeout(()=>document.querySelector("#copy-reply").textContent="Copy draft",1000); };
}
function renderDocs() {
  const cat = document.querySelector("#doc-category").value;
  document.querySelector("#doc-list").innerHTML = (docs[cat]||[]).map((d,i)=>`<div class="doc-pill">📄 ${esc(d.name)} <button data-i="${i}" aria-label="Remove ${esc(d.name)}">×</button></div>`).join("") || `<span class="muted">No reference files added for this category.</span>`;
}

document.querySelector("#filter").onchange = e => { activeFilter=e.target.value; renderRows(); };
document.querySelector("#doc-category").innerHTML = CATEGORIES.map(c=>`<option>${esc(c)}</option>`).join("");
document.querySelector("#doc-upload").onchange = e => {
  const cat=document.querySelector("#doc-category").value;
  docs[cat]=[...(docs[cat]||[]),...Array.from(e.target.files).map(f=>({name:f.name}))];
  localStorage.setItem("kelvin-docs",JSON.stringify(docs)); e.target.value=""; renderDocs();
};
document.querySelector("#doc-list").onclick = e => { const i=e.target.dataset.i; if(i===undefined)return; const cat=document.querySelector("#doc-category").value; docs[cat].splice(Number(i),1); localStorage.setItem("kelvin-docs",JSON.stringify(docs)); renderDocs(); };
document.querySelector("#doc-category").onchange=renderDocs;
document.querySelector("#reset-policy").onclick=()=>{policy=structuredClone(DEFAULT_POLICY);localStorage.removeItem("kelvin-policy");render();};
document.querySelector("#download-batch").onclick=()=>{
  const batch=allResults().map(({id,received,subject,body,category,priority,mode,reason,reply})=>({id,received,subject,body,category,priority,decision:mode,reason,suggested_reply:reply}));
  const url=URL.createObjectURL(new Blob([JSON.stringify(batch,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="kelvin-inbox-replies.json";a.click();URL.revokeObjectURL(url);
};
document.querySelectorAll("[data-demo-action]").forEach(b=>b.onclick=()=>alert(`${b.dataset.demoAction} is a demo control. Connect the client system to enable it.`));
render();
