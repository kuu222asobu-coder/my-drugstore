const STORAGE_KEY = 'smart-drugstore-db';

let items = [];

// Initial Mock Data
const initialData = [
  { id: 1710000001, name: "歯磨き粉", category: "日用品", lastPrice: 298, buyToday: true },
  { id: 1710000002, name: "シャンプー", category: "日用品", lastPrice: 598, buyToday: false },
  { id: 1710000003, name: "洗剤", category: "日用品", lastPrice: 398, buyToday: true },
  { id: 1710000004, name: "ビタミン剤", category: "健康", lastPrice: 980, buyToday: false },
];

function loadData() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    items = JSON.parse(data);
  } else {
    items = [...initialData];
    saveData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// DOM Elements
const viewMain = document.getElementById('view-main');
const viewShopping = document.getElementById('view-shopping');
const itemListContainer = document.getElementById('item-list-container');
const shoppingBuyTodayList = document.getElementById('shopping-buy-today-list');
const shoppingOtherList = document.getElementById('shopping-other-list');
const todayCount = document.getElementById('today-count');
const btnStartShopping = document.getElementById('btn-start-shopping');
const btnExitShopping = document.getElementById('btn-exit-shopping');

// Modal Elements
const modalOverlay = document.getElementById('purchase-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const purchaseForm = document.getElementById('purchase-form');
const purchasePriceInput = document.getElementById('purchase-price');
const modalItemName = document.getElementById('modal-item-name');
const modalItemCategory = document.getElementById('modal-item-category');
const modalLastPrice = document.getElementById('modal-last-price');

// Form Elements
const addItemForm = document.getElementById('add-item-form');
const newItemName = document.getElementById('new-item-name');
const newItemCategory = document.getElementById('new-item-category');

let currentActiveItemId = null;

// Initialization
function init() {
  loadData();
  renderMainList();
  
  // Event Listeners
  btnStartShopping.addEventListener('click', () => switchView('shopping'));
  btnExitShopping.addEventListener('click', () => switchView('main'));
  
  addItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addNewItem();
  });

  btnCloseModal.addEventListener('click', closeModal);
  purchaseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handlePurchase();
  });
}

// View Management
function switchView(viewName) {
  if (viewName === 'shopping') {
    renderShoppingMode();
    viewMain.classList.remove('active');
    viewShopping.classList.add('active');
  } else {
    renderMainList();
    viewShopping.classList.remove('active');
    viewMain.classList.add('active');
  }
}

// Formatter
function formatPrice(price) {
  if (price === null || price === undefined) return '記録なし';
  return `¥${price.toLocaleString()}`;
}

// Render Main List
function renderMainList() {
  itemListContainer.innerHTML = '';
  
  if (items.length === 0) {
    itemListContainer.innerHTML = '<p style="text-align:center;color:var(--text-muted);margin-top:20px;">商品がありません。追加してください。</p>';
    return;
  }

  // Sort by category, then name
  const sorted = [...items].sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });

  sorted.forEach(item => {
    const card = document.createElement('div');
    card.className = `item-card ${item.buyToday ? 'is-buying' : ''}`;
    
    // Checkbox icon
    const checkIcon = item.buyToday 
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
      : '';

    card.innerHTML = `
      <div class="item-checkbox" data-id="${item.id}">
        ${checkIcon}
      </div>
      <div class="item-info">
        <div class="item-header">
          <span class="item-name">${item.name}</span>
          <span class="item-category">${item.category}</span>
        </div>
        <div class="item-price">直近: ${formatPrice(item.lastPrice)}</div>
      </div>
    `;

    // Toggle logic
    const checkbox = card.querySelector('.item-checkbox');
    checkbox.addEventListener('click', () => {
      toggleBuyToday(item.id);
    });

    itemListContainer.appendChild(card);
  });
}

// Render Shopping Mode
function renderShoppingMode() {
  const buyTodayItems = items.filter(i => i.buyToday);
  const otherItems = items.filter(i => !i.buyToday);

  todayCount.textContent = `今日買うもの (${buyTodayItems.length})`;

  // Render Buy Today List
  shoppingBuyTodayList.innerHTML = '';
  if (buyTodayItems.length === 0) {
    shoppingBuyTodayList.innerHTML = '<p class="muted-item" style="padding:0;">買うものは全て揃いました✨</p>';
  } else {
    buyTodayItems.forEach(item => {
      const card = document.createElement('div');
      card.className = 'task-card';
      card.innerHTML = `
        <div class="task-name">${item.name}</div>
        <div class="task-meta">
          <span>${item.category} | 前回: ${formatPrice(item.lastPrice)}</span>
          <span class="tap-hint">
            金額入力
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </span>
        </div>
      `;
      card.addEventListener('click', () => openModal(item));
      shoppingBuyTodayList.appendChild(card);
    });
  }

  // Render Other Items
  shoppingOtherList.innerHTML = '';
  otherItems.forEach(item => {
    const el = document.createElement('div');
    el.className = 'muted-item';
    el.textContent = `${item.name}  (前回: ${formatPrice(item.lastPrice)})`;
    shoppingOtherList.appendChild(el);
  });
}

// Actions
function toggleBuyToday(id) {
  const item = items.find(i => i.id === id);
  if (item) {
    item.buyToday = !item.buyToday;
    saveData();
    // Only re-render the view we are currently on
    if (viewMain.classList.contains('active')) {
      renderMainList();
    } else {
      renderShoppingMode();
    }
  }
}

function addNewItem() {
  const name = newItemName.value.trim();
  const category = newItemCategory.value;
  
  if (!name) return;

  const newItem = {
    id: Date.now(),
    name,
    category,
    lastPrice: null,
    buyToday: true // Usually if you add it, you want to buy it
  };

  items.unshift(newItem);
  saveData();
  renderMainList();
  
  // Clear input
  newItemName.value = '';
  newItemName.blur(); // Dismiss mobile keyboard
}

// Modal Handling
function openModal(item) {
  currentActiveItemId = item.id;
  
  modalItemName.textContent = item.name;
  modalItemCategory.textContent = item.category;
  
  if (item.lastPrice) {
    modalLastPrice.textContent = `※前回購入金額: ¥${item.lastPrice}`;
    modalLastPrice.style.display = 'block';
  } else {
    modalLastPrice.style.display = 'none';
  }

  purchasePriceInput.value = ''; // Reset
  
  modalOverlay.classList.add('active');
  
  setTimeout(() => {
    purchasePriceInput.focus();
  }, 100);
}

function closeModal() {
  modalOverlay.classList.remove('active');
  currentActiveItemId = null;
}

function handlePurchase() {
  if (!currentActiveItemId) return;
  
  const priceVal = purchasePriceInput.value;
  if (!priceVal) return;

  const item = items.find(i => i.id === currentActiveItemId);
  if (item) {
    item.lastPrice = parseInt(priceVal, 10);
    item.buyToday = false; // Check it off
    saveData();
    renderShoppingMode();
  }
  
  closeModal();
}

// Let's go!
init();
