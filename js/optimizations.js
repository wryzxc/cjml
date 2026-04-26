/**
 * 超级玛丽网页版 - 性能优化模块
 * 包含FPS监控、视锥裁剪、空间哈希、对象池、渲染批次等
 */

/**
 * 性能监控器 - 实时FPS和性能指标
 */
class PerformanceMonitor {
    constructor() {
        this.fps = 0;
        this.frameCount = 0;
        this.lastFpsTime = 0;
        this.updateTimes = [];
        this.renderTimes = [];
        this.avgUpdate = 0;
        this.avgRender = 0;
        this.enabled = false;
    }

    init() {
        this.lastFpsTime = performance.now();
    }

    startFrame() {
        this.frameCount++;
        const now = performance.now();
        if (now - this.lastFpsTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsTime = now;
        }
        this._startTime = performance.now();
    }

    endUpdate() {
        this.updateTimes.push(performance.now() - this._startTime);
        if (this.updateTimes.length > 60) this.updateTimes.shift();
        this.avgUpdate = this.updateTimes.reduce((a, b) => a + b, 0) / this.updateTimes.length;
        this._updateEnd = performance.now();
    }

    endRender() {
        this.renderTimes.push(performance.now() - this._updateEnd);
        if (this.renderTimes.length > 60) this.renderTimes.shift();
        this.avgRender = this.renderTimes.reduce((a, b) => a + b, 0) / this.renderTimes.length;
    }

    toggle() {
        this.enabled = !this.enabled;
    }

    render(ctx) {
        if (!this.enabled || !ctx) return;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, 10, 240, 120);
        ctx.strokeStyle = '#0F0';
        ctx.lineWidth = 1;
        ctx.strokeRect(10, 10, 240, 120);

        ctx.fillStyle = this.fps >= 55 ? '#0F0' : this.fps >= 30 ? '#FF0' : '#F00';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(`FPS: ${this.fps}`, 20, 38);

        ctx.fillStyle = '#FFF';
        ctx.font = '14px monospace';
        ctx.fillText(`Update: ${this.avgUpdate.toFixed(2)}ms`, 20, 58);
        ctx.fillText(`Render: ${this.avgRender.toFixed(2)}ms`, 20, 78);
        ctx.fillText(`Total: ${(this.avgUpdate + this.avgRender).toFixed(2)}ms`, 20, 98);
        ctx.fillText(`理论: ${(1000 / (this.avgUpdate + this.avgRender) || 0).toFixed(0)}fps`, 20, 118);

        ctx.restore();
    }
}

/**
 * 空间哈希表 - 优化碰撞检测
 * 将空间划分为网格，只检测相邻网格的对象，将O(n²)降低到O(n)
 */
class SpatialHash {
    constructor(cellSize = 120) {
        this.cellSize = cellSize;
        this.grid = new Map();
    }

    clear() {
        this.grid.clear();
    }

    hashKey(x, y) {
        const cellX = Math.floor(x / this.cellSize);
        const cellY = Math.floor(y / this.cellSize);
        return `${cellX},${cellY}`;
    }

    insert(entity) {
        const key = this.hashKey(entity.x, entity.y);
        if (!this.grid.has(key)) {
            this.grid.set(key, []);
        }
        this.grid.get(key).push(entity);
    }

    query(x, y, width, height) {
        const results = new Set();
        const minX = Math.floor(x / this.cellSize);
        const maxX = Math.floor((x + width) / this.cellSize);
        const minY = Math.floor(y / this.cellSize);
        const maxY = Math.floor((y + height) / this.cellSize);

        for (let cx = minX; cx <= maxX; cx++) {
            for (let cy = minY; cy <= maxY; cy++) {
                const key = `${cx},${cy}`;
                const cell = this.grid.get(key);
                if (cell) {
                    for (let i = 0; i < cell.length; i++) {
                        results.add(cell[i]);
                    }
                }
            }
        }
        return Array.from(results);
    }

    getNeighbors(entity) {
        return this.query(entity.x, entity.y, entity.width, entity.height);
    }
}

/**
 * 视锥裁剪 - 只渲染可见区域内的对象
 * 避免渲染屏幕外的对象，大幅提升渲染性能
 */
class FrustumCulling {
    constructor(camera, viewport) {
        this.camera = camera;
        this.viewport = viewport;
        this.margin = 200;
    }

    isVisible(x, y, width, height) {
        return x + width > this.camera.x - this.margin &&
               x < this.camera.x + this.viewport.width + this.margin &&
               y + height > this.camera.y - this.margin &&
               y < this.camera.y + this.viewport.height + this.margin;
    }

    isVisibleEntity(entity) {
        return this.isVisible(entity.x, entity.y, entity.width, entity.height);
    }
}

/**
 * 自适应动画 - 低帧率时降低动画更新频率
 * 在性能不足时自动降级，保持流畅体验
 */
class AdaptiveAnimation {
    constructor() {
        this.skipFrames = 0;
        this.frameCounter = 0;
    }

    update(fps) {
        if (fps < 30) {
            this.skipFrames = 2;
        } else if (fps < 45) {
            this.skipFrames = 1;
        } else {
            this.skipFrames = 0;
        }
    }

    shouldRender() {
        this.frameCounter++;
        if (this.skipFrames > 0) {
            return this.frameCounter % (this.skipFrames + 1) === 0;
        }
        return true;
    }

    reset() {
        this.frameCounter = 0;
    }
}

/**
 * 对象池 - 减少垃圾回收压力
 * 复用对象而不是频繁创建销毁，避免GC停顿
 */
class ObjectPool {
    constructor(factory, initialSize = 30) {
        this.factory = factory;
        this.pool = [];
        this.active = [];
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(factory());
        }
    }

    acquire() {
        let obj = this.pool.pop();
        if (!obj) {
            obj = this.factory();
        }
        this.active.push(obj);
        return obj;
    }

    release(obj) {
        const idx = this.active.indexOf(obj);
        if (idx !== -1) {
            this.active.splice(idx, 1);
        }
        this.pool.push(obj);
    }

    releaseAll() {
        while (this.active.length > 0) {
            this.pool.push(this.active.pop());
        }
    }

    getActiveCount() {
        return this.active.length;
    }
}

/**
 * 渲染批次管理器 - 减少Canvas状态切换
 * 将相同样式的绘制合并，减少fillRect调用
 */
class RenderBatch {
    constructor() {
        this.batches = new Map();
    }

    clear() {
        this.batches.clear();
    }

    add(type, x, y, w, h, color, extra = {}) {
        if (!this.batches.has(type)) {
            this.batches.set(type, []);
        }
        this.batches.get(type).push({ x, y, w, h, color, ...extra });
    }

    flush(ctx) {
        for (const [, items] of this.batches) {
            if (items.length === 0) continue;
            ctx.fillStyle = items[0].color;
            ctx.beginPath();
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                ctx.rect(item.x, item.y, item.w, item.h);
            }
            ctx.fill();
        }
    }
}
