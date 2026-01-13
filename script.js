// Оптимізована база даних
let products = JSON.parse(localStorage.getItem('vt_store_final')) || [];
let user = JSON.parse(localStorage.getItem('vt_user_final')) || null;
let currentCat = "";
let currentViewId = null;

// ЕФЕКТ СМАЙЛИКІВ
function initRain() {
    const container = document.getElementById('emoji-rain');
    const emojis = ["💻", "📱", "🎧", "🎮", "⚡", "🔥"];
    setInterval(() => {
        const e = document.createElement('div');
        e.className = 'emoji-drop';
        e.innerText = emojis[Math.floor(Math.random() * emojis.length)];
        e.style.left = Math.random() * 100 + "vw";
        e.style.animationDuration = Math.random() * 2 + 2 + "s";
        container.appendChild(e);
        setTimeout(() => e.remove(), 4000);
    }, 250);
}
initRain();

window.onload = () => { if(user) updateUI(); };

function updateUI() {
    const status = document.getElementById('auth-status');
    const role = user.isAdmin ? 'ADMIN' : 'USER';
    status.innerHTML = `<button class="btn-cyber" onclick="openProfile()">${role}: ${user.name}</button>`;
}

// БЕЗПЕЧНИЙ ЛОГІН
function loginProcess() {
    const log = document.getElementById('loginInput').value.trim();
    const pass = document.getElementById('passInput').value.trim();

    if (log === "vitalikkup" && pass === "2904") {
        user = { name: "VITALIK", id: "admin_v", isAdmin: true };
    } else {
        user = { name: log || "CyberUser", id: Date.now().toString(), isAdmin: false };
    }
    
    localStorage.setItem('vt_user_final', JSON.stringify(user));
    updateUI();
    closeOverlay('authPage');
}

function logout() {
    localStorage.removeItem('vt_user_final');
    location.reload();
}

// УПРАВЛІННЯ ТОВАРАМИ
function handleSmartSell() {
    if(!user) openOverlay('authPage');
    else openOverlay('createPage');
}

document.getElementById('sellForm').onsubmit = function(e) {
    e.preventDefault();
    const file = document.getElementById('prodImg').files[0];
    const reader = new FileReader();

    reader.onload = (ev) => {
        const newProduct = {
            id: Date.now(),
            uId: user.id,
            title: document.getElementById('prodTitle').value,
            price: document.getElementById('prodPrice').value,
            tg: document.getElementById('prodTG').value.replace('@', ''),
            desc: document.getElementById('prodDesc').value,
            cat: currentCat,
            img: ev.target.result,
            reviews: []
        };
        products.push(newProduct);
        save(); renderGrid(); closeOverlay('createPage'); e.target.reset();
    };
    reader.readAsDataURL(file);
};

function renderGrid() {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = products.filter(p => p.cat === currentCat).map(p => `
        <div class="product-card" onclick="openProduct(${p.id})">
            <img src="${p.img}" loading="lazy">
            <div style="padding:20px">
                <h3 style="margin:0">${p.title}</h3>
                <p style="color:var(--neon); font-weight:bold; margin-top:10px">${p.price} грн</p>
            </div>
        </div>
    `).join('') || '<p style="grid-column:1/-1; text-align:center; opacity:0.5">Відділ порожній</p>';
}

function openProduct(id) {
    currentViewId = id;
    const p = products.find(x => x.id === id);
    document.getElementById('viewTitle').innerText = p.title;
    document.getElementById('viewPrice').innerText = p.price + " ГРН";
    document.getElementById('viewDesc').innerText = p.desc;
    document.getElementById('viewImgBox').innerHTML = `<img src="${p.img}">`;
    
    // ПРЯМЕ ПОСИЛАННЯ В ТГ
    document.getElementById('tgLink').href = `t.me{p.tg}`;
    
    renderReviews();
    openOverlay('viewPage');
}

// ВІДГУКИ З ПЕРЕВІРКОЮ
function postReview(e) {
    e.preventDefault();
    if(!user) return alert("Спершу увійдіть!");
    const p = products.find(x => x.id === currentViewId);
    
    if(p.reviews.some(r => r.uId === user.id)) return alert("Ви вже залишили відгук!");

    const rating = document.querySelector('input[name="stars"]:checked').value;
    p.reviews.push({
        uId: user.id,
        name: user.name,
        text: document.getElementById('revContent').value,
        star: rating
    });
    save(); renderReviews(); e.target.reset();
}

function renderReviews() {
    const p = products.find(x => x.id === currentViewId);
    document.getElementById('reviews-list').innerHTML = p.reviews.map(r => `
        <div class="review-item" style="background:#111; padding:15px; border-radius:15px; margin-bottom:10px; position:relative">
            <strong style="color:var(--neon)">${r.name}</strong> <span style="color:#ffca08">★ ${r.star}</span>
            <p style="margin-top:5px; opacity:0.8">${r.text}</p>
            ${(user && (user.isAdmin || user.id === r.uId)) ? `<button onclick="delReview(${p.id}, '${r.uId}')" style="position:absolute; right:15px; top:15px; color:red; background:none; border:none; cursor:pointer">✕</button>` : ''}
        </div>
    `).join('') || 'Відгуків ще немає';
}

function delReview(pId, uId) {
    const p = products.find(x => x.id === pId);
    p.reviews = p.reviews.filter(r => r.uId !== uId);
    save(); renderReviews();
}

// АДМІН-ФУНКЦІЇ
function openProfile() {
    const list = document.getElementById('admin-product-list');
    const visible = user.isAdmin ? products : products.filter(p => p.uId === user.id);
    
    list.innerHTML = visible.map(p => `
        <div style="display:flex; justify-content:space-between; background:#111; padding:12px; border-radius:10px; margin-bottom:8px">
            <span>${p.title}</span>
            <button onclick="delProd(${p.id})" style="color:red; border:none; background:none; cursor:pointer; font-weight:bold">ВИДАЛИТИ</button>
        </div>
    `).join('') || 'У вас немає товарів';
    
    openOverlay('adminPage');
}

function delProd(id) {
    products = products.filter(p => p.id !== id);
    save(); openProfile(); renderGrid();
}

function changeNickname() {
    const nick = document.getElementById('editNickInput').value.trim();
    if(nick) {
        user.name = nick;
        localStorage.setItem('vt_user_final', JSON.stringify(user));
        updateUI();
        alert("Нік змінено!");
    }
}

function save() { localStorage.setItem('vt_store_final', JSON.stringify(products)); }
function openOverlay(id) { document.getElementById(id).style.display = 'flex'; }
function closeOverlay(id) { document.getElementById(id).style.display = 'none'; }
function showSection(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0,0);
}
function openDept(name) {
    currentCat = name;
    document.getElementById('dept-title').innerText = name;
    renderGrid();
    showSection('dept-page');
}
