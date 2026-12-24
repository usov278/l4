'use strict';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const format = value => money.format(value);
const prefix = 'quiet-light-v1:';
const labels = { wreaths: 'Венки', coffins: 'Гробы', memorials: 'Памятники', flowers: 'Цветы' };
const products = [
  { id: 'wreath', group: 'wreaths', name: 'Венок «Белый сад»', image: 'wreath', price: 5200, size: '75 × 55 см', text: 'Овальная композиция из белых хризантем и зелени. Основание позволяет разместить венок на подставке.' },
  { id: 'coffin', group: 'coffins', name: 'Гроб «Орех»', image: 'coffin', price: 28900, size: '190 × 60 см', text: 'Деревянная модель с отделкой орехового оттенка и металлическими ручками.' },
  { id: 'stone', group: 'memorials', name: 'Памятник «Гранит»', image: 'stone', price: 34800, size: '80 × 40 × 5 см', text: 'Вертикальная стела из серого гранита со скруглёнными углами. В каталоге указана базовая позиция без гравировки.' },
  { id: 'flowers', group: 'flowers', name: 'Букет «Белые лилии»', image: 'flowers', price: 3800, size: 'Длина около 55 см', text: 'Сдержанная композиция из белых лилий и ветвей эвкалипта, перевязанная светлой лентой.' }
];

function get(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}

function put(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

const persisted = get('cart', {});
const cart = {};
for (const { id } of products) {
  const count = persisted[id];
  if (Number.isInteger(count) && count > 0) cart[id] = Math.min(20, count);
}

function syncCart() {
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  document.querySelectorAll('[data-cart-count]').forEach(badge => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
}
function setCart(id, quantity) {
  if (quantity > 0) cart[id] = Math.min(20, quantity);
  else delete cart[id];
  const saved = put('cart', cart);
  syncCart();
  return saved;
}
function lines() {
  return products.filter(product => cart[product.id]).map(product => {
    const quantity = cart[product.id];
    return { product, quantity, total: product.price * quantity };
  });
}
function total() { return lines().reduce((sum, line) => sum + line.total, 0); }
function image(product, extra = '') {
  return `<span class="crop photo-${product.image} ${extra}" role="img" aria-label="${product.name}"></span>`;
}
function cards(element, selected) {
  element.innerHTML = selected.map(product => `<article class="card quiet-product">
    <div class="product-photo" aria-hidden="true">${image(product)}</div>
    <div class="card-body"><small>${labels[product.group]}</small><h3><a href="product.html?id=${product.id}">${product.name}</a></h3><p class="price">${format(product.price)}</p></div>
  </article>`).join('');
}
function catalog() {
  const form = $('catalog-filter');
  const search = $('catalog-query');
  const select = $('catalog-group');
  search.value = (query.get('q') || '').slice(0, 80);
  select.value = Object.hasOwn(labels, query.get('group')) ? query.get('group') : '';
  function render() {
    const text = search.value.trim().toLowerCase();
    const filtered = products.filter(product =>
      (!select.value || select.value === product.group)
      && (!text || `${product.name} ${labels[product.group]}`.toLowerCase().includes(text)));
    $('catalog-count').textContent = `Найдено: ${filtered.length}`;
    cards($('catalog'), filtered);
    if (!filtered.length) $('catalog').innerHTML = '<p>По этим условиям ничего не найдено.</p>';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(location.href);
    if (search.value.trim()) url.searchParams.set('q', search.value.trim());
    else url.searchParams.delete('q');
    if (select.value) url.searchParams.set('group', select.value);
    else url.searchParams.delete('group');
    history.replaceState(null, '', url.href);
    render();
  });
  render();
}
function productPage() {
  const product = products.find(item => item.id === query.get('id')) || products[0];
  document.title = `${product.name} | Тихий свет`;
  $('product').innerHTML = `<article class="quiet-card product-detail">
    <div class="product-photo">${image(product)}</div>
    <div><p class="eyebrow">${labels[product.group]}</p><h1>${product.name}</h1><p>${product.text}</p>
    <dl><dt>Размер</dt><dd>${product.size}</dd></dl><p class="price">${format(product.price)}</p>
    <form id="add-product"><label for="quantity">Количество</label><input id="quantity" class="form-control" name="quantity" type="number" value="1" min="1" max="20" required><button class="btn quiet-primary" type="submit">В корзину</button><output class="form-status" id="add-status" aria-live="polite"></output></form></div>
  </article>`;
  $('add-product').addEventListener('submit', event => {
    event.preventDefault();
    const quantity = (cart[product.id] || 0) + $('quantity').valueAsNumber;
    if (!setCart(product.id, quantity)) $('add-status').value = 'Браузер заблокировал сохранение корзины.';
    else $('add-status').value = quantity > 20 ? 'В корзине максимум 20 единиц товара.' : 'Товар добавлен в корзину.';
  });
  cards($('related'), products.filter(item => item !== product).slice(0, 3));
}
function cartPage() {
  const area = $('cart');
  function render() {
    if (!lines().length) {
      area.innerHTML = '<div class="quiet-card"><h2>Корзина пуста</h2><p><a href="catalog.html">Перейти в каталог</a></p></div>';
      return;
    }
    area.innerHTML = `<ul class="cart-list listview">
      ${lines().map(({ product, quantity, total: cost })=>`<li class="quiet-card cart-row">
        <span class="cart-thumbnail" aria-hidden="true">${image(product)}</span>
        <div><a href="product.html?id=${product.id}">${product.name}</a><p class="muted">${format(product.price)} за единицу</p></div>
        <div class="qty-group"><button class="icon-button" type="button" data-id="${product.id}" data-change="-1" aria-label="Уменьшить количество: ${product.name}"${quantity===1?' disabled':''}>−</button><span>${quantity}</span><button class="icon-button" type="button" data-id="${product.id}" data-change="1" aria-label="Увеличить количество: ${product.name}"${quantity===20?' disabled':''}>+</button></div>
        <strong class="row-total">${format(cost)}</strong><button class="icon-button remove" type="button" data-id="${product.id}" data-change="remove" aria-label="Удалить: ${product.name}">×</button>
      </li>`).join('')}
    </ul><div class="quiet-card total-panel"><p>Итого <strong>${format(total())}</strong></p><a class="btn quiet-primary" href="checkout.html">Оформить заказ</a></div>`;
  }
  area.addEventListener('click', event => {
    const button = event.target.closest('[data-change]');
    if (!button) return;
    const {id, change} = button.dataset;
    setCart(id, change === 'remove' ? 0 : cart[id] + Number(change));
    render();
    const next = area.querySelector(`[data-id="${id}"][data-change="${change}"]:not(:disabled)`)
      || area.querySelector(`[data-id="${id}"]:not(:disabled)`) || area.querySelector('a');
    next?.focus();
  });
  render();
}
function requireContent(input, min) {
  if (!input.value.trim() || input.value.trim().length < min) {
    input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
    input.setCustomValidity(`Введите не менее ${min} символов без пробелов по краям.`);
    input.reportValidity();
    return false;
  }
  return true;
}
function checkout() {
  const form = $('checkout');
  if (!lines().length) { $('checkout-empty').hidden = false; return; }
  form.hidden = false;
  $('checkout-summary').innerHTML = `<ul class="order-lines">${lines().map(({product,quantity})=>`<li>${product.name} × ${quantity}</li>`).join('')}</ul><p class="price">${format(total())}</p>`;
  function delivery() {
    const show = $('receive').value === 'delivery';
    $('delivery-field').hidden = !show;
    $('address').disabled = !show;
    $('address').required = show;
    if (!show) $('address').setCustomValidity('');
  }
  $('receive').addEventListener('change', delivery);
  delivery();
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!requireContent($('buyer'), 2) || (!$('address').disabled && !requireContent($('address'), 5))) return;
    const number = Date.now().toString(36).toUpperCase();
    const orderTotal = total();
    const saved = put('order', { number, items: { ...cart }, total: orderTotal, receipt: $('receive').value });
    if (!saved) { $('checkout-status').value = 'Браузер заблокировал сохранение заявки.'; return; }
    for (const id of Object.keys(cart)) delete cart[id];
    put('cart', cart);
    syncCart();
    form.reset();
    form.hidden = true;
    $('checkout-result').textContent = `Заявка № ${number}, сумма ${format(orderTotal)}.`;
    $('checkout-complete').hidden = false;
    $('checkout-complete').focus();
  });
}
document.querySelectorAll('[data-feedback]').forEach(form => form.addEventListener('submit', event => {
  event.preventDefault();
  const note = form.querySelector('output');
  if (!requireContent(form.elements.name, 2) || !requireContent(form.elements.message, 5)) return;
  const saved = put('feedback', {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value,
    message: form.elements.message.value.trim(),
    date: new Date().toISOString()
  });
  if (saved) form.reset();
  note.value = saved ? 'Обращение сохранено на устройстве.' : 'Браузер заблокировал сохранение обращения.';
}));

if ($('category-slider')) new Splide('#category-slider', {
  perPage: 3, perMove: 1, gap: '1rem', rewind: true, pagination: true,
  breakpoints: { 760: { perPage: 2 }, 470: { perPage: 1 } },
  i18n: { prev: 'Назад', next: 'Дальше', first: 'Первый слайд', last: 'Последний слайд', slideX: 'Слайд %s', carousel: 'Слайдер', select: 'Выбрать слайд' }
}).mount();

function initStories() {
  const element = $('story-modal');
  const modal = new bootstrap.Modal(element);
  const items = [
    ['Анна','«Посмотрела размеры и цены заранее. Было проще решить, какие позиции нужны.»'],
    ['Михаил','«В каталоге сразу нашёл нужную категорию и добавил выбранные изделия в корзину.»'],
    ['Елена','«Удобно, что можно сначала собрать список и спокойно проверить его перед оформлением.»']
  ];
  let index = 0;
  let frame = 0;
  let opener;
  function show(next) {
    cancelAnimationFrame(frame);
    index = next;
    $('story-person').textContent = items[index][0];
    $('story-text').textContent = items[index][1];
    $('story-prev').disabled = index === 0;
    $('story-next').textContent = index === items.length - 1 ? 'Закрыть' : 'Дальше';
    $('story-progress').value = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    function progress(now) {
      const elapsed = Math.min(1, (now - start) / 9000);
      $('story-progress').value = elapsed;
      if (elapsed < 1) frame = requestAnimationFrame(progress);
      else if (index + 1 < items.length) show(index + 1);
      else modal.hide();
    }
    frame = requestAnimationFrame(progress);
  }
  document.querySelectorAll('[data-story]').forEach(button => button.addEventListener('click', () => {
    opener = button;
    show(Number(button.dataset.story));
    modal.show();
  }));
  $('story-prev').addEventListener('click', () => show(index - 1));
  $('story-next').addEventListener('click', () => index + 1 < items.length ? show(index + 1) : modal.hide());
  element.addEventListener('hide.bs.modal', () => {
    cancelAnimationFrame(frame);
    if (element.contains(document.activeElement)) document.activeElement.blur();
  });
  element.addEventListener('hidden.bs.modal', () => opener?.focus());
}

function countdown() {
  const targets = document.querySelectorAll('[data-countdown]');
  if (!targets.length) return;
  const existing = get('deadline', 0);
  const deadline = existing || Date.now() + 72 * 60 * 60 * 1000;
  if (!existing) put('deadline', deadline);
  let timer;
  function render() {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
    targets.forEach(target => {
      target.innerHTML = seconds ? values.map((value, i) =>
        `<span><b>${String(value).padStart(2, '0')}</b><small>${['дни','часы','мин','сек'][i]}</small></span>`).join('') : '<p>Отсчёт завершён.</p>';
    });
    if (!seconds) clearInterval(timer);
  }
  timer = setInterval(render, 1000);
  render();
}

function installOffer() {
  const panel = $('install-offer');
  if (!panel) return;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return;
  if (!get('install-dismissed', false)) panel.hidden = false;
  let promptEvent;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
  });
  const help = $('install-help');
  $('install-action').addEventListener('click', async () => {
    if (promptEvent) {
      const dialog = promptEvent;
      promptEvent = null;
      await dialog.prompt();
      if ((await dialog.userChoice).outcome === 'accepted') panel.hidden = true;
    } else {
      help.hidden = false;
      help.textContent = /iPhone|iPad/i.test(navigator.userAgent)
        ? 'В Safari: «Поделиться» → «На экран Домой».'
        : 'Откройте меню браузера и выберите установку приложения. В Chrome также можно использовать значок установки в адресной строке.';
    }
  });
  $('install-close').addEventListener('click', () => {
    panel.hidden = true;
    put('install-dismissed', true);
  });
  window.addEventListener('appinstalled', () => { panel.hidden = true; });
}

installOffer();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(error => console.error('Service Worker:', error));
}
if ($('featured')) cards($('featured'), products.slice(0,3));
if ($('catalog')) catalog();
if ($('product')) productPage();
if ($('cart')) cartPage();
if ($('checkout')) checkout();
if ($('story-modal')) initStories();
countdown();
syncCart();
