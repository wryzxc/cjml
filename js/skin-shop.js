/**
 * 皮肤商店 - 核心逻辑
 * 实现：皮肤列表、购买、装备、数据持久化
 */

class SkinShop {
    constructor() {
        this._storageKey = 'supermario_skins_v1';
        this._coinsKey = 'supermario_coins';
        this._ownedSkins = new Set();
        this._equippedSkins = {};
        this._totalCoins = 0;
        this._currentTab = 'mario';
        this._selectedSkin = null;
        this._isProcessing = false;
        this._initialized = false;
        this._domCache = new Map();
    }

    initAuto() {
        if (this._initialized) return;
        this._loadData();
        this._initDomCache();
        this._setupEventListeners();
        this.setupShopButtonListener();
        this._initialized = true;
    }

    init() {
        if (this._initialized) return;
        this._loadData();
        this._initDomCache();
        this._setupEventListeners();
        this.setupShopButtonListener();
        this._renderShop();
        this._initialized = true;
    }

    _initDomCache() {
        const ids = [
            'skin-shop', 'skin-detail', 'shop-gold-display', 'shop-skins',
            'shop-close-btn', 'detail-close-btn', 'detail-name', 'detail-rarity',
            'detail-desc', 'detail-price-value', 'detail-buy-btn', 'detail-equip-btn',
            'detail-message', 'skin-preview-canvas'
        ];
        ids.forEach(id => {
            this._domCache.set(id, document.getElementById(id));
        });
        this._domCache.set('tabs', document.querySelectorAll('.tab-btn'));
    }

    _setupEventListeners() {
        const shopCloseBtn = this._domCache.get('shop-close-btn');
        if (shopCloseBtn) {
            shopCloseBtn.addEventListener('click', () => this.closeShop());
        }
        const detailCloseBtn = this._domCache.get('detail-close-btn');
        if (detailCloseBtn) {
            detailCloseBtn.addEventListener('click', () => this.closeDetail());
        }
        this._domCache.get('tabs').forEach(btn => {
            btn.addEventListener('click', (e) => this._switchTab(e.target.dataset.tab));
        });
        const buyBtn = this._domCache.get('detail-buy-btn');
        if (buyBtn) {
            buyBtn.addEventListener('click', () => this._handleBuy());
        }
        const equipBtn = this._domCache.get('detail-equip-btn');
        if (equipBtn) {
            equipBtn.addEventListener('click', () => this._handleEquip());
        }
    }

    setupShopButtonListener() {
        const shopBtn = document.getElementById('shop-btn');
        if (shopBtn) {
            shopBtn.removeEventListener('click', this._openShopHandler);
            this._openShopHandler = () => this.openShop();
            shopBtn.addEventListener('click', this._openShopHandler);
        }
    }

    _loadData() {
        try {
            const skinData = localStorage.getItem(this._storageKey);
            if (skinData) {
                const parsed = JSON.parse(skinData);
                this._ownedSkins = new Set(parsed.owned || []);
                this._equippedSkins = parsed.equipped || {};
            }
            const coins = localStorage.getItem(this._coinsKey);
            this._totalCoins = coins ? parseInt(coins, 10) : 0;
        } catch (e) {
            console.error('Load skin data failed:', e);
            this._ownedSkins = new Set();
            this._equippedSkins = {};
            this._totalCoins = 0;
        }
    }

    _saveData() {
        try {
            const data = {
                owned: Array.from(this._ownedSkins),
                equipped: this._equippedSkins
            };
            localStorage.setItem(this._storageKey, JSON.stringify(data));
            localStorage.setItem(this._coinsKey, String(this._totalCoins));
        } catch (e) {
            console.error('Save skin data failed:', e);
        }
    }

    openShop() {
        this.init();
        const shopEl = this._domCache.get('skin-shop');
        if (shopEl) {
            shopEl.classList.remove('hidden');
        }
        this._updateBalanceDisplay();
        this._renderShop();
    }

    closeShop() {
        const shopEl = this._domCache.get('skin-shop');
        if (shopEl) {
            shopEl.classList.add('hidden');
        }
        this.closeDetail();
    }

    openDetail(skinId) {
        const skin = SKINS.find(s => s.id === skinId);
        if (!skin) return;
        this._selectedSkin = skin;
        const detailEl = this._domCache.get('skin-detail');
        if (detailEl) {
            detailEl.classList.remove('hidden');
        }
        this._renderDetail(skin);
    }

    closeDetail() {
        const detailEl = this._domCache.get('skin-detail');
        if (detailEl) {
            detailEl.classList.add('hidden');
        }
        this._selectedSkin = null;
        this._hideMessage();
    }

    _switchTab(tab) {
        this._currentTab = tab;
        this._domCache.get('tabs').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });
        this._renderShop();
    }

    _updateBalanceDisplay() {
        const goldEl = this._domCache.get('shop-gold-display');
        if (goldEl) {
            goldEl.textContent = String(this._totalCoins).padStart(6, '0');
        }
    }

    _renderShop() {
        const container = this._domCache.get('shop-skins');
        if (!container) return;
        const skins = SKINS.filter(s => s.category === this._currentTab);
        container.innerHTML = '';
        skins.forEach(skin => {
            const card = this._createSkinCard(skin);
            container.appendChild(card);
        });
    }

    _createSkinCard(skin) {
        const card = document.createElement('div');
        card.className = 'skin-card';
        card.dataset.skinId = skin.id;

        const owned = this._ownedSkins.has(skin.id);
        const equipped = this._equippedSkins[skin.category] === skin.id;

        const rarityConfig = SKIN_RARITY_CONFIG[skin.rarity];

        card.innerHTML = `
            <div class="skin-preview">
                <canvas data-skin-canvas="${skin.id}" width="100" height="100"></canvas>
                ${owned ? `<span class="skin-badge ${equipped ? 'equipped' : 'owned'}">${equipped ? '已装备' : '已拥有'}</span>` : ''}
            </div>
            <div class="skin-info">
                <div class="skin-name">${skin.name}</div>
                <span class="skin-rarity ${skin.rarity}">${rarityConfig.label}</span>
                <div class="skin-price ${skin.price === 0 ? 'free' : ''}">
                    <span>🪙</span>
                    <span>${skin.price === 0 ? '免费' : skin.price}</span>
                </div>
            </div>
        `;

        card.addEventListener('click', () => this.openDetail(skin.id));

        requestAnimationFrame(() => {
            const canvas = card.querySelector(`canvas[data-skin-canvas="${skin.id}"]`);
            if (canvas) {
                this._renderSkinPreview(canvas, skin);
            }
        });

        return card;
    }

    _renderDetail(skin) {
        const owned = this._ownedSkins.has(skin.id);
        const equipped = this._equippedSkins[skin.category] === skin.id;
        const rarityConfig = SKIN_RARITY_CONFIG[skin.rarity];

        const nameEl = this._domCache.get('detail-name');
        if (nameEl) nameEl.textContent = skin.name;

        const rarityEl = this._domCache.get('detail-rarity');
        if (rarityEl) {
            rarityEl.textContent = rarityConfig.label;
            rarityEl.className = `detail-rarity skin-rarity ${skin.rarity}`;
        }

        const descEl = this._domCache.get('detail-desc');
        if (descEl) descEl.textContent = skin.description;

        const priceEl = this._domCache.get('detail-price-value');
        if (priceEl) {
            priceEl.textContent = skin.price === 0 ? '免费' : skin.price;
            priceEl.parentElement.className = `detail-price ${skin.price === 0 ? 'skin-price free' : ''}`;
        }

        const buyBtn = this._domCache.get('detail-buy-btn');
        const equipBtn = this._domCache.get('detail-equip-btn');

        if (buyBtn) {
            buyBtn.classList.toggle('hidden', owned);
        }
        if (equipBtn) {
            equipBtn.classList.toggle('hidden', !owned);
            const icon = equipBtn.querySelector('.btn-icon');
            if (icon) {
                icon.textContent = equipped ? '✓' : '👕';
            }
            equipBtn.querySelector('.btn-text') || equipBtn.childNodes.length > 1;
            equipBtn.innerHTML = `<span class="btn-icon">${equipped ? '✓' : '👕'}</span> ${equipped ? '已装备' : '装备'}`;
        }

        this._hideMessage();

        const previewCanvas = this._domCache.get('skin-preview-canvas');
        if (previewCanvas) {
            this._renderSkinPreview(previewCanvas, skin, 200);
        }
    }

    _renderSkinPreview(canvas, skin, size = 100) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, size, size);

        if (skin.category === 'mario') {
            this._drawMarioPreview(ctx, skin.colors, size);
        } else if (skin.category === 'goomba') {
            this._drawGoombaPreview(ctx, skin.colors, size);
        } else if (skin.category === 'koopa') {
            this._drawKoopaPreview(ctx, skin.colors, size);
        } else if (skin.category === 'blocks') {
            this._drawBlockPreview(ctx, skin.colors, size);
        } else if (skin.category === 'effects') {
            this._drawStarPreview(ctx, skin.colors, size);
        }
    }

    _drawMarioPreview(ctx, colors, size) {
        const scale = size / 100;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colors.hat;
        ctx.fillRect(35, 10, 30, 15);
        ctx.fillStyle = colors.skin;
        ctx.fillRect(30, 25, 40, 20);
        ctx.fillStyle = colors.shirt;
        ctx.fillRect(25, 45, 50, 15);
        ctx.fillStyle = colors.overalls;
        ctx.fillRect(25, 60, 50, 20);
        ctx.fillStyle = colors.shoes;
        ctx.fillRect(20, 80, 25, 12);
        ctx.fillRect(55, 80, 25, 12);
        ctx.fillStyle = colors.gloves;
        ctx.fillRect(15, 50, 15, 15);
        ctx.fillRect(70, 50, 15, 15);
        ctx.restore();
    }

    _drawGoombaPreview(ctx, colors, size) {
        const scale = size / 100;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colors.foot;
        ctx.fillRect(30, 75, 15, 15);
        ctx.fillRect(55, 75, 15, 15);
        ctx.fillStyle = colors.body;
        ctx.fillRect(25, 45, 50, 35);
        ctx.fillStyle = colors.head;
        ctx.beginPath();
        ctx.arc(50, 35, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.eye;
        ctx.fillRect(38, 30, 8, 8);
        ctx.fillRect(54, 30, 8, 8);
        ctx.restore();
    }

    _drawKoopaPreview(ctx, colors, size) {
        const scale = size / 100;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colors.shell;
        ctx.beginPath();
        ctx.ellipse(50, 55, 25, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.body;
        ctx.fillRect(30, 40, 40, 30);
        ctx.fillStyle = colors.head;
        ctx.beginPath();
        ctx.arc(50, 30, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.eye;
        ctx.fillRect(42, 25, 8, 8);
        ctx.fillStyle = colors.foot;
        ctx.fillRect(35, 75, 12, 15);
        ctx.fillRect(53, 75, 12, 15);
        ctx.restore();
    }

    _drawBlockPreview(ctx, colors, size) {
        const scale = size / 100;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colors.base;
        ctx.fillRect(15, 15, 70, 70);
        ctx.strokeStyle = colors.line;
        ctx.lineWidth = 2;
        ctx.strokeRect(15, 15, 70, 70);
        ctx.fillStyle = colors.detail;
        ctx.fillRect(20, 20, 28, 28);
        ctx.fillRect(52, 20, 28, 28);
        ctx.fillRect(20, 52, 28, 28);
        ctx.fillRect(52, 52, 28, 28);
        ctx.restore();
    }

    _drawStarPreview(ctx, colors, size) {
        const scale = size / 100;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colors.primary;
        this._drawStar(ctx, 50, 50, 5, 30, 15);
        ctx.fillStyle = colors.secondary;
        this._drawStar(ctx, 50, 50, 5, 20, 10);
        ctx.fillStyle = colors.glow;
        this._drawStar(ctx, 50, 50, 5, 10, 5);
        ctx.restore();
    }

    _drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;
            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
    }

    _handleBuy() {
        if (this._isProcessing || !this._selectedSkin) return;
        const skin = this._selectedSkin;
        if (this._ownedSkins.has(skin.id)) {
            this._showMessage('你已经拥有该皮肤！', 'error');
            return;
        }
        if (this._totalCoins < skin.price) {
            this._showMessage('金币不足！还需要 ' + (skin.price - this._totalCoins) + ' 金币', 'error');
            return;
        }
        this._isProcessing = true;
        this._disableBuyButton();

        setTimeout(() => {
            this._totalCoins -= skin.price;
            this._ownedSkins.add(skin.id);
            if (!this._equippedSkins[skin.category]) {
                this._equippedSkins[skin.category] = skin.id;
            }
            this._saveData();
            this._updateBalanceDisplay();
            this._renderShop();
            this._renderDetail(skin);
            this._showMessage('购买成功！皮肤已解锁', 'success');
            this._isProcessing = false;
            this._enableBuyButton();
        }, 300);
    }

    _handleEquip() {
        if (!this._selectedSkin) return;
        const skin = this._selectedSkin;
        if (!this._ownedSkins.has(skin.id)) {
            this._showMessage('请先购买该皮肤', 'error');
            return;
        }
        const equipped = this._equippedSkins[skin.category] === skin.id;
        if (equipped) {
            delete this._equippedSkins[skin.category];
            this._showMessage('已取消装备', 'success');
        } else {
            this._equippedSkins[skin.category] = skin.id;
            this._showMessage('装备成功！', 'success');
        }
        this._saveData();
        this._renderShop();
        this._renderDetail(skin);
    }

    _showMessage(text, type) {
        const msgEl = this._domCache.get('detail-message');
        if (msgEl) {
            msgEl.textContent = text;
            msgEl.className = `detail-message ${type}`;
            msgEl.classList.remove('hidden');
        }
    }

    _hideMessage() {
        const msgEl = this._domCache.get('detail-message');
        if (msgEl) {
            msgEl.classList.add('hidden');
        }
    }

    _disableBuyButton() {
        const btn = this._domCache.get('detail-buy-btn');
        if (btn) {
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.style.pointerEvents = 'none';
        }
    }

    _enableBuyButton() {
        const btn = this._domCache.get('detail-buy-btn');
        if (btn) {
            btn.disabled = false;
            btn.style.opacity = '';
            btn.style.pointerEvents = '';
        }
    }

    getCoins() {
        return this._totalCoins;
    }

    addCoins(amount) {
        this._totalCoins += amount;
        this._saveData();
        this._updateBalanceDisplay();
    }

    spendCoins(amount) {
        if (this._totalCoins >= amount) {
            this._totalCoins -= amount;
            this._saveData();
            return true;
        }
        return false;
    }

    isSkinOwned(skinId) {
        return this._ownedSkins.has(skinId);
    }

    isSkinEquipped(category) {
        return !!this._equippedSkins[category];
    }

    getEquippedSkin(category) {
        const skinId = this._equippedSkins[category];
        if (!skinId) return null;
        return SKINS.find(s => s.id === skinId) || null;
    }

    getOwnedSkins() {
        return SKINS.filter(s => this._ownedSkins.has(s.id));
    }
}

const skinShop = new SkinShop();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => skinShop.initAuto());
} else {
    skinShop.initAuto();
}
