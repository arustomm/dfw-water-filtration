(function () {
  var cfg = window.SITE_CONFIG || {};
  document.querySelectorAll("[data-phone-link]").forEach(function (el) {
    if (cfg.phoneTel) el.setAttribute("href", "tel:" + cfg.phoneTel);
  });
  document.querySelectorAll("[data-phone-text]").forEach(function (el) {
    if (cfg.phoneDisplay) el.textContent = cfg.phoneDisplay;
  });
  var form = document.getElementById("lead-form");
  if (!form) return;
  var statusEl = document.getElementById("form-status");
  var btn = form.querySelector("button[type='submit']");
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    statusEl.className = "form-status";
    statusEl.textContent = "";
    btn.disabled = true;
    var origText = btn.textContent;
    btn.textContent = "Sending...";
    var payload = {
      name: form.name.value, phone: form.phone.value, city: form.city.value,
      service: form.service.value, details: form.details.value, pageUrl: window.location.href
    };
    try {
      var res = await fetch(cfg.leadEndpoint || "/api/lead", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      var data = await res.json();
      if (res.ok && data.ok) {
        statusEl.className = "form-status ok";
        statusEl.textContent = "Request received! An independent local pro serving " + (payload.city || "your area") + " will reach out shortly. For immediate help, call " + (cfg.phoneDisplay || "(972) 927-0649") + ".";
        form.reset();
      } else { throw new Error(data.error || "Submission failed"); }
    } catch (err) {
      statusEl.className = "form-status err";
      statusEl.textContent = "Online form relay is not connected yet — please call or text directly at (" + (cfg.phoneDisplay || "(972) 927-0649") + ").";
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });
})();
