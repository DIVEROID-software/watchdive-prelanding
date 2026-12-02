(() => {
  const form = document.getElementById("question-form");
  const messages = JSON.parse(form.dataset.messages || "{}");
  const message = english => messages[english] || english;
  const field = document.getElementById("public-question");
  const posts = document.getElementById("public-questions");
  const status = document.getElementById("post-status");
  const listStatus = document.getElementById("list-status");
  const more = document.getElementById("more-questions");
  const endpoint = "/prelaunch-preview/discussions";
  const displayed = new Set();
  let cursor = null;
  let attempt;
  function display(post, newest) {
    if (displayed.has(post.id)) return;
    displayed.add(post.id);
    const item = document.createElement("li");
    item.className = "py-3";
    item.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere";
    const time = document.createElement("time");
    const date = new Date(Number(post.id.split("-")[0]));
    time.dateTime = date.toISOString();
    time.textContent = date.toLocaleDateString(document.documentElement.lang);
    time.className = "block text-xs text-zinc-500";
    item.append(time, document.createTextNode(post.question));
    if (newest) posts.prepend(item);
    else posts.append(item);
  }
  async function load() {
    more.disabled = true;
    try {
      const response = await fetch(endpoint + (cursor ? "?before=" + cursor : ""), {headers:{accept:"application/json"}, cache:"no-store"});
      if (!response.ok) throw Error();
      const data = await response.json();
      data.posts.forEach(post => display(post, false));
      cursor = data.next;
      more.hidden = !cursor;
      more.textContent = message("Load more questions");
      listStatus.textContent = displayed.size ? "" : message("No public questions yet.");
    } catch {
      listStatus.textContent = message("Questions could not be loaded.");
      more.textContent = message("Try again");
      more.hidden = false;
    } finally { more.disabled = false; }
  }
  more.addEventListener("click", load);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button");
    const question = field.value.trim();
    if (button.disabled) return;
    if (!question) {status.textContent = message("Enter your question."); field.focus(); return;}
    if (!attempt || attempt.question !== question) attempt = {id:crypto.randomUUID(),question};
    button.disabled = true;
    field.readOnly = true;
    status.textContent = message("Posting…");
    try {
      const response = await fetch(endpoint, {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(attempt)});
      if (response.status === 429) {status.textContent = message("Please wait 30 seconds before posting another question.");return;}
      if (!response.ok) throw Error();
      display(await response.json(), true);
      attempt = null;
      field.value = "";
      listStatus.textContent = "";
      status.textContent = message("Your question is public.");
    } catch {status.textContent = message("We could not confirm your post. Please try again.");}
    finally {button.disabled = false; field.readOnly = false;}
  });
  load();
})();
