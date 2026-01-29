function qs(sel){ return document.querySelector(sel); }

async function postJSON(url, data){
  const res = await fetch(url, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(data)
  });
  const txt = await res.text();
  let json = null;
  try{ json = JSON.parse(txt); }catch(e){}
  if(!res.ok){
    const msg = (json && json.error) ? json.error : (txt || "Request failed");
    throw new Error(msg);
  }
  return json;
}

function setStatus(msg, kind){
  const el = qs("#status");
  if(!el) return;
  el.textContent = msg || "";
  el.dataset.kind = kind || "";
}

function setDisabled(disabled){
  const btn = qs("button[type=submit]");
  if(btn) btn.disabled = disabled;
}

document.addEventListener("DOMContentLoaded", () => {
  const form = qs("#leadForm");
  if(!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus("", "");
    setDisabled(true);

    const email = qs("#email").value.trim();
    const role = qs("#role").value;
    const first = qs("#first").value.trim();

    try{
      const json = await postJSON("/api/lead", { email, role, first });
      if(json && json.redirect){
        window.location.href = json.redirect;
        return;
      }
      setStatus("Saved. Redirect did not return.", "error");
    }catch(err){
      setStatus(err.message, "error");
      setDisabled(false);
      return;
    }
  });
});
