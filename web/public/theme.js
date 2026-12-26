// Runs before the first paint so that the page does not flash the wrong theme.
(() => {
  const saved = localStorage.getItem("switchyard:theme");
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = saved ? saved === "dark" : dark;
  document.documentElement.classList.toggle("dark", isDark);
})();
