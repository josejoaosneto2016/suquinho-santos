(() => {
  const root = document.documentElement;
  const storageKey = "suquinhos-theme";
  let dark = false;

  try {
    dark = localStorage.getItem(storageKey) === "dark";
  } catch {
    // The default theme still works when browser storage is unavailable.
  }
  root.dataset.theme = dark ? "dark" : "light";

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector("#theme-toggle");
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (!button) return;

    function updateToggle() {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Ativar tema claro" : "Ativar tema escuro";
      themeColor.content = dark ? "#101914" : "#1f6b3b";
    }

    updateToggle();
    button.hidden = false;
    button.addEventListener("click", () => {
      dark = !dark;
      root.dataset.theme = dark ? "dark" : "light";
      updateToggle();
      try {
        localStorage.setItem(storageKey, root.dataset.theme);
      } catch {
        // Changing the theme does not require browser storage.
      }
    });
  });
})();
