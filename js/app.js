const priceInCents = 1200;
const maxCartCount = 10;
const defaultVolume = 500;
const volumes = new Set([500, 1000]);
const cart = new Map();
const storageKey = "suquinhos-santos-cart-v1";
const flavors = new Set([...document.querySelectorAll(".add-button")].map(button => button.dataset.flavor));
const storageStatus = document.querySelector("#cart-status");
const parseCartKey = key => {
  const [flavor, volume = defaultVolume] = key.split(":");
  return { flavor, volume: Number(volume) };
};
// Armazenamos somente sabores, volumes e quantidades neste navegador.
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(saved)) for (const entry of saved) {
    if (!Array.isArray(entry) || typeof entry[0] !== "string") continue;
    const { flavor, volume } = parseCartKey(entry[0]);
    if (flavors.has(flavor) && volumes.has(volume) && Number.isInteger(entry[1]) && entry[1] > 0) {
      const remaining = maxCartCount - [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
      if (remaining <= 0) break;
      cart.set(entry[0], Math.min(entry[1], remaining));
    }
  }
} catch {
  storageStatus.textContent = "Não foi possível recuperar o carrinho salvo. Você pode começar um novo.";
}
function saveCart() {
  try {
    if (cart.size) localStorage.setItem(storageKey, JSON.stringify([...cart]));
    else localStorage.removeItem(storageKey);
    storageStatus.textContent = "Carrinho atualizado neste navegador.";
  } catch {
    storageStatus.textContent = "O navegador não permitiu salvar. O carrinho funciona enquanto esta página estiver aberta.";
  }
}
const countEl = document.querySelector("#cart-count");
const listEl = document.querySelector("#cart-items");
const totalEl = document.querySelector("#cart-total");
const totalCountEl = document.querySelector("#cart-total-count");
const cartDialog = document.querySelector("#cart-dialog");
const openCartButton = document.querySelector("#open-cart");
const finalizeButton = document.querySelector("#finalize-order");
const clearCartButton = document.querySelector("#clear-cart");
const emptyCartLink = document.querySelector("#empty-cart-link");
const cartLiveStatus = document.querySelector("#cart-live-status");
const formatBRL = cents => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
let liveProducts = [];
const productIds = { 'Laranja':'laranja', 'Laranja com acerola':'laranja-acerola', 'Acerola':'acerola' };
const formatVolume = volume => volume === 1000 ? "1 L" : "500 ml";
const volumePrice = volume => volume === 1000 ? 2000 : priceInCents;
const cartTotal = () => [...cart].reduce((sum, [key, quantity]) => {
  const { flavor, volume } = parseCartKey(key);
  return sum + quantity * volumePrice(volume);
}, 0);
function checkoutItems() {
  // O checkout online só conhece o produto de 500 ml.
  for (const key of cart.keys()) {
    const { flavor, volume } = parseCartKey(key);
    if (volume !== defaultVolume) return [];
    const product = liveProducts.find(item => item.id === productIds[flavor]);
    if (product && product.price_cents !== priceInCents) return [];
  }
  return [...cart].map(([key, quantity]) => ({ product_id: productIds[parseCartKey(key).flavor], quantity }));
}
window.addEventListener("catalogready", event => {
  liveProducts = event.detail.products || [];
  renderCart();
});
function renderCart() {
  const count = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  const previousCount = Number(countEl.textContent);
  countEl.textContent = count;
  if (count > previousCount && countEl.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    countEl.animate([
      { transform: "scale(1)" },
      { transform: "translateY(-2px) scale(1.22)", offset: .4 },
      { transform: "scale(.96)", offset: .75 },
      { transform: "scale(1)" }
    ], { duration: 360, easing: "ease-out" });
  }
  const subtotal = formatBRL(cartTotal());
  document.querySelector("#header-total").textContent = count ? subtotal : "";
  totalCountEl.textContent = `${count} ${count === 1 ? "garrafa" : "garrafas"}`;
  openCartButton.setAttribute("aria-label", `Abrir carrinho, ${count} ${count === 1 ? "item" : "itens"}`);
  finalizeButton.disabled = count === 0;
  finalizeButton.hidden = count === 0;
  finalizeButton.textContent = count && !checkoutItems().length ? "Finalizar pelo WhatsApp" : "Finalizar compra";
  clearCartButton.hidden = count === 0;
  emptyCartLink.hidden = count > 0;
  cartDialog.classList.toggle("is-empty", !count);
  const liters = [...cart].reduce((n, [key, qty]) => n + (parseCartKey(key).volume === 1000 ? qty : 0), 0);
  const saving = document.querySelector("#cart-saving");
  saving.hidden = !liters;
  saving.textContent = liters ? `Você economiza ${formatBRL(liters * (2 * volumePrice(500) - volumePrice(1000)))} em relação ao mesmo volume em garrafas de 500 ml.` : "";
  const milliliters = [...cart].reduce((sum, [key, qty]) => sum + parseCartKey(key).volume * qty, 0);
  if (count) totalCountEl.textContent += " · " + (milliliters < 1000 ? "500 ml" : (milliliters / 1000).toLocaleString("pt-BR") + " L");
  document.querySelectorAll(".add-button").forEach(button => { button.disabled = count >= maxCartCount; });
  listEl.replaceChildren();
  if (!count) {
    const empty = document.createElement("li");
    empty.className = "empty-cart";
    empty.innerHTML = '<img src="assets/images/ranking-laranja-acerola.png" alt=""><strong>Seu carrinho está vazio</strong><span>Escolha seu sabor favorito em 500 ml ou 1 L.</span>';
    listEl.append(empty);
  }
  else for (const [key, quantity] of cart) {
    const { flavor, volume } = parseCartKey(key);
    const item = document.createElement("li");
    const image = document.createElement("img");
    image.className = "cart-item-image";
    image.src = `assets/images/ranking-${productIds[flavor]}.png`;
    image.alt = "";
    const details = document.createElement("div");
    details.className = "cart-item-details";
    const label = document.createElement("strong");
    label.textContent = flavor;
    const size = document.createElement("small");
    size.className = "cart-size";
    size.textContent = formatVolume(volume);
    label.append(size);
    const price = document.createElement("span");
    price.textContent = `${formatBRL(volumePrice(volume))} por garrafa`;
    const lineTotal = document.createElement("b");
    lineTotal.className = "line-total";
    lineTotal.textContent = formatBRL(quantity * volumePrice(volume));
    details.append(label, price);
    const controls = document.createElement("div");
    controls.className = "quantity-controls";
    for (const [text, change, action] of [["−", -1, "Diminuir"], ["+", 1, "Aumentar"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.setAttribute("aria-label", `${action} quantidade de ${flavor} de ${formatVolume(volume)}`);
      button.disabled = change === 1 && count >= maxCartCount;
      button.addEventListener("click", () => {
        if (change === 1 && count >= maxCartCount) return;
        const next = quantity + change;
        if (next === 0) cart.delete(key);
        else cart.set(key, next);
        saveCart();
        renderCart();
        const replacement = [...listEl.querySelectorAll("button")].find(control => control.getAttribute("aria-label") === button.getAttribute("aria-label"));
        (replacement && !replacement.disabled ? replacement : countEl.textContent === "0" ? emptyCartLink : clearCartButton).focus();
      });
      controls.append(button);
    }
    const quantityLabel = document.createElement("span");
    quantityLabel.className = "cart-item-quantity";
    quantityLabel.textContent = quantity;
    controls.insertBefore(quantityLabel, controls.lastElementChild);
    const amount = document.createElement("div");
    amount.className = "cart-amount";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-line";
    remove.textContent = "Remover";
    remove.setAttribute("aria-label", `Remover todas as garrafas de ${flavor} de ${formatVolume(volume)}`);
    remove.addEventListener("click", () => {
      cart.delete(key);
      saveCart();
      renderCart();
      (listEl.querySelector(".remove-line") || emptyCartLink).focus();
    });
    amount.append(lineTotal, remove);
    item.append(image, details, controls, amount);
    listEl.append(item);
  }
  totalEl.textContent = subtotal;
  window.dispatchEvent(new Event('cartchange'));
}
for (const button of document.querySelectorAll(".add-button")) {
  const flavor = button.dataset.flavor;
  const purchase = button.closest(".flavor-purchase");
  const selectedSize = () => Number(purchase.querySelector("input:checked").value);
  const price = purchase.querySelector("[data-price-for]");
  const updatePrice = () => {
    price.textContent = formatBRL(volumePrice(selectedSize()));
    button.setAttribute("aria-label", `Adicionar ${flavor} de ${formatVolume(selectedSize())} ao carrinho por ${price.textContent}`);
  };
  purchase.addEventListener("change", updatePrice);
  updatePrice();
  button.addEventListener("click", () => {
    const selectedVolume = selectedSize();
    if (!volumes.has(selectedVolume)) return;
    const count = [...cart.values()].reduce((sum, current) => sum + current, 0);
    if (count >= maxCartCount) return;
    const key = selectedVolume === defaultVolume ? flavor : `${flavor}:${selectedVolume}`;
    cart.set(key, (cart.get(key) || 0) + 1);
    saveCart();
    renderCart();
    cartLiveStatus.textContent = `Adicionado ao carrinho: ${flavor} · ${formatVolume(selectedVolume)}.`;
  });
}
clearCartButton.addEventListener("click", () => {
  cart.clear();
  saveCart();
  renderCart();
  emptyCartLink.focus();
});
openCartButton.addEventListener("click", () => cartDialog.showModal());
document.querySelector("#close-cart").addEventListener("click", () => cartDialog.close());
document.querySelector("#cart-continue").addEventListener("click", () => emptyCartLink.click());
emptyCartLink.addEventListener("click", () => cartDialog.close());
cartDialog.addEventListener("click", event => {
  if (event.target === cartDialog) cartDialog.close();
});
finalizeButton.addEventListener("click", () => {
  if (!cart.size) return;
  const items = checkoutItems();
  try {
    const checkout = JSON.parse(sessionStorage.getItem("suquinhos-checkout-v1") || "null");
    if (items.length && checkout?.pending) {
      window.location.assign("pages/pagamento.html");
      return;
    }
    if (items.length) {
      sessionStorage.setItem("suquinhos-checkout-cart-v1", JSON.stringify({
        items,
        total: cartTotal(),
        cart: JSON.stringify([...cart])
      }));
      window.location.assign("pages/pagamento.html");
      return;
    }
  } catch {
    if (items.length) {
      storageStatus.textContent = "Permita o armazenamento nesta aba para abrir a página de pagamento.";
      return;
    }
  }

  const orderLines = [...cart].map(([key, quantity]) => {
    const { flavor, volume } = parseCartKey(key);
    return `• ${flavor}: ${quantity} × ${formatVolume(volume)} (${formatBRL(volumePrice(volume))} por garrafa)`;
  });
  const message = [
    "Olá! Quero finalizar esta encomenda de Suquinhos Santos:",
    ...orderLines,
    `Total: ${formatBRL(cartTotal())}`,
    "Por favor, confirmem a disponibilidade e a entrega."
  ].join("\n");
  const whatsappUrl = `https://wa.me/5598988671035?text=${encodeURIComponent(message)}`;
  cartDialog.close();
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
});
renderCart();
window.addEventListener("pageshow", event => {
  if (event.persisted) window.location.reload();
});
if (window.location.protocol !== "file:") {
  fetch("/api/catalog", { cache: "no-store" })
    .then(response => response.ok ? response.json() : null)
    .then(catalog => {
      if (catalog) window.dispatchEvent(new CustomEvent("catalogready", { detail: catalog }));
    })
    .catch(() => {});
}
