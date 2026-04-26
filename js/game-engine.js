/**
 * 超级玛丽网页版 - 游戏引擎核心
 * 实现Canvas渲染、物理引擎、碰撞检测、输入管理等核心功能
 */

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = 1920;
        this.height = 1080;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.fps = 60;
        this.frameTime = 1000 / this.fps;
        this.lastTime = 0;
        this.deltaTime = 0;
        this.running = false;
        this.paused = false;
        this.animationId = null;
        this.camera = { x: 0, y: 0 };
        this.gravity = 0.6;
        this.friction = 0.85;
        this.input = new InputManager();
        this.stateManager = new StateManager();
        this.particleSystem = new ParticleSystem();
        this.soundManager = new SoundManager();
        this.saveManager = new SaveManager();
        this.perfMonitor = new PerformanceMonitor();
        this.spatialHash = new SpatialHash(120);
        this.frustum = new FrustumCulling(this.camera, { width: this.width, height: this.height });
        this.adaptiveAnim = new AdaptiveAnimation();
        this.renderBatch = new RenderBatch();
        this.isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (this.isMobile) {
            this.fps = 45;
            this.frameTime = 1000 / this.fps;
        }
    }

    init() {
        this.setupCanvas();
        this.input.init();
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.perfMonitor.init();
    }

    setupCanvas() {
        this.ctx.imageSmoothingEnabled = false;
    }

    resize() {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.paused = false;
        this.lastTime = performance.now();
        this.gameLoop(this.lastTime);
    }

    pause() {
        this.paused = true;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    resume() {
        if (!this.paused) return;
        this.paused = false;
        this.lastTime = performance.now();
        this.gameLoop(this.lastTime);
    }

    stop() {
        this.running = false;
        this.paused = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    gameLoop(currentTime) {
        if (!this.running) return;
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
        this.deltaTime = currentTime - this.lastTime;
        if (this.deltaTime >= this.frameTime) {
            this.perfMonitor.startFrame();
            this.lastTime = currentTime - (this.deltaTime % this.frameTime);
            this.update();
            this.perfMonitor.endUpdate();
            this.render();
            this.perfMonitor.endRender();
        }
    }

    update() {
        if (this.paused || !this.running) return;
        this.input.update();
        if (this.currentScene) {
            this.currentScene.update();
        }
        this.particleSystem.update();
    }

    render() {
        if (!this.running) return;
        this.ctx.clearRect(0, 0, this.width, this.height);
        if (this.currentScene) {
            this.ctx.save();
            this.ctx.translate(-this.camera.x, -this.camera.y);
            this.currentScene.render(this.ctx);
            this.particleSystem.render(this.ctx);
            this.ctx.restore();
        }
        this.perfMonitor.render(this.ctx);
    }

    setScene(scene) {
        this.currentScene = scene;
        this.camera.x = 0;
        this.camera.y = 0;
    }

    updateCamera(target) {
        if (!target) return;
        const targetX = target.x - this.width / 3;
        const targetY = target.y - this.height / 2;
        this.camera.x += (targetX - this.camera.x) * 0.1;
        this.camera.y += (targetY - this.camera.y) * 0.1;
        this.camera.x = Math.max(0, this.camera.x);
        this.camera.y = Math.max(-100, Math.min(100, this.camera.y));
    }

    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    checkCollisionPlatform(entity, platform) {
        const prevBottom = entity.y + entity.height - entity.vy;
        if (entity.x + entity.width > platform.x && 
            entity.x < platform.x + platform.width &&
            entity.y + entity.height >= platform.y &&
            prevBottom <= platform.y + 5) {
            return 'top';
        }
        if (entity.x + entity.width > platform.x && 
            entity.x < platform.x + platform.width &&
            entity.y <= platform.y + platform.height &&
            entity.y + entity.height > platform.y + platform.height) {
            return 'bottom';
        }
        const prevRight = entity.x + entity.width - entity.vx;
        const prevLeft = entity.x - entity.vx;
        if (entity.y + entity.height > platform.y + 4 &&
            entity.y < platform.y + platform.height - 4) {
            if (prevRight <= platform.x + 2 && entity.x + entity.width > platform.x) {
                return 'left';
            }
            if (prevLeft >= platform.x + platform.width - 2 && entity.x < platform.x + platform.width) {
                return 'right';
            }
        }
        return null;
    }
}

class InputManager {
    constructor() {
        this.keys = Object.create(null);
        this.justPressed = Object.create(null);
        this.touchKeys = Object.create(null);
        this._keyDownHandler = null;
        this._keyUpHandler = null;
        this._touchHandlers = new Map();
        this._lastInputTime = 0;
        this._inputLatency = 0;
    }

    init() {
        this._keyDownHandler = (e) => {
            if (!this.keys[e.code]) {
                this.justPressed[e.code] = true;
                const now = performance.now();
                this._lastInputTime = now;
            }
            this.keys[e.code] = true;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyZ'].includes(e.code)) {
                e.preventDefault();
            }
        };
        this._keyUpHandler = (e) => {
            this.keys[e.code] = false;
            delete this.justPressed[e.code];
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }
        };
        document.addEventListener('keydown', this._keyDownHandler, { passive: false });
        document.addEventListener('keyup', this._keyUpHandler, { passive: false });
        this.setupMobileControls();
    }

    destroy() {
        if (this._keyDownHandler) {
            document.removeEventListener('keydown', this._keyDownHandler);
        }
        if (this._keyUpHandler) {
            document.removeEventListener('keyup', this._keyUpHandler);
        }
        this._touchHandlers.forEach((handlers, element) => {
            handlers.forEach(({ event, handler }) => {
                element.removeEventListener(event, handler);
            });
        });
        this._touchHandlers.clear();
    }

    setupMobileControls() {
        const buttons = [
            { id: 'mobile-left', key: 'ArrowLeft' },
            { id: 'mobile-right', key: 'ArrowRight' },
            { id: 'mobile-down', key: 'ArrowDown' },
            { id: 'mobile-jump', key: 'Space' },
            { id: 'mobile-run', key: 'ShiftLeft' }
        ];
        buttons.forEach(btn => {
            const element = document.getElementById(btn.id);
            if (!element) return;
            const handlers = [];
            const onTouchStart = (e) => {
                e.preventDefault();
                this.keys[btn.key] = true;
                this.justPressed[btn.key] = true;
                this._lastInputTime = performance.now();
            };
            const onTouchEnd = (e) => {
                e.preventDefault();
                this.keys[btn.key] = false;
            };
            element.addEventListener('touchstart', onTouchStart, { passive: false });
            element.addEventListener('touchend', onTouchEnd, { passive: false });
            element.addEventListener('touchcancel', onTouchEnd, { passive: false });
            this._touchHandlers.set(element, [
                { event: 'touchstart', handler: onTouchStart },
                { event: 'touchend', handler: onTouchEnd },
                { event: 'touchcancel', handler: onTouchEnd }
            ]);
        });
    }

    update() {
        const toClear = [];
        for (const key in this.justPressed) {
            if (this.justPressed[key] === true && this.keys[key] === false) {
                toClear.push(key);
            }
        }
        for (const key of toClear) {
            delete this.justPressed[key];
        }
    }

    isPressed(key) {
        return this.keys[key] === true;
    }

    isJustPressed(key) {
        if (this.justPressed[key] === true) {
            delete this.justPressed[key];
            return true;
        }
        return false;
    }

    isMobile() {
        return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    getInputLatency() {
        return this._inputLatency;
    }

    reset() {
        for (const key in this.keys) {
            delete this.keys[key];
        }
        for (const key in this.justPressed) {
            delete this.justPressed[key];
        }
    }
}

class StateManager {
    constructor() {
        this.currentState = 'MENU';
        this._domCache = new Map();
        this._initialized = false;
    }

    _initDomCache() {
        if (this._initialized) return;
        this._domCache.set('start-menu', document.getElementById('start-menu'));
        this._domCache.set('pause-menu', document.getElementById('pause-menu'));
        this._domCache.set('gameover-menu', document.getElementById('gameover-menu'));
        this._domCache.set('hud', document.getElementById('hud'));
        this._domCache.set('mobile', document.getElementById('mobile-controls'));
        this._initialized = true;
    }

    setState(state) {
        this._initDomCache();
        this.currentState = state;
        this._applyState(state);
    }

    getState() {
        return this.currentState;
    }

    _applyState(state) {
        const elStart = this._domCache.get('start-menu');
        const elPause = this._domCache.get('pause-menu');
        const elGameover = this._domCache.get('gameover-menu');
        const elHud = this._domCache.get('hud');
        const elMobile = this._domCache.get('mobile');
        if (elStart) elStart.classList.toggle('hidden', state !== 'MENU');
        if (elPause) elPause.classList.toggle('hidden', state !== 'PAUSED');
        if (elGameover) elGameover.classList.toggle('hidden', state !== 'GAMEOVER');
        if (elHud) elHud.classList.toggle('hidden', state !== 'PLAYING');
        if (elMobile) elMobile.classList.toggle('hidden', state !== 'PLAYING');
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
        this._pool = [];
        this._maxParticles = 150;
        this._maxPerEmit = 20;
        this._batchCache = new Map();
    }

    emit(x, y, type, count = 10) {
        const actualCount = Math.min(count, this._maxPerEmit);
        for (let i = 0; i < actualCount; i++) {
            if (this.particles.length >= this._maxParticles) {
                this._recycleOldest();
            }
            const particle = this._pool.length > 0 ? this._pool.pop() : {};
            particle.x = x + (Math.random() - 0.5) * 10;
            particle.y = y + (Math.random() - 0.5) * 10;
            particle.vx = (Math.random() - 0.5) * 8;
            particle.vy = (Math.random() - 1) * 6;
            particle.life = 30 + Math.random() * 20;
            particle.maxLife = 50;
            particle.type = type;
            particle.size = 2 + Math.random() * 4;
            particle.color = ParticleSystem._getParticleColor(type);
            this.particles.push(particle);
        }
    }

    _recycleOldest() {
        if (this.particles.length > 0) {
            const oldest = this.particles.shift();
            if (oldest) this._pool.push(oldest);
        }
    }

    static _getParticleColor(type) {
        const colors = {
            coin: '#FFD700',
            brick: '#C84C09',
            enemy: '#8B4513',
            powerup: '#FF6347',
            star: '#FFFF00'
        };
        return colors[type] || '#fff';
    }

    update() {
        let i = this.particles.length;
        while (i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.3;
            p.life--;
            if (p.life <= 0) {
                this._pool.push(this.particles.splice(i, 1)[0]);
            }
        }
    }

    render(ctx) {
        if (this.particles.length === 0) return;
        this._batchCache.clear();
        for (const p of this.particles) {
            const alpha = p.life / p.maxLife;
            const batchKey = p.color + '_' + (Math.round(alpha * 10) / 10).toFixed(1);
            let batch = this._batchCache.get(batchKey);
            if (!batch) {
                batch = [];
                this._batchCache.set(batchKey, batch);
            }
            batch.push(p);
        }
        this._batchCache.forEach((batch, key) => {
            const [color, alphaStr] = key.split('_');
            ctx.globalAlpha = parseFloat(alphaStr);
            ctx.fillStyle = color;
            for (const p of batch) {
                ctx.fillRect(p.x, p.y, p.size, p.size);
            }
        });
        ctx.globalAlpha = 1;
    }

    getCount() {
        return this.particles.length;
    }

    clear() {
        while (this.particles.length > 0) {
            this._pool.push(this.particles.pop());
        }
        this._batchCache.clear();
    }

    resetMax(max) {
        this._maxParticles = Math.max(50, max);
    }
}

class SoundManager {
    constructor() {
        this.sounds = {};
        this.enabled = true;
        this.volume = 0.3;
    }

    play(name) {
        if (!this.enabled || !this.sounds[name]) return;
        const sound = this.sounds[name];
        sound.currentTime = 0;
        sound.volume = this.volume;
        sound.play().catch(() => {});
    }

    stop(name) {
        if (!this.sounds[name]) return;
        this.sounds[name].pause();
        this.sounds[name].currentTime = 0;
    }

    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
    }

    toggle() {
        this.enabled = !this.enabled;
    }
}

class SaveManager {
    constructor() {
        this._saveKey = 'supermario_save_v2';
        this._maxSaveSize = 5 * 1024 * 1024;
        this._supportedVersion = '2.0';
    }

    save(data) {
        try {
            if (!data || typeof data !== 'object') {
                console.warn('Invalid save data');
                return false;
            }
            const saveData = {
                version: this._supportedVersion,
                timestamp: Date.now(),
                checksum: this._generateChecksum(data),
                data: data
            };
            const serialized = JSON.stringify(saveData);
            if (serialized.length > this._maxSaveSize) {
                console.warn('Save data too large');
                return false;
            }
            localStorage.setItem(this._saveKey, serialized);
            return true;
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                console.error('Storage quota exceeded');
                this._cleanupOldSaves();
            } else {
                console.error('Save failed:', e);
            }
            return false;
        }
    }

    load() {
        try {
            const raw = localStorage.getItem(this._saveKey);
            if (!raw) return null;
            const save = JSON.parse(raw);
            if (!save || !save.data) return null;
            if (save.version !== this._supportedVersion) {
                console.warn('Incompatible save version:', save.version);
                return null;
            }
            const checksum = this._generateChecksum(save.data);
            if (checksum !== save.checksum) {
                console.warn('Save data corrupted');
                return null;
            }
            return save.data;
        } catch (e) {
            console.error('Load failed:', e);
            return null;
        }
    }

    hasSave() {
        try {
            return localStorage.getItem(this._saveKey) !== null;
        } catch (e) {
            return false;
        }
    }

    deleteSave() {
        try {
            localStorage.removeItem(this._saveKey);
        } catch (e) {
            console.error('Delete save failed:', e);
        }
    }

    _generateChecksum(data) {
        const json = JSON.stringify(data);
        let hash = 0;
        for (let i = 0; i < json.length; i++) {
            const char = json.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }

    _cleanupOldSaves() {
        try {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith('supermario_save') && key !== this._saveKey) {
                    localStorage.removeItem(key);
                }
            });
        } catch (e) {
            console.error('Cleanup failed:', e);
        }
    }

    getSaveInfo() {
        try {
            const raw = localStorage.getItem(this._saveKey);
            if (!raw) return null;
            const save = JSON.parse(raw);
            return {
                version: save.version,
                timestamp: save.timestamp,
                hasData: !!save.data
            };
        } catch (e) {
            return null;
        }
    }
}

class SpriteRenderer {
    constructor() {
        this.spriteCache = {};
    }

    drawMario(ctx, x, y, frame, state = 'small', direction = 1, action = 'idle') {
        ctx.save();
        const mw = state === 'big' ? 40 : 32;
        const mh = state === 'big' ? 50 : 32;
        const cx = x + mw / 2;
        ctx.translate(cx, y);
        if (direction < 0) ctx.scale(-1, 1);
        ctx.translate(-mw / 2, 0);

        const hatColor = state === 'fire' ? '#FFFFFF' : '#E73C3C';
        const shirtColor = state === 'fire' ? '#E73C3C' : '#6B4226';

        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        ctx.fillStyle = hatColor;
        ctx.fillRect(6, 0, 20, 8);
        ctx.fillRect(2, 4, 28, 6);
        ctx.strokeRect(2, 4, 28, 6);

        ctx.fillStyle = '#FFA07A';
        ctx.fillRect(4, 10, 24, 10);
        ctx.strokeRect(4, 10, 24, 10);

        ctx.fillStyle = '#000';
        ctx.fillRect(18, 12, 5, 5);

        ctx.fillStyle = shirtColor;
        const bodyH = state === 'big' ? 16 : 8;
        ctx.fillRect(4, 20, 24, bodyH);
        ctx.strokeRect(4, 20, 24, bodyH);

        ctx.fillStyle = hatColor;
        ctx.fillRect(2, 18, 28, 4);
        ctx.strokeRect(2, 18, 28, 4);

        const legY = state === 'big' ? 36 : 28;
        const legH = state === 'big' ? 14 : 4;
        if (action === 'jump') {
            ctx.fillStyle = '#6B4226';
            ctx.fillRect(0, legY, 14, legH);
            ctx.fillRect(18, legY, 14, legH);
            ctx.strokeRect(0, legY, 14, legH);
            ctx.strokeRect(18, legY, 14, legH);
        } else if (action === 'walk') {
            const off = frame % 2 === 0 ? -3 : 3;
            ctx.fillStyle = '#6B4226';
            ctx.fillRect(2 + off, legY, 12, legH);
            ctx.fillRect(18 - off, legY, 12, legH);
            ctx.strokeRect(2 + off, legY, 12, legH);
            ctx.strokeRect(18 - off, legY, 12, legH);
        } else {
            ctx.fillStyle = '#6B4226';
            ctx.fillRect(2, legY, 12, legH);
            ctx.fillRect(18, legY, 12, legH);
            ctx.strokeRect(2, legY, 12, legH);
            ctx.strokeRect(18, legY, 12, legH);
        }

        if (state === 'fire') {
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(10, 22, 5, 5);
            ctx.fillRect(18, 22, 5, 5);
        }

        ctx.restore();
    }

    drawGoomba(ctx, x, y, frame) {
        const w = 32, h = 32;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 3, w / 2 + 2, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(x, y + h / 3, w, h / 3);
        ctx.strokeRect(x, y + h / 3, w, h / 3);

        ctx.fillStyle = '#FFA07A';
        ctx.fillRect(x + 4, y + h / 3, w - 8, h / 4);

        ctx.fillStyle = '#FFF';
        ctx.fillRect(x + 6, y + 6, 6, 6);
        ctx.fillRect(x + w - 12, y + 6, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 8, y + 7, 3, 4);
        ctx.fillRect(x + w - 10, y + 7, 3, 4);

        ctx.fillStyle = '#000';
        const footOff = frame % 2 === 0 ? 0 : 3;
        ctx.fillRect(x + 2, y + h - 4 + footOff, 12, 4);
        ctx.fillRect(x + w - 14, y + h - 4 + (3 - footOff), 12, 4);
    }

    drawKoopa(ctx, x, y, frame, direction = 1) {
        const w = 32, h = 40;
        ctx.save();
        if (direction < 0) {
            ctx.translate(x + w, y);
            ctx.scale(-1, 1);
            ctx.translate(-w, 0);
        } else {
            ctx.translate(x, y);
        }
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.ellipse(16, 16, 14, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.ellipse(16, 14, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.arc(8, 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF';
        ctx.fillRect(4, 4, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 5, 4, 4);

        ctx.fillStyle = '#FF8C00';
        const footOff = frame % 2 === 0 ? 0 : 2;
        ctx.fillRect(4, h - 6 + footOff, 10, 6);
        ctx.fillRect(18, h - 6 + (2 - footOff), 10, 6);

        ctx.restore();
    }

    drawGoombaShell(ctx, x, y) {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(x + 16, y + 12, 16, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.ellipse(x + 16, y + 10, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawKoopaShell(ctx, x, y) {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.ellipse(x + 16, y + 12, 16, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.ellipse(x + 16, y + 10, 9, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawFlyingKoopa(ctx, x, y, frame, direction = 1) {
        const w = 32, h = 40;
        ctx.save();
        if (direction < 0) {
            ctx.translate(x + w, y);
            ctx.scale(-1, 1);
            ctx.translate(-w, 0);
        } else {
            ctx.translate(x, y);
        }
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        const wingFlap = Math.sin(frame * 0.5) * 8;

        ctx.fillStyle = '#E0E0FF';
        ctx.beginPath();
        ctx.ellipse(22, 10 + wingFlap, 12, 6, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.ellipse(16, 16, 14, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.ellipse(16, 14, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.arc(8, 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF';
        ctx.fillRect(4, 4, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 5, 4, 4);

        ctx.fillStyle = '#FF8C00';
        ctx.fillRect(8, h - 4, 14, 4);

        ctx.restore();
    }

    drawFireball(ctx, x, y, frame) {
        const w = 30, h = 30;
        const cx = x + w / 2, cy = y + h / 2;
        const pulse = Math.sin(frame * 0.3) * 3;
        const r = 13 + pulse;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        ctx.fillStyle = '#FF4500';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(cx - 3, cy - 3, r * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FF4500';
        for (let i = 0; i < 4; i++) {
            const angle = (frame * 0.15 + i * Math.PI / 2);
            const tx = cx + Math.cos(angle) * (r + 4);
            const ty = cy + Math.sin(angle) * (r + 4);
            ctx.beginPath();
            ctx.arc(tx, ty, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawMushroom(ctx, x, y) {
        const w = 24, h = 24;
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 3, w / 2 + 2, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x, y + h / 3, w, h / 4);

        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(x + 6, y + 4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + w - 6, y + 4, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFD4A5';
        ctx.fillRect(x + 4, y + h / 2, w - 8, h / 3);
    }

    drawFlower(ctx, x, y, frame) {
        const cx = x + 12, cy = y + 8;
        const r = 8;
        const colors = ['#FF0000', '#FF6600', '#FF0000', '#FF6600'];
        for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI / 2) + (frame * 0.05);
            ctx.fillStyle = colors[i];
            ctx.beginPath();
            ctx.arc(cx + Math.cos(angle) * r * 0.6, cy + Math.sin(angle) * r * 0.6, r * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#00AA00';
        ctx.fillRect(x + 10, y + 16, 4, 12);
        ctx.fillRect(x + 6, y + 24, 12, 4);
    }

    drawStar(ctx, x, y, frame) {
        const cx = x + 12, cy = y + 12;
        const r = 10;
        const glow = Math.sin(frame * 0.3) * 0.3 + 0.7;

        ctx.fillStyle = `rgba(255, 215, 0, ${glow})`;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const radius = i % 2 === 0 ? r : r * 0.4;
            const angle = (i * Math.PI / 5) - Math.PI / 2 + frame * 0.05;
            const px = cx + Math.cos(angle) * radius;
            const py = cy + Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 4, cy - 2, 3, 3);
        ctx.fillRect(cx + 1, cy - 2, 3, 3);
    }

    drawCoin(ctx, x, y, frame) {
        const stretch = Math.abs(Math.sin(frame * 0.2));
        const width = 14 * stretch + 4;
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.ellipse(x + 12, y + 12, width / 2, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#DAA520';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (stretch > 0.3) {
            ctx.fillStyle = '#FFA500';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', x + 12, y + 13);
        }
    }

    drawBrick(ctx, x, y, width, height) {
        ctx.fillStyle = '#C84C09';
        ctx.fillRect(x, y, width, height);
        ctx.strokeStyle = '#8B3000';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, width, height);
        ctx.fillStyle = '#8B3000';
        const brickHeight = height / 3;
        ctx.fillRect(x, y + brickHeight, width, 2);
        ctx.fillRect(x, y + brickHeight * 2, width, 2);
        ctx.fillRect(x + width / 2, y, 2, brickHeight);
        ctx.fillRect(x + width / 4, y + brickHeight, 2, brickHeight);
        ctx.fillRect(x + width * 3 / 4, y + brickHeight, 2, brickHeight);
        ctx.fillRect(x + width / 2, y + brickHeight * 2, 2, brickHeight);
    }

    drawQuestionBlock(ctx, x, y, used = false) {
        if (used) {
            ctx.fillStyle = '#8B7355';
            ctx.fillRect(x, y, 32, 32);
            ctx.strokeStyle = '#6B5335';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, 30, 30);
            return;
        }
        ctx.fillStyle = '#FFB800';
        ctx.fillRect(x, y, 32, 32);
        ctx.strokeStyle = '#C88000';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 30, 30);
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + 16, y + 17);
    }

    drawPipe(ctx, x, y, width, height) {
        ctx.fillStyle = '#00AA00';
        ctx.fillRect(x + 4, y + 20, width - 8, height - 20);
        ctx.fillRect(x, y, width, 20);
        ctx.fillStyle = '#00CC00';
        ctx.fillRect(x + 6, y + 22, 8, height - 24);
        ctx.fillRect(x + 2, y + 2, 8, 16);
        ctx.fillStyle = '#008800';
        ctx.fillRect(x + width - 14, y + 22, 8, height - 24);
        ctx.fillRect(x + width - 10, y + 2, 8, 16);
        ctx.strokeStyle = '#006600';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, 20);
        ctx.strokeRect(x + 4, y + 20, width - 8, height - 20);
    }

    drawGround(ctx, x, y, width, height) {
        ctx.fillStyle = '#C84C09';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#8B3000';
        const patternSize = 16;
        for (let px = x; px < x + width; px += patternSize) {
            for (let py = y; py < y + height; py += patternSize) {
                ctx.fillRect(px + 1, py + 1, patternSize - 2, 2);
            }
        }
        ctx.fillStyle = '#00AA00';
        ctx.fillRect(x, y, width, 4);
    }

    drawCloud(ctx, x, y, size = 1) {
        ctx.fillStyle = '#FFF';
        const s = size;
        ctx.beginPath();
        ctx.arc(x + 20 * s, y + 20 * s, 15 * s, 0, Math.PI * 2);
        ctx.arc(x + 40 * s, y + 15 * s, 20 * s, 0, Math.PI * 2);
        ctx.arc(x + 60 * s, y + 20 * s, 15 * s, 0, Math.PI * 2);
        ctx.arc(x + 40 * s, y + 25 * s, 18 * s, 0, Math.PI * 2);
        ctx.fill();
    }

    drawHill(ctx, x, y, size = 1) {
        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.moveTo(x, y + 60 * size);
        ctx.quadraticCurveTo(x + 50 * size, y, x + 100 * size, y + 60 * size);
        ctx.fill();
        ctx.fillStyle = '#00CC00';
        ctx.beginPath();
        ctx.moveTo(x + 20 * size, y + 60 * size);
        ctx.quadraticCurveTo(x + 50 * size, y + 20 * size, x + 80 * size, y + 60 * size);
        ctx.fill();
    }

    drawFlag(ctx, x, y, height = 200) {
        ctx.fillStyle = '#888';
        ctx.fillRect(x, y, 4, height);
        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 10);
        ctx.lineTo(x + 40, y + 25);
        ctx.lineTo(x + 4, y + 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x + 2, y, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBackground(ctx, level, theme = 'default') {
        const w = this.canvas?.width || 1920;
        const h = this.canvas?.height || 1080;
        if (theme === 'cave') {
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#16213e';
            for (let i = 0; i < 12; i++) {
                ctx.beginPath();
                ctx.ellipse((i * 150 + 50) % 6000, 20 + Math.sin(i) * 15, 30, 15, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#4a4a6a';
            for (let i = 0; i < 8; i++) {
                ctx.beginPath();
                ctx.ellipse((i * 200 + 100) % 6000, 40 + Math.cos(i * 0.7) * 10, 20, 8, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (theme === 'sky') {
            const gradient = ctx.createLinearGradient(0, 0, 0, h);
            gradient.addColorStop(0, '#E0F7FF');
            gradient.addColorStop(0.5, '#87CEEB');
            gradient.addColorStop(1, '#B0E0FF');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            const clouds = [
                { x: 50, y: 60, s: 1.5 }, { x: 250, y: 30, s: 1 }, { x: 500, y: 70, s: 1.3 },
                { x: 750, y: 40, s: 0.9 }, { x: 1000, y: 55, s: 1.1 }, { x: 1300, y: 25, s: 1.4 },
                { x: 1600, y: 65, s: 0.8 }, { x: 1900, y: 45, s: 1.2 }
            ];
            clouds.forEach(cloud => this.drawCloud(ctx, cloud.x, cloud.y, cloud.s));
        } else if (theme === 'lava') {
            const gradient = ctx.createLinearGradient(0, 0, 0, h);
            gradient.addColorStop(0, '#1a0000');
            gradient.addColorStop(0.6, '#330000');
            gradient.addColorStop(1, '#4a0000');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#FF4500';
            for (let i = 0; i < 15; i++) {
                const lx = (i * 120 + 30) % 6500;
                const ly = 20 + Math.sin(i * 1.3) * 15;
                ctx.beginPath();
                ctx.arc(lx, ly, 3 + Math.sin(i) * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#FF6347';
            for (let i = 0; i < 10; i++) {
                const lx = (i * 180 + 80) % 6500;
                const ly = 40 + Math.cos(i * 0.9) * 10;
                ctx.beginPath();
                ctx.arc(lx, ly, 4 + Math.cos(i) * 2, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            const gradient = ctx.createLinearGradient(0, 0, 0, h);
            gradient.addColorStop(0, '#6B8CFF');
            gradient.addColorStop(1, '#87CEEB');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            const clouds = [
                { x: 100, y: 50, s: 1.2 }, { x: 350, y: 80, s: 0.8 }, { x: 600, y: 40, s: 1 },
                { x: 900, y: 70, s: 0.9 }, { x: 1200, y: 50, s: 1.1 }, { x: 1500, y: 90, s: 0.7 },
                { x: 1800, y: 60, s: 1 }
            ];
            clouds.forEach(cloud => this.drawCloud(ctx, cloud.x, cloud.y, cloud.s));
            const hills = [
                { x: 50, s: 1.5 }, { x: 400, s: 1 }, { x: 800, s: 1.2 }, { x: 1300, s: 0.8 },
                { x: 1700, s: 1.3 }
            ];
            const groundY = 380;
            hills.forEach(hill => this.drawHill(ctx, hill.x, groundY - 30 * hill.s, hill.s));
        }
    }
}
