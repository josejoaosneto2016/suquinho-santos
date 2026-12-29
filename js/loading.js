const loader = document.querySelector('.page-loader');
function finishLoading() {
  loader.remove();
}

window.addEventListener('load', finishLoading, { once: true });
window.addEventListener('pagehide', finishLoading, { once: true });
setTimeout(finishLoading, 8000);
