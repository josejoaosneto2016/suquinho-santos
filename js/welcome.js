const form = document.querySelector('#welcome-form');
const address = document.querySelector('#welcome-address');
const feedback = document.querySelector('#address-feedback');
const addressKey = 'suquinhos-delivery-address-v1';

form.addEventListener('submit', event => {
  event.preventDefault();
  const parts = address.value.trim().split(/\s+[-–—]\s+/).map(part => part.trim());
  if (parts.length !== 4 || parts.some(part => !/^[\p{L}\p{N} .’'ºª-]+$/u.test(part) || !/\p{L}/u.test(part))) {
    address.setAttribute('aria-invalid', 'true');
    feedback.textContent = 'Preencha as quatro partes na ordem do exemplo e separe cada uma com espaço, hífen e espaço.';
    address.focus();
    return;
  }
  try {
    localStorage.setItem(addressKey, parts.join(' - '));
  } catch {
    try {
      sessionStorage.setItem(addressKey, parts.join(' - '));
    } catch {
      feedback.textContent = 'Permita que o site salve o endereço neste navegador para continuar.';
      return;
    }
  }
  window.location.replace('../index.html' + (window.location.hash || '#cardapio'));
});

address.addEventListener('input', () => {
  address.removeAttribute('aria-invalid');
  feedback.textContent = '';
});
