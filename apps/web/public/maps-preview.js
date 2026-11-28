// Nonaktifkan tombol submit dan tampilkan status saat form scraping dikirim.
// Dimuat sebagai file eksternal agar CSP tidak perlu mengizinkan inline script.
(function () {
  document.querySelectorAll("form[data-scrape]").forEach(function (form) {
    form.addEventListener("submit", function () {
      var button = form.querySelector("button");
      if (button) button.disabled = true;
      var status = form.querySelector('[role="status"]');
      if (status) status.textContent = "Mengambil data tempat\u2026";
    });
  });
})();
