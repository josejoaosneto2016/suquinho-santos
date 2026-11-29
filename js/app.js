const priceInCents = 1200;
const maxCartCount = 10;
const defaultVolume = 500;
const volumes = new Set([500, 400, 300, 200, 100]);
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
  storageStatus.classList.remove('cart-deadline');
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
const unitPrice = flavor => liveProducts.find(product=>product.id===productIds[flavor])?.price_cents ?? priceInCents;
const volumePrice = (flavor, volume) => Math.round(unitPrice(flavor) * volume / defaultVolume);
const cartTotal = () => [...cart].reduce((sum, [key, quantity]) => {
  const { flavor, volume } = parseCartKey(key);
  return sum + quantity * volumePrice(flavor, volume);
}, 0);
window.suquinhosCart = {
  hasItems: () => cart.size > 0,
  items: () => {
    if ([...cart.keys()].some(key => parseCartKey(key).volume !== defaultVolume)) return [];
    return [...cart].map(([key, quantity]) => ({ product_id: productIds[parseCartKey(key).flavor], quantity }));
  },
  total: cartTotal,
  clear: () => { cart.clear(); saveCart(); renderCart(); }
};
window.addEventListener("catalogready", event => {
  liveProducts = event.detail.products || [];
  for (const price of document.querySelectorAll("[data-price-for]")) {
    price.textContent = formatBRL(unitPrice(price.dataset.priceFor));
  }
  renderCart();
});
function renderCart() {
  const count = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  countEl.textContent = count;
  totalCountEl.textContent = `${count} ${count === 1 ? "garrafa" : "garrafas"}`;
  openCartButton.setAttribute("aria-label", `Abrir carrinho, ${count} ${count === 1 ? "item" : "itens"}`);
  finalizeButton.disabled = count === 0;
  finalizeButton.hidden = count === 0;
  clearCartButton.hidden = count === 0;
  emptyCartLink.hidden = count > 0;
  document.querySelectorAll(".add-button").forEach(button => { button.disabled = count >= maxCartCount; });
  listEl.replaceChildren();
  if (!count) { const empty = document.createElement("li"); empty.className = "empty-cart"; empty.textContent = "Ainda não há itens no carrinho."; listEl.append(empty); }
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
    label.textContent = `${flavor} · ${volume} ml`;
    const price = document.createElement("span");
    price.textContent = `${formatBRL(volumePrice(flavor, volume))} por garrafa`;
    details.append(label, price);
    const controls = document.createElement("div");
    controls.className = "quantity-controls";
    for (const [text, change, action] of [["−", -1, "Diminuir"], ["+", 1, "Aumentar"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.setAttribute("aria-label", `${action} quantidade de ${flavor} de ${volume} ml`);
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
    item.append(image, details, controls);
    listEl.append(item);
  }
  totalEl.textContent = formatBRL(cartTotal());
  window.dispatchEvent(new Event('cartchange'));
}
for (const button of document.querySelectorAll(".add-button")) {
  const flavor = button.dataset.flavor;
  const purchase = button.closest(".flavor-purchase");
  const volume = purchase.querySelector("select");
  const price = purchase.querySelector("[data-price-for]");
  const updatePrice = () => {
    price.textContent = formatBRL(volumePrice(flavor, Number(volume.value)));
  };
  volume.addEventListener("change", updatePrice);
  window.addEventListener("catalogready", updatePrice);
  button.addEventListener("click", () => {
    const selectedVolume = Number(volume.value);
    if (!volumes.has(selectedVolume)) return;
    const count = [...cart.values()].reduce((sum, current) => sum + current, 0);
    if (count >= maxCartCount) return;
    const key = selectedVolume === defaultVolume ? flavor : `${flavor}:${selectedVolume}`;
    cart.set(key, (cart.get(key) || 0) + 1);
    saveCart();
    renderCart();
    cartLiveStatus.textContent = `${selectedVolume} ml de ${flavor} adicionados ao carrinho.`;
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
emptyCartLink.addEventListener("click", () => cartDialog.close());
cartDialog.addEventListener("click", event => {
  if (event.target === cartDialog) cartDialog.close();
});
const orderTimeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Sao_Paulo",
  weekday: "short",
  hour: "numeric",
  hourCycle: "h23"
});

function ordersAreClosed() {
  const parts = orderTimeFormat.formatToParts(new Date());
  const weekday = parts.find(part => part.type === "weekday").value;
  const hour = Number(parts.find(part => part.type === "hour").value);
  return weekday === "Sat" || weekday === "Sun" || (weekday === "Fri" && hour >= 18);
}

function refreshOrderDeadline() {
  if (!storageStatus.classList.contains("cart-deadline") || ordersAreClosed()) return;
  storageStatus.classList.remove("cart-deadline");
  storageStatus.textContent = "";
}

document.addEventListener("visibilitychange", refreshOrderDeadline);
setInterval(refreshOrderDeadline, 1000);

finalizeButton.addEventListener("click", () => {
  if (!cart.size) return;
  refreshOrderDeadline();
  if (ordersAreClosed()) {
    storageStatus.classList.add('cart-deadline');
    storageStatus.textContent = "Você só pode pedir até Sexta antes de 18:00";
    return;
  }

  const orderLines = [...cart].map(([key, quantity]) => {
    const { flavor, volume } = parseCartKey(key);
    return `• ${flavor}: ${quantity} × ${volume} ml (${formatBRL(volumePrice(flavor, volume))} por garrafa)`;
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
