// Polling progres detail job Maps di /jobs/maps/:id.
// Dimuat sebagai file eksternal agar CSP tidak perlu mengizinkan inline script.
(function () {
  var card = document.getElementById("job-detail");
  if (!card) return;
  var jobId = card.dataset.jobId || "";
  if (!jobId) return;
  var stageLabel = {
    queued: "Menunggu antrean",
    searching: "Mencari daftar tempat",
    detail: "Membaca detail tempat",
    saving: "Menyimpan ke direktori",
    completed: "Selesai",
    failed: "Proses berhenti",
  };
  var terminal = ["completed", "failed", "blocked", "cancelled"];
  var setText = function (selector, value) {
    var el = card.querySelector(selector);
    if (el) el.textContent = value;
  };
  var timer = setInterval(async function () {
    var response = await fetch("/api/jobs/maps/" + encodeURIComponent(jobId));
    if (!response.ok) return;
    var body = await response.json();
    var job = body.job;
    if (!job) return;
    setText("[data-status]", job.status);
    setText("[data-stage]", stageLabel[job.stage] || job.stage);
    setText("[data-percent]", job.progress + "%");
    setText("[data-total]", String(job.total));
    setText("[data-processed]", String(job.processed));
    setText("[data-saved]", job.saved + "/" + job.saveTotal);
    var bar = card.querySelector("[data-bar]");
    if (bar) bar.style.width = job.progress + "%";
    var progressbar = card.querySelector('[role="progressbar"]');
    if (progressbar) progressbar.setAttribute("aria-valuenow", String(job.progress));
    var err = card.querySelector("[data-error]");
    if (err) {
      err.textContent = job.error || "";
      err.classList.toggle("hidden", !job.error);
    }
    if (terminal.indexOf(job.status) !== -1) {
      clearInterval(timer);
      location.reload();
    }
  }, 2000);
})();
