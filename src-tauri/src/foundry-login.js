function (access, expectedOrigin) {
  "use strict";
  // A native check precedes eval; check the current document again in case of navigation.
  const allowed = () => window.top === window && location.origin === expectedOrigin
    && location.pathname === "/join" && !location.search && !location.hash;
  if (!allowed()) return;
  let timer;
  const deadline = Date.now() + 15000;
  const stop = () => { if (timer !== undefined) clearInterval(timer); access = null; };
  const visible = element => element.getClientRects().length > 0;
  const enabled = element => !element.disabled && !element.matches(":disabled") && visible(element);
  function attempt() {
    if (!access || !allowed() || Date.now() >= deadline) { stop(); return; }
    // Never target arbitrary inputs or the Foundry administrator/setup password.
    const candidates = Array.from(document.forms).map(form => {
      const users = form.querySelectorAll('select[name="userid"], select[name="user"]');
      const passwords = form.querySelectorAll('input[name="password"][type="password"]');
      return users.length === 1 && passwords.length === 1
        ? {form, user: users[0], password: passwords[0]} : null;
    }).filter(Boolean);
    if (candidates.length !== 1) return;
    const {form, user, password} = candidates[0];
    if (!enabled(user) || !enabled(password) || password.readOnly) return;
    // Do not interrupt a person already typing or overwrite their password.
    if (password.value || document.activeElement === user || document.activeElement === password) { stop(); return; }
    const matches = Array.from(user.options).filter(option => option.value && !option.disabled
      && !option.matches(":disabled")
      && (option.value === access.identifier || option.textContent.trim() === access.identifier));
    if (matches.length !== 1) return;
    const explicit = Array.from(form.querySelectorAll('button[data-action="join"], button[name="action"][value="join"], input[type="submit"][name="action"][value="join"]')).filter(visible);
    const submit = explicit.length ? explicit : Array.from(form.querySelectorAll('button[type="submit"], button:not([type]), input[type="submit"]')).filter(visible);
    if (submit.length !== 1) return;
    const button = submit[0];
    const action = new URL(button.getAttribute("formaction") || form.getAttribute("action") || location.href, location.href);
    if (action.origin !== expectedOrigin || action.pathname !== "/join" || action.search || action.hash
      || action.username || action.password) { stop(); return; }
    const method = (button.getAttribute("formmethod") || form.method || "get").toLowerCase();
    // Never allow native GET submission (password in URL). For JS-handled forms,
    // permit Foundry's own event handlers, while cancelling browser default submit.
    const preventUnsafeSubmit = event => event.preventDefault();
    const {identifier, key} = access;
    stop(); // one attempt only, even when Foundry rejects the credentials
    if (!allowed() || !identifier) return;
    user.value = matches[0].value;
    user.dispatchEvent(new Event("input", {bubbles:true}));
    user.dispatchEvent(new Event("change", {bubbles:true}));
    if (!allowed() || password.form !== form || user.form !== form || !enabled(password)) return;
    password.value = key;
    password.dispatchEvent(new Event("input", {bubbles:true}));
    password.dispatchEvent(new Event("change", {bubbles:true}));
    if (allowed() && enabled(button) && button.form === form) {
      if (method !== "post") form.addEventListener("submit", preventUnsafeSubmit);
      try { button.click(); }
      finally { if (method !== "post") form.removeEventListener("submit", preventUnsafeSubmit); }
    }
  }
  timer = setInterval(attempt, 200);
  window.addEventListener("pagehide", stop, {once:true});
  attempt();
}
