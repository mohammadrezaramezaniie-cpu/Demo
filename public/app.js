const fa = new Intl.NumberFormat('fa-IR');
let rates = [];

function renderRates(items) {
  const markup = items.map((item) => {
    const trend = item.change >= 0 ? 'up' : 'down';
    const arrow = item.change >= 0 ? '↗' : '↘';
    return `<div class="rate-row"><div class="asset"><span class="asset-icon" style="background:${item.color}">${item.symbol[0]}</span><span><b>${item.name}</b><small>${item.symbol}</small></span></div><span>${fa.format(item.price)} تومان</span><span class="${trend}">${arrow} ${fa.format(Math.abs(item.change))}٪</span><button data-asset="${item.symbol}">خرید</button></div>`;
  }).join('');
  document.querySelector('#rates').innerHTML = markup;
  const tickerItems = [...items, ...items].map(item => `<div class="ticker-item"><b>${item.name}</b><span>${fa.format(item.price)} تومان</span><i class="${item.change >= 0 ? 'up' : 'down'}">${item.change >= 0 ? '+' : ''}${fa.format(item.change)}٪</i></div>`).join('');
  document.querySelector('#ticker').innerHTML = tickerItems;
}

async function loadRates() {
  try {
    const response = await fetch('/api/rates');
    const data = await response.json();
    rates = data.rates;
    renderRates(rates);
  } catch {
    document.querySelector('#rates').innerHTML = '<div class="loader">دریافت قیمت‌ها ممکن نشد؛ دوباره تلاش کنید.</div>';
  }
}

document.querySelector('.theme-toggle').addEventListener('click', () => document.body.classList.toggle('light'));
document.querySelector('.menu').addEventListener('click', () => document.querySelector('nav').classList.toggle('mobile-open'));
document.querySelector('#rates').addEventListener('click', (event) => {
  const asset = event.target.dataset.asset;
  if (!asset) return;
  document.querySelector('[name=asset]').value = asset;
  document.querySelector('#quick-order').scrollIntoView({ behavior: 'smooth' });
  updateEstimate();
});

const form = document.querySelector('#order-form');
function updateEstimate() {
  const asset = form.asset.value;
  const amount = Number(form.amount.value || 0);
  const rate = rates.find(item => item.symbol === asset)?.price || (asset === 'USDT' ? 91340 : 0);
  document.querySelector('#estimate').textContent = `${fa.format(Math.round(rate * amount))} تومان`;
  form.querySelector('.input-wrap span').textContent = asset;
}
form.addEventListener('input', updateEstimate);
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type=submit]');
  const message = document.querySelector('#form-message');
  button.disabled = true; button.textContent = 'در حال ثبت...';
  try {
    const response = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ asset: form.asset.value, amount: Number(form.amount.value) }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    message.textContent = `${data.message} کد پیگیری: ${data.order.id}`;
  } catch (error) { message.textContent = error.message || 'خطایی رخ داد.'; }
  finally { button.disabled = false; button.innerHTML = 'دریافت پیش‌فاکتور <span>←</span>'; }
});

loadRates();
setInterval(loadRates, 60_000);
