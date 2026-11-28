// Terapkan tema sebelum paint agar tidak ada flash. Dimuat sebagai script klasik
// blocking dari <head>, sehingga CSP tidak perlu mengizinkan inline script.
try {
  var t = localStorage.getItem("gmaps-theme");
  if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  if (t === "dark") document.documentElement.classList.add("dark");
} catch (e) {
  /* default terang */
}
