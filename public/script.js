const $ = id => document.getElementById(id);

// A random ID kept in this browser, so you only see your own links.
let owner = localStorage.getItem("shrinkr-owner");
if (!owner) {
  owner = crypto.randomUUID();
  localStorage.setItem("shrinkr-owner", owner);
}

async function api(options = {}) {
  const response = await fetch("/api/links", {
    ...options,
    headers: { "Content-Type": "application/json", "x-owner": owner },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function setStatus(message, isError = false) {
  $("status").textContent = message;
  $("status").className = isError ? "error" : "";
}

async function loadLinks() {
  try {
    const links = await api();
    $("list").replaceChildren(...links.map(link => {
      const short = `${location.origin}/${link.code}`;
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = short;
      a.textContent = short;
      a.target = "_blank";
      const info = document.createElement("small");
      info.textContent = `${link.url} · ${link.clicks} clicks`;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "Copy";
      copy.onclick = async () => {
        await navigator.clipboard.writeText(short);
        copy.textContent = "Copied";
      };
      li.append(a, info, copy);
      return li;
    }));
  } catch (error) {
    setStatus(error.message, true);
  }
}

$("form").onsubmit = async event => {
  event.preventDefault();
  $("btn").disabled = true;
  setStatus("Shortening...");
  try {
    const { code } = await api({
      method: "POST",
      body: JSON.stringify({ url: $("url").value, code: $("code").value }),
    });
    setStatus(`Your short link: ${location.origin}/${code}`);
    $("form").reset();
    await loadLinks();
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    $("btn").disabled = false;
  }
};

$("refresh").onclick = loadLinks;
loadLinks();
