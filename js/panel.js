const loginSection = document.querySelector('#login-section');
const dashboard = document.querySelector('#dashboard');
const form = document.querySelector('#login-form');
const loginButton = document.querySelector('#login-button');
const passwordInput = document.querySelector('#password');
const passwordToggle = document.querySelector('#password-toggle');
const connectionStatus = document.querySelector('#connection-status');
const panelStatus = document.querySelector('#panel-status');
let selectedCycle = null;
passwordToggle?.addEventListener('click', () => {
  const showPassword = passwordInput.type === 'password';
  passwordInput.type = showPassword ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(showPassword));
  passwordToggle.setAttribute('aria-label', showPassword ? 'Ocultar senha' : 'Mostrar senha');
});
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value / 100);
const labels = { received: 'Recebido', confirmed: 'Confirmado', production: 'Em produção', delivered: 'Entregue', cancelled: 'Cancelado', pending: 'Aguardando Pix', review: 'Conferir comprovante', paid: 'Pago', divergent: 'Pagamento com divergência', refunded: 'Reembolsado' };
function paidByFlavor(orders) {
  const counts = new Map();
  for (const order of orders) {
    if (order.payment_status !== 'paid' || order.status === 'cancelled') continue;
    for (const item of order.order_items || []) {
      counts.set(item.product_name, (counts.get(item.product_name) || 0) + item.quantity);
    }
  }
  return [...counts].sort((a,b) => b[1] - a[1]);
}

async function api(path, body) {
  const response = await fetch(path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok) { const error = new Error(data.error?.message || 'Não foi possível concluir.'); error.status = response.status; throw error; }
  return data;
}
const orderSearch = document.querySelector('#order-search');
const orderFilter = document.querySelector('#order-filter');
const orderCount = document.querySelector('#orders-count');
const normalizeOrder = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filterOrders() {
  const cards = document.querySelectorAll('#orders-list .record');
  const term = normalizeOrder(orderSearch.value.trim());
  let shown = 0;
  for (const card of cards) {
    const matches = !orderFilter.value || [card.dataset.payment, card.dataset.stage].includes(orderFilter.value);
    card.hidden = !matches || !normalizeOrder(card.querySelector('.order-name').textContent).includes(term);
    if (!card.hidden) shown++;
  }
  orderCount.textContent = !cards.length ? 'Nenhum pedido em andamento nesta rodada.'
    : !shown ? 'Nenhum resultado. Tente outro nome ou limpe os filtros.'
    : 'Exibindo ' + shown + ' de ' + cards.length + (cards.length === 1 ? ' pedido' : ' pedidos');
}
function resetOrderFilters() {
  orderSearch.value = orderFilter.value = '';
  filterOrders();
}
orderSearch.addEventListener('input', filterOrders);
orderFilter.addEventListener('change', filterOrders);
document.querySelector('#orders-reset').addEventListener('click', resetOrderFilters);

function showLogin(message = '') {
  dashboard.hidden = true; loginSection.hidden = false;
  for (const id of ['monthly-sales','round-overview','greeting','cycle-actions','cycle-select','cycle-title','panel-status']) {
    document.getElementById(id).replaceChildren();
  }
  document.querySelector('#metrics').replaceChildren();
  document.querySelector('#orders-list').replaceChildren();
  resetOrderFilters();
  document.querySelector('#production-list').replaceChildren();
  document.querySelector('#batch-summary').replaceChildren();
  cashList.replaceChildren();
  cashSummary.replaceChildren();
  cashDate.textContent = cashCount.textContent = cashSearch.value = cashFilter.value = '';
  connectionStatus.textContent = message;
  form.elements.password.value = '';
}
function text(tag, content, className) {
  const element = document.createElement(tag); element.textContent = content;
  if (className) element.className = className;
  return element;
}
function renderProduction(data) {
  const summary = document.querySelector('#batch-summary');
  const list = document.querySelector('#production-list');
  summary.replaceChildren();
  list.replaceChildren();
  const products = [...(data.summary?.production || [])].sort((a,b) => b.quantity - a.quantity);
  const total = products.reduce((sum, item) => sum + item.quantity, 0);
  if (!total) {
    summary.append(text('strong', data.cycle ? 'Nenhuma garrafa na fila' : 'Nenhuma rodada selecionada'),
      text('span', data.cycle ? 'Os sabores aparecem aqui quando os pedidos têm pagamento confirmado e aguardam entrega.' : 'Selecione uma rodada para consultar a produção.'));
    return;
  }
  const started = new Map();
  for (const order of data.orders) {
    if (order.status !== 'production' || order.payment_status !== 'paid') continue;
    for (const item of order.order_items || []) {
      started.set(item.product_name, (started.get(item.product_name) || 0) + item.quantity);
    }
  }
  const bottles = n => n + (n === 1 ? ' garrafa' : ' garrafas');
  summary.append(text('strong', bottles(total) + ' no total'), text('span', document.querySelector('#cycle-title').textContent));
  const photos = new Map([['laranja','laranja'],['laranja com acerola','laranja-acerola'],['acerola','acerola']]);
  for (const {name, quantity} of products) {
    const row = text('li', '');
    const photo = photos.get(name.trim().toLowerCase());
    if (photo) {
      const img = document.createElement('img');
      img.src = '../assets/images/ranking-' + photo + '.png';
      img.alt = '';
      row.append(img);
    }
    const heading = text('h3', name);
    const count = text('strong', bottles(quantity));
    const inProgress = started.get(name) || 0;
    const stages = text('div', '', 'batch-stages');
    for (const [label, value] of [['A iniciar', quantity - inProgress], ['Em produção', inProgress]]) {
      const stage = text('span', label);
      stage.append(text('b', value));
      stages.append(stage);
    }
    row.append(heading, count, stages);
    list.append(row);
  }
}
const cashList = document.querySelector('#cash-list');
const cashSummary = document.querySelector('#cash-summary');
const cashDate = document.querySelector('#cash-date');
const cashSearch = document.querySelector('#cash-search');
const cashFilter = document.querySelector('#cash-filter');
const cashCount = document.querySelector('#cash-count');
const cashKinds = {
  sale_receipt: 'Recebimento', expense: 'Despesa', refund: 'Reembolso',
  contribution: 'Aporte', withdrawal: 'Retirada', reversal: 'Estorno'
};
const cashTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short'
});

function filterCash() {
  const term = normalizeOrder(cashSearch.value.trim());
  let shown = 0;
  for (const row of cashList.children) {
    row.hidden = (cashFilter.value !== '' && row.dataset.direction !== cashFilter.value)
      || !normalizeOrder(row.textContent).includes(term);
    if (!row.hidden) shown++;
  }
  const total = cashList.children.length;
  cashCount.textContent = !total ? 'Nenhum lançamento registrado nesta rodada.'
    : !shown ? 'Nenhum resultado. Limpe os filtros para ver todos os lançamentos.'
    : 'Exibindo ' + shown + ' de ' + total + (total === 1 ? ' lançamento' : ' lançamentos') + ' · Horário de Brasília';
}
function resetCashFilters() {
  cashSearch.value = cashFilter.value = '';
  filterCash();
}
cashSearch.addEventListener('input', filterCash);
cashFilter.addEventListener('change', filterCash);
document.querySelector('#cash-reset').addEventListener('click', resetCashFilters);

function renderCash(data) {
  cashList.replaceChildren();
  cashSummary.replaceChildren();
  cashDate.textContent = document.querySelector('#cycle-title').textContent;
  let incoming = 0, outgoing = 0;
  for (const entry of data.entries) {
    const credit = entry.direction === 'in';
    if (credit) incoming += entry.amount_cents;
    else outgoing += entry.amount_cents;
    const row = text('article', '', 'cash-row');
    row.dataset.direction = entry.direction;
    const info = text('div', '');
    const when = entry.occurred_at ? new Date(entry.occurred_at) : null;
    const stamp = when && Number.isFinite(when.getTime()) ? cashTime.format(when) : 'Sem data';
    info.append(text('strong', entry.description || 'Sem descrição'),
      text('span', (cashKinds[entry.kind] || 'Outro movimento') + ' · ' + stamp));
    row.append(text('b', credit ? 'Entrada' : 'Saída'), info,
      text('strong', (credit ? '+ ' : '− ') + money(entry.amount_cents)));
    cashList.append(row);
  }
  if (data.cycle) {
    for (const [kind, label, amount] of [
      ['in', 'Entradas', incoming], ['out', 'Saídas', outgoing],
      ['net', 'Movimento líquido', incoming - outgoing]
    ]) {
      const tile = text('div', '', 'cash-' + kind);
      tile.append(text('span', label), text('strong', money(amount)));
      cashSummary.append(tile);
    }
  }
  resetCashFilters();
}

function render(data) {
  loginSection.hidden = true; dashboard.hidden = false;
  document.querySelector('#greeting').textContent = `Olá, ${data.member.display_name}!`;
  document.querySelector('#cycle-title').textContent = data.cycle ? `Entrega de ${new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${data.cycle.delivery_date}T12:00:00Z`))}` : 'Nenhuma rodada cadastrada';
  selectedCycle=data.cycle?.id||null;
  const overview = document.querySelector('#round-overview');
  const status = {draft:'Rascunho',open:'Aberta',closed:'Fechada',completed:'Concluída'}[data.cycle?.status];
  overview.textContent = data.cycle ? document.querySelector('#cycle-title').textContent + ' · ' + status : 'Crie uma rodada para começar a receber pedidos.';

  const cycleSelect=document.querySelector('#cycle-select');cycleSelect.replaceChildren();
  for(const cycle of data.cycles||[]){
    const option=text('option',new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC'}).format(new Date(cycle.delivery_date+'T12:00:00Z'))+' · '+({draft:'Rascunho',open:'Aberta',closed:'Fechada',completed:'Concluída'}[cycle.status]||cycle.status));
    option.value=cycle.id;option.selected=cycle.id===selectedCycle;cycleSelect.append(option);
  }
  if (!cycleSelect.children.length) cycleSelect.append(text('option','Nenhuma rodada cadastrada'));
  cycleSelect.disabled=!(data.cycles||[]).length;
  const cycleActions=document.querySelector('#cycle-actions');cycleActions.replaceChildren();
  if(data.cycle){
    const closes=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(data.cycle.closes_at));
    const deadline = text('p', '', 'cycle-deadline');
    deadline.append(
      text('strong', 'Fechamento das encomendas'),
      text('span', closes),
      text('small', 'Horário de Brasília'),
    );
    cycleActions.append(deadline);
    if(data.cycle.status!=='open'&&new Date(data.cycle.closes_at)>new Date()){
      const button=text('button','Abrir encomendas','button');button.type='button';
      button.addEventListener('click',()=>mutate('/api/admin/cycles',{id:selectedCycle,status:'open'},button));cycleActions.append(button);
    }
    if(data.cycle.status==='open'){
      const button=text('button','Fechar encomendas','button');button.type='button';
      button.addEventListener('click',()=>mutate('/api/admin/cycles',{id:selectedCycle,status:'closed'},button));cycleActions.append(button);
    }
  }
  const metrics = document.querySelector('#metrics'); metrics.replaceChildren();
  if (data.summary) {
    const summary = [
      ['Pedidos', data.summary.order_count, 'Inclui entregues e exclui cancelados.'],
      ['Valor encomendado', money(data.summary.ordered_cents), 'Inclui valores ainda não pagos.'],
      ['Recebimentos', money(data.summary.receipt_cents), 'Pagamentos de vendas registrados no caixa.'],
      ['Despesas', money(data.summary.expense_cents), 'Saídas registradas no caixa da rodada.'],
      ['Movimento líquido', money(data.summary.movement_cents), 'Todas as entradas menos todas as saídas.'],
      ['Comprovantes a conferir', data.summary.awaiting_review, 'Pagamentos que aguardam conferência.'],
    ];
    for (const [title, value, detail] of summary) {
      const card = text('div', '', 'metric');
      card.append(text('span', title), text('strong', value), text('small', detail));
      metrics.append(card);
    }
  } else {
    metrics.append(text('p', 'Selecione uma rodada para ver o resumo.', 'muted'));
  }
  const monthlySalesContainer = document.querySelector('#monthly-sales');
  monthlySalesContainer.replaceChildren();
  const monthlySales = paidByFlavor(data.orders);
  const sold = monthlySales.reduce((sum, [,n])=>sum+n,0);
  if (!sold) monthlySalesContainer.append(text('p','Nenhuma venda paga nesta rodada.', 'muted'));
  for (const [name, quantity] of monthlySales) {
    const card = text('div', '', 'metric');
    card.append(text('span', name), text('strong', `${quantity} ${quantity === 1 ? 'garrafa' : 'garrafas'}`));
    const share = document.createElement('progress');
    share.max = sold;
    share.value = quantity;
    share.setAttribute('aria-label', 'Participação de ' + name);
    card.append(share, text('small', Math.round(100 * quantity / sold) + '% das garrafas'));
    monthlySalesContainer.append(card);
  }
  const orders = document.querySelector('#orders-list'); orders.replaceChildren();
  const visibleOrders = data.orders.filter(order => !['cancelled', 'delivered'].includes(order.status));
  for (const order of visibleOrders) {
    const card = text('article', '', 'record');
    card.dataset.payment = order.payment_status;
    card.dataset.stage = order.status;
    const head = text('div', '', 'order-head');
    head.append(text('h3', order.customer_name + ' · ' + order.reference, 'order-name'),
      text('strong', money(order.total_cents), 'order-value'));
    const badges = text('div', '', 'order-badges');
    badges.append(text('span', labels[order.status] || order.status),
      text('span', labels[order.payment_status] || order.payment_status));
    const items = text('ul', '', 'order-products');
    for (const item of order.order_items || []) {
      items.append(text('li', item.quantity + ' × ' + item.product_name));
    }
    card.append(head, badges, items);
    if (order.customer_phone) card.append(text('p', 'Telefone: ' + order.customer_phone));
    if (order.delivery_notes) card.append(text('p', 'Entrega: ' + order.delivery_notes));
    const hint = {
      pending: 'Aguarde o pagamento. Antes de cancelar, confira se o Pix chegou.',
      review: 'Confira o valor no extrato da conta antes de confirmar o Pix.',
      paid: order.status === 'production' ? 'Marque como entregue somente após a entrega.' : 'Confira os sabores e as quantidades antes de iniciar a produção.',
      divergent: 'Verifique a diferença entre o valor do pedido e o pagamento recebido.'
    }[order.payment_status];
    if (hint) card.append(text('p', hint, 'order-hint'));
    if(order.receipt_late)card.append(text('p','Comprovante enviado após o fechamento. Confira a disponibilidade antes de incluir na produção.','panel-notice'));
    for(const receipt of order.payment_receipts||[]){
      if(receipt.validation_status!=='valid')continue;
      const view=text('button','Visualizar comprovante','button button-secondary');view.type='button';
      view.addEventListener('click',async()=>{
        view.disabled=true;
        try{
          const result=await api('/api/admin/receipts/'+receipt.id+'/view',{});
          const link=text('a','Abrir comprovante (link válido por 1 minuto)');link.href=result.url;link.target='_blank';link.rel='noreferrer noopener';
          card.querySelector('.receipt-link')?.remove();link.className='receipt-link';card.append(link);
        }catch(error){panelStatus.textContent=error.message;}finally{view.disabled=false;}
      });card.append(view);
    }
    if(order.payment_status==='review'&&order.status!=='cancelled'){
      const label=text('label','', 'payment-check'),checkbox=document.createElement('input');
      checkbox.type='checkbox';label.append(checkbox,document.createTextNode(' Conferi na conta o Pix de '+money(order.total_cents)+' e posso confirmar esta entrega.'));
      const confirm=text('button','Confirmar Pix recebido','button');confirm.type='button';confirm.disabled=true;
      checkbox.addEventListener('change',()=>confirm.disabled=!checkbox.checked);
      confirm.addEventListener('click',()=>mutate('/api/admin/orders/'+order.id+'/confirm-payment',{},confirm));card.append(label,confirm);
    }
    if(order.payment_status==='paid'&&['confirmed','production'].includes(order.status)){
      if(order.status==='confirmed'){
        const produce=text('button','Colocar em produção','button');produce.type='button';produce.addEventListener('click',()=>mutate('/api/admin/orders/'+order.id+'/status',{status:'production'},produce));card.append(produce);
      }
      const deliver=text('button','Marcar entregue','button');deliver.type='button';deliver.addEventListener('click',()=>mutate('/api/admin/orders/'+order.id+'/status',{status:'delivered'},deliver));card.append(deliver);
    }
    if(order.status==='received'&&order.payment_status==='pending'){
      const cancel=text('button','Cancelar pedido não pago','button button-secondary');cancel.type='button';
      cancel.addEventListener('click',()=>{if(window.confirm('Confira que não houve Pix para este pedido. Cancelar a encomenda sem pagamento?'))mutate('/api/admin/orders/'+order.id+'/status',{status:'cancelled'},cancel);});card.append(cancel);
    }
    orders.append(card);
  }
  filterOrders();
  renderProduction(data);
  renderCash(data);
  panelStatus.textContent = data.cycle ? 'Última atualização às ' + new Date().toLocaleTimeString('pt-BR', {timeZone:'America/Sao_Paulo'}) + ' · Horário de Brasília' : 'O responsável precisa cadastrar a primeira rodada para começar.';
}
async function loadOverview() {
  panelStatus.textContent = 'Carregando…';
  try { render(await api('/api/admin/overview'+(selectedCycle?'?cycle_id='+selectedCycle:''))); }
  catch (error) {
    // Não manter dados privados visíveis após expiração ou perda de autorização.
    if ([401, 403].includes(error.status)) showLogin(error.message);
    else { showLogin(error.message || 'Falha de conexão. Tente novamente.'); }
  }
}
async function mutate(path,body,button){
  button.disabled=true;panelStatus.textContent='Salvando…';
  try{await api(path,body);await loadOverview();}
  catch(error){panelStatus.textContent=error.message||'Falha ao salvar. Tente novamente.';button.disabled=false;}
}
document.querySelector('#cycle-select').addEventListener('change',event=>{selectedCycle=event.target.value;loadOverview();});
document.querySelector('#cycle-form').addEventListener('submit',async event=>{
  event.preventDefault();const button=document.querySelector('#create-cycle');button.disabled=true;
  try{const result=await api('/api/admin/cycles',{delivery_date:event.target.elements.delivery_date.value,status:'draft'});selectedCycle=result.cycle.id;await loadOverview();}
  catch(error){panelStatus.textContent=error.message||'Não foi possível criar a rodada.';}
  finally{button.disabled=false;}
});
form.addEventListener('submit', async event => {
  event.preventDefault(); loginButton.disabled = true; connectionStatus.textContent = 'Entrando…';
  try { await api('/api/auth/login', { email: form.elements.email.value, password: form.elements.password.value }); form.elements.password.value = ''; await loadOverview(); }
  catch (error) { showLogin(error.message || 'Falha de conexão. Tente novamente.'); }
  finally { loginButton.disabled = false; }
});
document.querySelector('#logout-button').addEventListener('click', async () => {
  try { await api('/api/auth/logout', {}); showLogin('Você saiu do painel.'); }
  catch { panelStatus.textContent = 'Não foi possível encerrar a sessão. Confira a conexão e tente sair novamente.'; }
});
document.querySelector('#refresh-button').addEventListener('click', loadOverview);
window.addEventListener('pageshow', event => { if (event.persisted) { showLogin('Conferindo sua sessão…'); start(); } });
async function start() {
  loginButton.disabled = true;
  if (window.location.protocol === 'file:') {
    connectionStatus.textContent = 'Você abriu o painel como arquivo. Abra pelo endereço do site publicado ou pelo servidor local para entrar.';
    return;
  }
  try {
    const health = await api('/api/health');
    if (!health.configured) { connectionStatus.textContent = 'O login está indisponível porque o serviço de autenticação ainda precisa ser configurado.'; return; }
    loginButton.disabled = false;
    try { await api('/api/auth/session'); await loadOverview(); }
    catch (error) { showLogin(error.status === 401 ? 'Use sua conta autorizada para entrar.' : error.message); }
  } catch { connectionStatus.textContent = 'Não foi possível conectar ao servidor. Tente atualizar a página.'; }
}
start();

const familyLinks = [...document.querySelectorAll('.family-jump a')];
function markPanelSection() {
  if (dashboard.hidden) return;
  const current = familyLinks.filter(link => document.querySelector(link.hash).getBoundingClientRect().top <= 140).pop();
  for (const link of familyLinks) {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',markPanelSection,{passive:true});
window.addEventListener('resize',markPanelSection);
