// Progres job Maps di halaman /jobs: WebSocket + fallback polling.
// Dimuat sebagai file eksternal agar CSP tidak perlu mengizinkan inline script.
(function () {
  var card = document.querySelector("[data-job-id]");
  if (!card) return;
  var progress = card.querySelector("[data-progress]");
  var bar = card.querySelector('[role="progressbar"] > div');
  var jobId = card.dataset.jobId || "";
  if (!jobId) return;
  var terminal = ["completed", "failed", "blocked"];
  var label = function (job) {
    var done = job.stage === "saving" ? job.saved : job.processed;
    var total = job.stage === "saving" ? job.saveTotal : job.total;
    return job.stage + " \u00b7 " + job.progress + "% \u00b7 " + done + " / " + total;
  };
  var apply = function (job) {
    if (progress) progress.textContent = label(job);
    if (bar) bar.style.width = job.progress + "%";
  };
  var socket = new WebSocket(
    (location.protocol === "https:" ? "wss:" : "ws:") +
      "//" +
      location.host +
      "/api/jobs/maps/" +
      encodeURIComponent(jobId) +
      "/ws",
  );
  var finished = false;
  socket.onmessage = function (event) {
    var job = JSON.parse(event.data);
    apply(job);
    if (terminal.indexOf(job.status) !== -1) {
      finished = true;
      socket.close();
      location.reload();
    }
  };
  socket.onerror = function () {
    socket.close();
  };
  var interval = setInterval(async function () {
    if (socket.readyState === WebSocket.OPEN) return;
    if (finished) return clearInterval(interval);
    var response = await fetch("/api/jobs/maps/" + encodeURIComponent(jobId));
    if (!response.ok) return;
    var body = await response.json();
    var job = body.job;
    if (!job) return;
    apply(job);
    if (terminal.indexOf(job.status) !== -1) location.reload();
  }, 2000);
})();
