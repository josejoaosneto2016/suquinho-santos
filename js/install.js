// A instalação depende do navegador. Pedidos continuarão precisando de internet.
const installButton = document.querySelector("#install-app");
const installStatus = document.querySelector("#install-status");
const installPlatforms = document.querySelector("#install-platforms");
const mobileMode = document.querySelector("#mobile-mode");
let installPrompt = null;
if (location.protocol === "file:") {
  installStatus.textContent = "Esta é uma prévia local. Para instalar o app, abra o site publicado no navegador.";
}

function updateInstallState() {
  const installed = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  installButton.hidden = installed || !installPrompt;
  installPlatforms.hidden = installed;
  mobileMode.textContent = installed ? "App instalado" : "Loja no celular";
  if (installed) installStatus.textContent = "Você já está usando o app Suquinhos Santos.";
}
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  updateInstallState();
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  installButton.hidden = true;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    installStatus.textContent = choice.outcome === "accepted"
      ? "Instalação solicitada. Siga as instruções do navegador."
      : "Você pode continuar usando o site e instalar depois pelo menu do navegador.";
  } catch {
    installStatus.textContent = "Use o menu do navegador para adicionar o app à tela inicial.";
  }
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
  installPlatforms.hidden = true;
  installStatus.textContent = "App instalado! Procure o ícone Suquinhos Santos no seu aparelho.";
});
window.matchMedia("(display-mode: standalone)").addEventListener("change", updateInstallState);
updateInstallState();
