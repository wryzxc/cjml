/**
 * 超级玛丽网页版 - 游戏主逻辑
 * 实现玩家、敌人、道具、关卡等游戏实体和逻辑
 */

class Game {
    constructor() {
        this.engine = new GameEngine();
        this.sprites = new SpriteRenderer();
        this.score = 0;
        this.coins = 0;
        this.lives = 3;
        this.currentLevel = 1;
        this.time = 300;
        this.timeCounter = 0;
        this.player = null;
        this.platforms = [];
        this.enemies = [];
        this.powerups = [];
        this.projectiles = [];
        this.coins_list = [];
        this.flag = null;
        this.levelLength = 3000;
        this.gameObjects = [];
        this.running = false;
        this.combo = {
            count: 0,
            timer: 0,
            maxCombo: 0,
            decayTime: 120
        };
        this.achievements = {
            totalKills: 0,
            totalCoins: 0,
            maxCombo: 0,
            perfectLevel: false,
            levelsCompleted: 0,
            secretFound: false
        };
        this.floatingTexts = [];
        this.screenShake = {
            active: false,
            intensity: 0,
            duration: 0,
            offsetX: 0,
            offsetY: 0
        };
        this.levelSecrets = [];
        this.secretsFound = 0;
        this.totalSecrets = 0;
        this.playerStats = {
            enemiesKilledInLevel: 0,
            coinsCollectedInLevel: 0,
            totalEnemiesInLevel: 0
        };
    }

    init() {
        this.engine.init();
        this.setupEventListeners();
        this.showMobileControls();
        this.engine.stateManager.setState('MENU');
        const menuScene = new MenuScene(this.engine, this.sprites);
        menuScene.game = this;
        this.engine.setScene(menuScene);
        this.engine.start();
    }

    showMobileControls() {
        const input = this.engine.input;
        if (input.isMobile()) {
            const mobileControls = document.getElementById('mobile-controls');
            if (mobileControls) mobileControls.classList.remove('hidden');
        }
    }

    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('load-btn').addEventListener('click', () => this.loadGame());
        document.getElementById('resume-btn').addEventListener('click', () => this.resumeGame());
        document.getElementById('pause-save-btn').addEventListener('click', () => this.saveGame());
        document.getElementById('quit-btn').addEventListener('click', () => this.returnToMenu());
        document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
        document.getElementById('menu-btn').addEventListener('click', () => this.returnToMenu());

        document.addEventListener('keydown', (e) => {
            if (e.code === 'KeyP' && this.engine.stateManager.getState() === 'PLAYING') {
                this.pauseGame();
            }
            if (e.code === 'KeyS' && this.engine.stateManager.getState() === 'PLAYING') {
                this.saveGame();
            }
            if (e.code === 'KeyF3') {
                e.preventDefault();
                this.engine.perfMonitor.toggle();
            }
        });
    }

    startGame() {
        this.score = 0;
        this.coins = 0;
        this.lives = 3;
        this.currentLevel = 1;
        this.time = 300;
        this.combo.count = 0;
        this.combo.timer = 0;
        this.combo.maxCombo = 0;
        this.achievements.totalKills = 0;
        this.achievements.totalCoins = 0;
        this.achievements.maxCombo = 0;
        this.achievements.levelsCompleted = 0;
        this.floatingTexts = [];
        this.screenShake.active = false;
        this.loadLevel(this.currentLevel);
        this.engine.setScene(new GameScene(this.engine, this.sprites, this));
        this.engine.stateManager.setState('PLAYING');
        this.running = true;
    }

    syncCoinsToShop() {
        if (typeof skinShop !== 'undefined') {
            skinShop.addCoins(this.coins);
        }
    }

    spendCoins(amount) {
        if (this.coins >= amount) {
            this.coins -= amount;
            return true;
        }
        return false;
    }

    loadLevel(levelNum) {
        this.platforms = [];
        this.enemies = [];
        this.powerups = [];
        this.projectiles = [];
        this.coins_list = [];
        this.gameObjects = [];
        this.time = 300;
        this.timeCounter = 0;
        this.levelSecrets = [];
        this.secretsFound = 0;
        this.playerStats = {
            enemiesKilledInLevel: 0,
            coinsCollectedInLevel: 0,
            totalEnemiesInLevel: 0
        };
        this.floatingTexts = [];
        const groundY = 380;
        const levelDefs = {
            1: {
                length: 4000,
                ground: [
                    { x: 0, width: 1200 },
                    { x: 1300, width: 800 },
                    { x: 2200, width: 1800 }
                ],
                platforms: [
                    { x: 300, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 400, y: 280, width: 96, type: 'question', content: 'mushroom' },
                    { x: 500, y: 280, width: 32, type: 'brick' },
                    { x: 532, y: 280, width: 32, type: 'question', content: 'coin' },
                    { x: 564, y: 280, width: 32, type: 'brick' },
                    { x: 600, y: 160, width: 32, type: 'question', content: 'star' },
                    { x: 800, y: 280, width: 96, type: 'brick' },
                    { x: 1000, y: 200, width: 160, type: 'platform' },
                    { x: 1500, y: 300, width: 64, type: 'brick' },
                    { x: 1600, y: 220, width: 64, type: 'brick' },
                    { x: 2400, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 1850, y: 120, width: 32, type: 'question', content: 'secret' },
                    { x: 2600, y: 200, width: 128, type: 'platform' },
                    { x: 2900, y: 280, width: 96, type: 'brick' }
                ],
                pipes: [
                    { x: 400, y: groundY - 60, width: 60, height: 60 },
                    { x: 750, y: groundY - 80, width: 60, height: 80 },
                    { x: 1400, y: groundY - 100, width: 60, height: 100 },
                    { x: 2500, y: groundY - 70, width: 60, height: 70 }
                ],
                enemies: [
                    { x: 350, type: 'goomba' },
                    { x: 600, type: 'goomba' },
                    { x: 900, type: 'koopa' },
                    { x: 1100, type: 'goomba' },
                    { x: 1550, type: 'goomba' },
                    { x: 1700, type: 'koopa' },
                    { x: 2300, type: 'goomba' },
                    { x: 2700, type: 'goomba' },
                    { x: 2800, type: 'koopa' }
                ],
                floatingCoins: [
                    { x: 200, y: 320 }, { x: 230, y: 320 },
                    { x: 1050, y: 150 }, { x: 1080, y: 150 }, { x: 1110, y: 150 },
                    { x: 1650, y: 170 }, { x: 1680, y: 170 },
                    { x: 2650, y: 150 }, { x: 2680, y: 150 }, { x: 2710, y: 150 }
                ],
                flag: { x: 3700, y: groundY - 200 }
            },
            2: {
                length: 5000,
                ground: [
                    { x: 0, width: 800 },
                    { x: 1000, width: 600 },
                    { x: 1800, width: 1000 },
                    { x: 3000, width: 800 },
                    { x: 4000, width: 1000 }
                ],
                platforms: [
                    { x: 200, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 400, y: 280, width: 32, type: 'brick' },
                    { x: 432, y: 280, width: 32, type: 'question', content: 'coin' },
                    { x: 464, y: 200, width: 32, type: 'brick' },
                    { x: 500, y: 160, width: 32, type: 'question', content: 'star' },
                    { x: 700, y: 280, width: 64, type: 'brick' },
                    { x: 900, y: 240, width: 96, type: 'platform' },
                    { x: 1200, y: 300, width: 64, type: 'question', content: 'flower' },
                    { x: 1400, y: 220, width: 128, type: 'brick' },
                    { x: 1700, y: 160, width: 64, type: 'platform' },
                    { x: 2000, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 2100, y: 280, width: 32, type: 'brick' },
                    { x: 2200, y: 200, width: 128, type: 'platform' },
                    { x: 2500, y: 280, width: 96, type: 'brick' },
                    { x: 2800, y: 220, width: 64, type: 'question', content: 'star' },
                    { x: 3200, y: 280, width: 64, type: 'brick' },
                    { x: 3400, y: 200, width: 96, type: 'platform' },
                    { x: 3700, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 2600, y: 100, width: 32, type: 'question', content: 'secret' },
                    { x: 3800, y: 280, width: 32, type: 'brick' },
                    { x: 4200, y: 200, width: 160, type: 'platform' }
                ],
                pipes: [
                    { x: 300, y: groundY - 60, width: 60, height: 60 },
                    { x: 600, y: groundY - 80, width: 60, height: 80 },
                    { x: 1100, y: groundY - 100, width: 60, height: 100 },
                    { x: 1600, y: groundY - 70, width: 60, height: 70 },
                    { x: 2400, y: groundY - 90, width: 60, height: 90 },
                    { x: 3100, y: groundY - 80, width: 60, height: 80 },
                    { x: 3600, y: groundY - 60, width: 60, height: 60 },
                    { x: 4100, y: groundY - 100, width: 60, height: 100 }
                ],
                enemies: [
                    { x: 250, type: 'goomba' }, { x: 450, type: 'goomba' },
                    { x: 650, type: 'koopa' }, { x: 850, type: 'goomba' },
                    { x: 1050, type: 'goomba' }, { x: 1200, type: 'koopa' },
                    { x: 1350, type: 'goomba' }, { x: 1500, type: 'goomba' },
                    { x: 1700, type: 'koopa' }, { x: 1900, type: 'goomba' },
                    { x: 2100, type: 'goomba' }, { x: 2300, type: 'koopa' },
                    { x: 2500, type: 'goomba' }, { x: 2700, type: 'goomba' },
                    { x: 2900, type: 'koopa' }, { x: 3100, type: 'goomba' },
                    { x: 3300, type: 'goomba' }, { x: 3500, type: 'koopa' },
                    { x: 3700, type: 'goomba' }, { x: 3900, type: 'goomba' },
                    { x: 4100, type: 'koopa' }, { x: 4300, type: 'goomba' }
                ],
                floatingCoins: [
                    { x: 150, y: 320 }, { x: 180, y: 320 },
                    { x: 950, y: 190 }, { x: 980, y: 190 },
                    { x: 1450, y: 170 }, { x: 1480, y: 170 }, { x: 1510, y: 170 },
                    { x: 2250, y: 150 }, { x: 2280, y: 150 }, { x: 2310, y: 150 },
                    { x: 2850, y: 170 }, { x: 2880, y: 170 },
                    { x: 3450, y: 150 }, { x: 3480, y: 150 },
                    { x: 4250, y: 150 }, { x: 4280, y: 150 }, { x: 4310, y: 150 }
                ],
                flag: { x: 4700, y: groundY - 200 }
            },
            3: {
                length: 5500,
                ground: [
                    { x: 0, width: 600 },
                    { x: 800, width: 500 },
                    { x: 1500, width: 800 },
                    { x: 2500, width: 600 },
                    { x: 3300, width: 700 },
                    { x: 4200, width: 1300 }
                ],
                platforms: [
                    { x: 200, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 350, y: 200, width: 64, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.03 },
                    { x: 600, y: 250, width: 32, type: 'question', content: 'coin' },
                    { x: 900, y: 280, width: 32, type: 'brick' },
                    { x: 932, y: 280, width: 32, type: 'question', content: 'star' },
                    { x: 964, y: 280, width: 32, type: 'brick' },
                    { x: 1100, y: 200, width: 128, type: 'platform', moving: true, moveRange: 60, moveSpeed: 0.025 },
                    { x: 1300, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 1400, y: 280, width: 32, type: 'brick' },
                    { x: 1600, y: 250, width: 32, type: 'question', content: 'flower' },
                    { x: 1700, y: 180, width: 64, type: 'platform', moving: true, moveRange: 100, moveSpeed: 0.04 },
                    { x: 1900, y: 280, width: 96, type: 'brick' },
                    { x: 2100, y: 200, width: 32, type: 'question', content: 'coin' },
                    { x: 2200, y: 280, width: 32, type: 'brick' },
                    { x: 2300, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 2600, y: 250, width: 64, type: 'platform', moving: true, moveRange: 70, moveSpeed: 0.03 },
                    { x: 2800, y: 280, width: 32, type: 'brick' },
                    { x: 2832, y: 280, width: 32, type: 'brick' },
                    { x: 2864, y: 280, width: 32, type: 'question', content: 'star' },
                    { x: 3400, y: 200, width: 96, type: 'platform', moving: true, moveRange: 90, moveSpeed: 0.035 },
                    { x: 3600, y: 280, width: 32, type: 'brick' },
                    { x: 3632, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 3664, y: 280, width: 32, type: 'brick' },
                    { x: 3800, y: 180, width: 128, type: 'platform', moving: true, moveRange: 60, moveSpeed: 0.02 },
                    { x: 4300, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 3000, y: 100, width: 32, type: 'question', content: 'secret' },
                    { x: 4500, y: 200, width: 64, type: 'platform' },
                    { x: 4700, y: 280, width: 32, type: 'brick' },
                    { x: 4732, y: 280, width: 32, type: 'question', content: 'coin' },
                    { x: 4764, y: 280, width: 32, type: 'brick' }
                ],
                pipes: [
                    { x: 500, y: groundY - 60, width: 60, height: 60 },
                    { x: 1200, y: groundY - 80, width: 60, height: 80 },
                    { x: 2000, y: groundY - 100, width: 60, height: 100 },
                    { x: 3100, y: groundY - 70, width: 60, height: 70 },
                    { x: 4000, y: groundY - 90, width: 60, height: 90 }
                ],
                enemies: [
                    { x: 400, type: 'goomba' }, { x: 550, type: 'flying-koopa' },
                    { x: 750, type: 'goomba' }, { x: 850, type: 'koopa' },
                    { x: 1000, type: 'fireball' }, { x: 1150, type: 'goomba' },
                    { x: 1400, type: 'flying-koopa' }, { x: 1550, type: 'goomba' },
                    { x: 1700, type: 'koopa' }, { x: 1850, type: 'fireball' },
                    { x: 2000, type: 'goomba' }, { x: 2150, type: 'flying-koopa' },
                    { x: 2400, type: 'koopa' }, { x: 2550, type: 'goomba' },
                    { x: 2700, type: 'fireball' }, { x: 2850, type: 'koopa' },
                    { x: 3200, type: 'goomba' }, { x: 3350, type: 'flying-koopa' },
                    { x: 3500, type: 'goomba' }, { x: 3700, type: 'koopa' },
                    { x: 3900, type: 'fireball' }, { x: 4100, type: 'goomba' },
                    { x: 4400, type: 'koopa' }, { x: 4600, type: 'flying-koopa' }
                ],
                floatingCoins: [
                    { x: 100, y: 320 }, { x: 130, y: 320 }, { x: 160, y: 320 },
                    { x: 400, y: 150 },
                    { x: 700, y: 200 }, { x: 730, y: 200 },
                    { x: 1150, y: 150 }, { x: 1180, y: 150 }, { x: 1210, y: 150 },
                    { x: 1750, y: 130 }, { x: 1780, y: 130 },
                    { x: 2250, y: 230 }, { x: 2280, y: 230 },
                    { x: 2650, y: 200 },
                    { x: 3450, y: 150 }, { x: 3480, y: 150 }, { x: 3510, y: 150 },
                    { x: 3850, y: 130 }, { x: 3880, y: 130 },
                    { x: 4550, y: 150 }, { x: 4580, y: 150 },
                    { x: 4800, y: 230 }, { x: 4830, y: 230 }
                ],
                flag: { x: 5200, y: groundY - 200 },
                theme: 'cave'
            },
            4: {
                length: 6000,
                ground: [
                    { x: 0, width: 400 },
                    { x: 600, width: 400 },
                    { x: 1200, width: 600 },
                    { x: 2000, width: 400 },
                    { x: 2600, width: 600 },
                    { x: 3400, width: 500 },
                    { x: 4100, width: 700 },
                    { x: 5000, width: 1000 }
                ],
                platforms: [
                    { x: 150, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 250, y: 200, width: 32, type: 'question', content: 'star' },
                    { x: 500, y: 250, width: 64, type: 'platform', moving: true, moveRange: 100, moveSpeed: 0.04 },
                    { x: 700, y: 180, width: 32, type: 'question', content: 'coin' },
                    { x: 800, y: 280, width: 32, type: 'brick' },
                    { x: 832, y: 280, width: 32, type: 'brick' },
                    { x: 864, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 900, y: 200, width: 128, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.03 },
                    { x: 1100, y: 280, width: 32, type: 'brick' },
                    { x: 1300, y: 250, width: 32, type: 'question', content: 'flower' },
                    { x: 1400, y: 280, width: 32, type: 'brick' },
                    { x: 1500, y: 200, width: 64, type: 'platform', moving: true, moveRange: 120, moveSpeed: 0.035 },
                    { x: 1700, y: 280, width: 96, type: 'brick' },
                    { x: 1900, y: 250, width: 32, type: 'question', content: 'coin' },
                    { x: 2100, y: 200, width: 32, type: 'question', content: 'mushroom' },
                    { x: 2200, y: 280, width: 64, type: 'platform', moving: true, moveRange: 70, moveSpeed: 0.025 },
                    { x: 2400, y: 280, width: 32, type: 'brick' },
                    { x: 2700, y: 180, width: 128, type: 'platform', moving: true, moveRange: 90, moveSpeed: 0.03 },
                    { x: 2900, y: 280, width: 32, type: 'question', content: 'star' },
                    { x: 3000, y: 280, width: 32, type: 'brick' },
                    { x: 3100, y: 200, width: 64, type: 'platform' },
                    { x: 3500, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 3600, y: 200, width: 128, type: 'platform', moving: true, moveRange: 100, moveSpeed: 0.04 },
                    { x: 3800, y: 280, width: 32, type: 'brick' },
                    { x: 3832, y: 280, width: 32, type: 'brick' },
                    { x: 3864, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 4200, y: 250, width: 32, type: 'question', content: 'coin' },
                    { x: 4400, y: 200, width: 96, type: 'platform', moving: true, moveRange: 60, moveSpeed: 0.02 },
                    { x: 4600, y: 280, width: 32, type: 'brick' },
                    { x: 4700, y: 180, width: 64, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.035 },
                    { x: 5100, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 2000, y: 80, width: 32, type: 'question', content: 'secret' },
                    { x: 5300, y: 200, width: 128, type: 'platform' },
                    { x: 5500, y: 280, width: 32, type: 'brick' },
                    { x: 5532, y: 280, width: 32, type: 'question', content: 'star' }
                ],
                pipes: [
                    { x: 300, y: groundY - 60, width: 60, height: 60 },
                    { x: 1000, y: groundY - 80, width: 60, height: 80 },
                    { x: 1600, y: groundY - 100, width: 60, height: 100 },
                    { x: 2500, y: groundY - 70, width: 60, height: 70 },
                    { x: 3200, y: groundY - 90, width: 60, height: 90 },
                    { x: 4000, y: groundY - 80, width: 60, height: 80 },
                    { x: 4800, y: groundY - 60, width: 60, height: 60 }
                ],
                enemies: [
                    { x: 200, type: 'goomba' }, { x: 350, type: 'flying-koopa' },
                    { x: 550, type: 'koopa' }, { x: 700, type: 'fireball' },
                    { x: 800, type: 'goomba' }, { x: 950, type: 'flying-koopa' },
                    { x: 1100, type: 'koopa' }, { x: 1250, type: 'goomba' },
                    { x: 1400, type: 'fireball' }, { x: 1550, type: 'koopa' },
                    { x: 1700, type: 'goomba' }, { x: 1850, type: 'flying-koopa' },
                    { x: 2000, type: 'fireball' }, { x: 2150, type: 'goomba' },
                    { x: 2300, type: 'koopa' }, { x: 2500, type: 'flying-koopa' },
                    { x: 2650, type: 'goomba' }, { x: 2800, type: 'fireball' },
                    { x: 2950, type: 'koopa' }, { x: 3100, type: 'goomba' },
                    { x: 3400, type: 'flying-koopa' }, { x: 3550, type: 'goomba' },
                    { x: 3700, type: 'koopa' }, { x: 3900, type: 'fireball' },
                    { x: 4100, type: 'goomba' }, { x: 4300, type: 'flying-koopa' },
                    { x: 4500, type: 'koopa' }, { x: 4650, type: 'fireball' },
                    { x: 4900, type: 'goomba' }, { x: 5050, type: 'koopa' },
                    { x: 5200, type: 'flying-koopa' }, { x: 5400, type: 'goomba' }
                ],
                floatingCoins: [
                    { x: 100, y: 320 },
                    { x: 300, y: 230 }, { x: 330, y: 230 },
                    { x: 550, y: 200 },
                    { x: 750, y: 130 }, { x: 780, y: 130 },
                    { x: 950, y: 230 }, { x: 980, y: 230 },
                    { x: 1150, y: 230 }, { x: 1180, y: 230 },
                    { x: 1550, y: 150 }, { x: 1580, y: 150 },
                    { x: 1750, y: 230 }, { x: 1780, y: 230 },
                    { x: 2150, y: 150 },
                    { x: 2450, y: 230 }, { x: 2480, y: 230 },
                    { x: 2750, y: 130 }, { x: 2780, y: 130 },
                    { x: 3150, y: 230 }, { x: 3180, y: 230 },
                    { x: 3650, y: 150 }, { x: 3680, y: 150 },
                    { x: 4250, y: 200 }, { x: 4280, y: 200 },
                    { x: 4750, y: 130 },
                    { x: 5150, y: 230 }, { x: 5180, y: 230 },
                    { x: 5350, y: 150 }, { x: 5380, y: 150 },
                    { x: 5600, y: 230 }, { x: 5630, y: 230 }
                ],
                flag: { x: 5700, y: groundY - 200 },
                theme: 'sky'
            },
            5: {
                length: 6500,
                ground: [
                    { x: 0, width: 300 },
                    { x: 500, width: 400 },
                    { x: 1100, width: 500 },
                    { x: 1800, width: 400 },
                    { x: 2400, width: 600 },
                    { x: 3200, width: 500 },
                    { x: 3900, width: 600 },
                    { x: 4700, width: 500 },
                    { x: 5400, width: 1100 }
                ],
                platforms: [
                    { x: 100, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 200, y: 200, width: 32, type: 'question', content: 'star' },
                    { x: 400, y: 250, width: 64, type: 'platform', moving: true, moveRange: 120, moveSpeed: 0.05 },
                    { x: 600, y: 280, width: 32, type: 'brick' },
                    { x: 632, y: 280, width: 32, type: 'brick' },
                    { x: 664, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 750, y: 200, width: 128, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.04 },
                    { x: 950, y: 280, width: 32, type: 'brick' },
                    { x: 1000, y: 180, width: 32, type: 'question', content: 'flower' },
                    { x: 1200, y: 280, width: 32, type: 'brick' },
                    { x: 1300, y: 200, width: 64, type: 'platform', moving: true, moveRange: 100, moveSpeed: 0.035 },
                    { x: 1500, y: 280, width: 32, type: 'question', content: 'coin' },
                    { x: 1600, y: 280, width: 32, type: 'brick' },
                    { x: 1700, y: 200, width: 96, type: 'platform', moving: true, moveRange: 70, moveSpeed: 0.03 },
                    { x: 1900, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 2000, y: 280, width: 32, type: 'brick' },
                    { x: 2100, y: 180, width: 128, type: 'platform', moving: true, moveRange: 90, moveSpeed: 0.04 },
                    { x: 2500, y: 280, width: 32, type: 'brick' },
                    { x: 2600, y: 200, width: 32, type: 'question', content: 'star' },
                    { x: 2700, y: 280, width: 32, type: 'brick' },
                    { x: 2800, y: 200, width: 64, type: 'platform', moving: true, moveRange: 110, moveSpeed: 0.045 },
                    { x: 3000, y: 280, width: 32, type: 'question', content: 'flower' },
                    { x: 3300, y: 280, width: 32, type: 'brick' },
                    { x: 3400, y: 200, width: 128, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.03 },
                    { x: 3600, y: 280, width: 32, type: 'brick' },
                    { x: 3632, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 3664, y: 280, width: 32, type: 'brick' },
                    { x: 3800, y: 180, width: 96, type: 'platform', moving: true, moveRange: 60, moveSpeed: 0.025 },
                    { x: 4000, y: 280, width: 32, type: 'brick' },
                    { x: 4100, y: 200, width: 64, type: 'platform', moving: true, moveRange: 100, moveSpeed: 0.04 },
                    { x: 4300, y: 280, width: 32, type: 'question', content: 'coin' },
                    { x: 4400, y: 280, width: 32, type: 'brick' },
                    { x: 4500, y: 200, width: 128, type: 'platform', moving: true, moveRange: 70, moveSpeed: 0.035 },
                    { x: 4800, y: 280, width: 32, type: 'brick' },
                    { x: 4900, y: 180, width: 32, type: 'question', content: 'flower' },
                    { x: 5000, y: 280, width: 32, type: 'brick' },
                    { x: 5100, y: 200, width: 64, type: 'platform', moving: true, moveRange: 80, moveSpeed: 0.03 },
                    { x: 5500, y: 280, width: 32, type: 'question', content: 'mushroom' },
                    { x: 3500, y: 80, width: 32, type: 'question', content: 'secret' },
                    { x: 5700, y: 200, width: 128, type: 'platform' },
                    { x: 5900, y: 280, width: 32, type: 'brick' },
                    { x: 5932, y: 280, width: 32, type: 'question', content: 'star' }
                ],
                pipes: [
                    { x: 250, y: groundY - 60, width: 60, height: 60 },
                    { x: 800, y: groundY - 80, width: 60, height: 80 },
                    { x: 1050, y: groundY - 100, width: 60, height: 100 },
                    { x: 1400, y: groundY - 70, width: 60, height: 70 },
                    { x: 2200, y: groundY - 90, width: 60, height: 90 },
                    { x: 2900, y: groundY - 80, width: 60, height: 80 },
                    { x: 3700, y: groundY - 100, width: 60, height: 100 },
                    { x: 4200, y: groundY - 70, width: 60, height: 70 },
                    { x: 4600, y: groundY - 80, width: 60, height: 80 },
                    { x: 5300, y: groundY - 60, width: 60, height: 60 }
                ],
                enemies: [
                    { x: 150, type: 'goomba' }, { x: 300, type: 'flying-koopa' },
                    { x: 450, type: 'fireball' }, { x: 550, type: 'koopa' },
                    { x: 700, type: 'goomba' }, { x: 850, type: 'flying-koopa' },
                    { x: 950, type: 'fireball' }, { x: 1100, type: 'koopa' },
                    { x: 1250, type: 'goomba' }, { x: 1400, type: 'flying-koopa' },
                    { x: 1550, type: 'fireball' }, { x: 1700, type: 'koopa' },
                    { x: 1850, type: 'goomba' }, { x: 2000, type: 'flying-koopa' },
                    { x: 2150, type: 'fireball' }, { x: 2300, type: 'koopa' },
                    { x: 2450, type: 'goomba' }, { x: 2600, type: 'flying-koopa' },
                    { x: 2750, type: 'fireball' }, { x: 2900, type: 'koopa' },
                    { x: 3050, type: 'goomba' }, { x: 3200, type: 'flying-koopa' },
                    { x: 3350, type: 'fireball' }, { x: 3500, type: 'koopa' },
                    { x: 3650, type: 'goomba' }, { x: 3800, type: 'flying-koopa' },
                    { x: 3950, type: 'fireball' }, { x: 4100, type: 'koopa' },
                    { x: 4250, type: 'goomba' }, { x: 4400, type: 'flying-koopa' },
                    { x: 4550, type: 'fireball' }, { x: 4700, type: 'koopa' },
                    { x: 4850, type: 'goomba' }, { x: 5000, type: 'flying-koopa' },
                    { x: 5150, type: 'fireball' }, { x: 5300, type: 'koopa' },
                    { x: 5450, type: 'goomba' }, { x: 5600, type: 'flying-koopa' },
                    { x: 5750, type: 'koopa' }, { x: 5900, type: 'goomba' }
                ],
                floatingCoins: [
                    { x: 50, y: 320 },
                    { x: 250, y: 230 }, { x: 280, y: 230 },
                    { x: 450, y: 200 },
                    { x: 650, y: 230 }, { x: 680, y: 230 },
                    { x: 800, y: 150 }, { x: 830, y: 150 },
                    { x: 1050, y: 230 }, { x: 1080, y: 230 },
                    { x: 1350, y: 150 }, { x: 1380, y: 150 },
                    { x: 1550, y: 230 }, { x: 1580, y: 230 },
                    { x: 1750, y: 150 },
                    { x: 2050, y: 230 }, { x: 2080, y: 230 },
                    { x: 2550, y: 230 }, { x: 2580, y: 230 },
                    { x: 2850, y: 150 }, { x: 2880, y: 150 },
                    { x: 3050, y: 230 }, { x: 3080, y: 230 },
                    { x: 3450, y: 150 }, { x: 3480, y: 150 },
                    { x: 3850, y: 130 },
                    { x: 4150, y: 150 },
                    { x: 4550, y: 230 }, { x: 4580, y: 230 },
                    { x: 4950, y: 150 }, { x: 4980, y: 150 },
                    { x: 5150, y: 150 },
                    { x: 5550, y: 230 }, { x: 5580, y: 230 },
                    { x: 5750, y: 150 }, { x: 5780, y: 150 },
                    { x: 6000, y: 230 }, { x: 6030, y: 230 }
                ],
                flag: { x: 6200, y: groundY - 200 },
                theme: 'lava'
            }
        };
        const level = levelDefs[levelNum] || levelDefs[1];
        this.levelLength = level.length;
        level.ground.forEach(g => {
            this.platforms.push({
                x: g.x, y: groundY, width: g.width, height: 70,
                type: 'ground'
            });
        });
        level.platforms.forEach(p => {
            const plat = {
                x: p.x, y: p.y, width: p.width, height: 32,
                type: p.type, used: false, content: p.content,
                bounceOffset: 0, bounceDir: 0,
                origX: p.x, origY: p.y,
                moving: p.moving || false,
                moveRange: p.moveRange || 0,
                moveSpeed: p.moveSpeed || 0,
                moveTime: 0
            };
            this.platforms.push(plat);
        });
        level.pipes.forEach(p => {
            this.platforms.push({
                x: p.x, y: p.y, width: p.width, height: p.height,
                type: 'pipe'
            });
        });
        level.enemies.forEach(e => {
            this.enemies.push(this.createEnemy(e.type, e.x, groundY));
        });
        this.playerStats.totalEnemiesInLevel = level.enemies.length;
        level.floatingCoins.forEach(c => {
            this.coins_list.push({
                x: c.x, y: c.y, width: 24, height: 24,
                collected: false, frame: 0
            });
        });
        this.flag = { x: level.flag.x, y: level.flag.y, height: 200, reached: false };
        this.player = new Player(50, groundY - 40, this.sprites);
    }

    createEnemy(type, x, groundY) {
        const baseY = (type === 'flying-koopa' || type === 'fireball') ? groundY - 120 : groundY - 30;
        const speedScale = 1 + (this.currentLevel - 1) * 0.12;
        const baseSpeed = {
            'goomba': -1.0,
            'koopa': -1.2,
            'flying-koopa': -1.0,
            'fireball': -1.4
        };
        const enemy = {
            x, y: baseY, width: 30, height: 30,
            type, vx: (baseSpeed[type] || -1.0) * speedScale, vy: 0, alive: true,
            frame: 0, frameCounter: 0,
            shell: false, shellMoving: false, shellVx: 0,
            stunTimer: 0, baseY: baseY, flyTime: 0
        };
        if (type === 'koopa' || type === 'flying-koopa') {
            enemy.height = 38;
        }
        if (type === 'flying-koopa') {
            enemy.vy = 0.5;
        }
        if (type === 'fireball') {
            enemy.width = 28;
            enemy.height = 28;
            enemy.vy = 0;
        }
        return enemy;
    }

    getLevelTheme(levelNum) {
        const levelDefs = { 3: 'cave', 4: 'sky', 5: 'lava' };
        return levelDefs[levelNum] || 'default';
    }

    pauseGame() {
        this.engine.pause();
        this.engine.stateManager.setState('PAUSED');
        const pauseScore = document.getElementById('pause-score');
        if (pauseScore) pauseScore.textContent = String(this.score).padStart(6, '0');
        const pauseCombo = document.getElementById('pause-combo');
        if (pauseCombo) pauseCombo.textContent = this.combo.count + 'x';
    }

    resumeGame() {
        this.engine.resume();
        this.engine.stateManager.setState('PLAYING');
    }

    saveGame() {
        const saveData = {
            score: this.score,
            coins: this.coins,
            lives: this.lives,
            level: this.currentLevel,
            time: this.time,
            playerState: this.player.state,
            playerX: this.player.x,
            playerY: this.player.y
        };
        if (this.engine.saveManager.save(saveData)) {
            this.showMessage('游戏已保存!');
        } else {
            this.showMessage('保存失败!');
        }
    }

    loadGame() {
        const saveData = this.engine.saveManager.load();
        if (saveData) {
            this.score = saveData.score;
            this.coins = saveData.coins;
            this.lives = saveData.lives;
            this.currentLevel = saveData.level;
            this.time = saveData.time;
            this.loadLevel(this.currentLevel);
            this.player.state = saveData.playerState;
            this.player.x = saveData.playerX;
            this.player.y = saveData.playerY;
            this.engine.setScene(new GameScene(this.engine, this.sprites, this));
            this.engine.stateManager.setState('PLAYING');
            this.running = true;
            this.showMessage('存档已加载!');
        } else {
            this.showMessage('没有找到存档!');
        }
    }

    returnToMenu() {
        this.engine.stop();
        this.engine.stateManager.setState('MENU');
        this.engine.setScene(new MenuScene(this.engine, this.sprites));
        this.engine.start();
    }

    restartGame() {
        this.engine.stop();
        this.startGame();
    }

    showMessage(text) {
        const msg = document.createElement('div');
        msg.style.cssText = `
            position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.8); color: #FFD700; padding: 1rem 2rem;
            border-radius: 5px; font-size: 1.2rem; z-index: 1000;
        `;
        msg.textContent = text;
        document.body.appendChild(msg);
        setTimeout(() => msg.remove(), 1500);
    }

    addFloatingText(x, y, text, color = '#FFD700', size = 16) {
        this.floatingTexts.push({
            x, y, text, color, size,
            vy: -2,
            life: 60,
            maxLife: 60
        });
    }

    triggerScreenShake(intensity = 5, duration = 10) {
        this.screenShake.active = true;
        this.screenShake.intensity = intensity;
        this.screenShake.duration = duration;
    }

    addCombo(count) {
        this.combo.count += count;
        this.combo.timer = this.combo.decayTime;
        if (this.combo.count > this.combo.maxCombo) {
            this.combo.maxCombo = this.combo.count;
        }
        if (this.combo.count > this.achievements.maxCombo) {
            this.achievements.maxCombo = this.combo.count;
        }
    }

    updateCombo() {
        if (this.combo.timer > 0) {
            this.combo.timer--;
            if (this.combo.timer <= 0) {
                this.combo.count = 0;
            }
        }
    }

    getComboMultiplier() {
        if (this.combo.count >= 10) return 5;
        if (this.combo.count >= 7) return 3;
        if (this.combo.count >= 4) return 2;
        if (this.combo.count >= 2) return 1.5;
        return 1;
    }

    checkAchievement(name) {
        const achievementDefs = {
            firstBlood: this.achievements.totalKills >= 1,
            comboMaster: this.combo.maxCombo >= 5,
            comboLegend: this.combo.maxCombo >= 10,
            coinCollector: this.achievements.totalCoins >= 50,
            secretHunter: this.achievements.secretFound,
            levelComplete: this.achievements.levelsCompleted >= 1,
            allLevels: this.achievements.levelsCompleted >= 5
        };
        if (achievementDefs[name]) {
            return true;
        }
        return false;
    }

    updateHUD() {
        const scoreEl = document.getElementById('score-display');
        if (scoreEl) scoreEl.textContent = String(this.score).padStart(6, '0');
        const coinEl = document.getElementById('coin-display');
        if (coinEl) coinEl.textContent = '×' + String(this.coins).padStart(2, '0');
        const levelEl = document.getElementById('level-display');
        if (levelEl) levelEl.textContent = '1-' + this.currentLevel;
        const timeEl = document.getElementById('time-display');
        if (timeEl) {
            const time = Math.ceil(this.time);
            timeEl.textContent = time;
            timeEl.classList.toggle('time-warning', time <= 30);
        }
        const livesEl = document.getElementById('lives-display');
        if (livesEl) livesEl.textContent = '❤'.repeat(Math.max(0, this.lives));
        const stateEl = document.getElementById('state-display');
        if (stateEl && this.player) {
            const stateMap = { small: '小', big: '大', fire: '火' };
            const stateLabels = { small: '小', big: '大', fire: '火' };
            const stateColors = { small: '#888888', big: '#4CAF50', fire: '#FF4500' };
            stateEl.textContent = stateLabels[this.player.state] || '小';
            stateEl.style.color = stateColors[this.player.state] || '#888888';
        }
    }

    gameOver() {
        this.running = false;
        this.engine.stateManager.setState('GAMEOVER');
        const scoreEl = document.getElementById('final-score');
        if (scoreEl) scoreEl.textContent = '分数: ' + this.score;
        const maxComboEl = document.getElementById('gameover-max-combo');
        if (maxComboEl) maxComboEl.textContent = this.achievements.maxCombo;
        const killsEl = document.getElementById('gameover-kills');
        if (killsEl) killsEl.textContent = this.achievements.totalKills;
        const coinsEl = document.getElementById('gameover-coins');
        if (coinsEl) coinsEl.textContent = this.achievements.totalCoins;
        this.engine.particleSystem.clear();
        this.floatingTexts = [];
    }

    levelComplete() {
        const timeBonus = Math.floor(this.time) * 10;
        const comboBonus = Math.floor(this.combo.maxCombo * 50);
        this.score += timeBonus + comboBonus;
        this.achievements.levelsCompleted++;
        if (this.combo.maxCombo >= 5) {
            this.achievements.maxCombo = Math.max(this.achievements.maxCombo, this.combo.maxCombo);
        }
        let msg = '关卡完成! 时间奖励: +' + timeBonus;
        if (comboBonus > 0) {
            msg += ' 连击奖励: +' + comboBonus;
        }
        this.showMessage(msg);
        this.triggerScreenShake(8, 15);
        for (let i = 0; i < 30; i++) {
            this.engine.particleSystem.emit(
                this.engine.width / 2 + (Math.random() - 0.5) * 400,
                this.engine.height / 2,
                'star', 3
            );
        }
        setTimeout(() => {
            this.currentLevel++;
            if (this.currentLevel > 5) {
                this.currentLevel = 1;
            }
            this.combo.count = 0;
            this.combo.timer = 0;
            this.floatingTexts = [];
            this.loadLevel(this.currentLevel);
            this.engine.setScene(new GameScene(this.engine, this.sprites, this));
        }, 2000);
    }
}

class Player {
    constructor(x, y, sprites) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.vx = 0;
        this.vy = 0;
        this.speed = 4;
        this.runSpeed = 7;
        this.jumpForce = -12;
        this.onGround = false;
        this.state = 'small';
        this.direction = 1;
        this.frame = 0;
        this.frameCounter = 0;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.starTimer = 0;
        this.fireTimer = 0;
        this.crouching = false;
        this.firing = false;
        this.fireCooldown = 0;
        this.dead = false;
        this.deathTimer = 0;
        this.sprites = sprites;
    }

    update(input, gravity, platforms, engine) {
        if (this.dead) {
            this.deathTimer++;
            this.vy += gravity * 0.5;
            this.y += this.vy;
            return;
        }
        if (this.starTimer > 0) {
            this.starTimer--;
            this.invincible = true;
        } else {
            this.invincible = false;
        }
        if (this.fireCooldown > 0) this.fireCooldown--;
        if (this.invincibleTimer > 0) {
            this.invincibleTimer--;
            this.invincible = true;
        } else {
            this.invincible = false;
        }
        const currentSpeed = input.isPressed('ShiftLeft') || input.isPressed('ShiftRight') ? this.runSpeed : this.speed;
        if (input.isPressed('ArrowLeft')) {
            this.vx -= 0.8;
            this.direction = -1;
        } else if (input.isPressed('ArrowRight')) {
            this.vx += 0.8;
            this.direction = 1;
        } else {
            this.vx *= 0.82;
        }
        this.vx = Math.max(-currentSpeed, Math.min(currentSpeed, this.vx));
        if (Math.abs(this.vx) < 0.1) this.vx = 0;
        const jumpKey = input.isPressed('ArrowUp') || input.isPressed('Space');
        if (jumpKey && this.onGround) {
            this.vy = this.jumpForce;
            this.onGround = false;
        }
        if (!jumpKey && this.vy < -4) {
            this.vy = -4;
        }
        if (input.isPressed('ArrowDown') && this.onGround) {
            this.crouching = true;
        } else {
            this.crouching = false;
        }
        if (input.isPressed('KeyZ') && this.state === 'fire' && this.fireCooldown <= 0) {
            this.fire(engine);
            this.fireCooldown = 12;
        }
        this.vy += gravity;
        if (this.vy > 15) this.vy = 15;
        this.x += this.vx;
        this.handleHorizontalCollision(platforms);
        this.y += this.vy;
        this.onGround = false;
        this.handleVerticalCollision(platforms);
        this.x = Math.max(0, this.x);
        this.frameCounter++;
        if (this.frameCounter >= 8) {
            this.frameCounter = 0;
            this.frame++;
        }
    }

    fire(engine) {
        const scene = engine.currentScene;
        if (!scene) return;
        const projectile = {
            x: this.x + (this.direction > 0 ? this.width : -10),
            y: this.y + this.height / 2 - 5,
            width: 10, height: 10,
            vx: this.direction * 8, vy: 0,
            life: 120,
            noGravity: true
        };
        scene.game.projectiles.push(projectile);
    }

    handleHorizontalCollision(platforms) {
        platforms.forEach(p => {
            const collision = this.checkPlatformCollision(p);
            if (collision === 'left' || collision === 'right') {
                if (collision === 'left') {
                    this.x = p.x - this.width;
                } else {
                    this.x = p.x + p.width;
                }
                this.vx = 0;
            }
        });
    }

    handleVerticalCollision(platforms) {
        platforms.forEach(p => {
            const collision = this.checkPlatformCollision(p);
            if (collision === 'top') {
                this.y = p.y - this.height;
                this.vy = 0;
                this.onGround = true;
                if (p.type === 'question' && p.bounceOffset === 0 && !p.used) {
                    this.hitQuestionBlock(p);
                } else if (p.type === 'brick' && this.state !== 'small') {
                    this.hitBrickBlock(p);
                }
            } else if (collision === 'bottom') {
                this.y = p.y + p.height;
                this.vy = 0;
                if (p.type === 'question' && !p.used) {
                    this.hitQuestionBlock(p);
                } else if (p.type === 'brick' && this.state !== 'small') {
                    this.hitBrickBlock(p);
                }
            }
        });
    }

    checkPlatformCollision(platform) {
        const prevBottom = this.y + this.height - this.vy;
        const prevX = this.x - this.vx;
        if (this.x + this.width > platform.x && this.x < platform.x + platform.width) {
            if (this.y + this.height >= platform.y && prevBottom <= platform.y + 8 && this.vy >= 0) {
                return 'top';
            }
            if (this.y <= platform.y + platform.height && this.y + this.height > platform.y + platform.height && this.vy < 0) {
                return 'bottom';
            }
        }
        if (this.y + this.height > platform.y + 6 && this.y < platform.y + platform.height - 6) {
            const prevRight = prevX + this.width;
            const prevLeft = prevX;
            if (prevRight <= platform.x + 2 && this.x + this.width > platform.x) {
                return 'left';
            }
            if (prevLeft >= platform.x + platform.width - 2 && this.x < platform.x + platform.width) {
                return 'right';
            }
        }
        return null;
    }

    hitQuestionBlock(block) {
        block.bounceOffset = -10;
        block.bounceDir = 1;
        if (block.content === 'coin') {
            game.coins++;
            game.achievements.totalCoins++;
            game.playerStats.coinsCollectedInLevel++;
            game.score += 200;
            game.addFloatingText(block.x, block.y - 30, '+200', '#FFD700');
            block.used = true;
        } else if (block.content === 'mushroom') {
            const powerup = {
                x: block.x, y: block.y - 30,
                width: 24, height: 24, vy: 0,
                type: 'mushroom', active: true, frame: 0
            };
            game.powerups.push(powerup);
            block.used = true;
        } else if (block.content === 'star') {
            const powerup = {
                x: block.x, y: block.y - 30,
                width: 24, height: 24, vy: 0, vx: 2,
                type: 'star', active: true, frame: 0
            };
            game.powerups.push(powerup);
            block.used = true;
        } else if (block.content === 'flower') {
            const powerup = {
                x: block.x, y: block.y - 30,
                width: 24, height: 28, vy: 0,
                type: 'flower', active: true, frame: 0
            };
            game.powerups.push(powerup);
            block.used = true;
        } else if (block.content === 'secret') {
            game.secretsFound++;
            game.achievements.secretFound = true;
            game.score += 500;
            game.addFloatingText(block.x, block.y - 30, 'SECRET! +500', '#00FF00', 18);
            game.triggerScreenShake(5, 10);
            for (let i = 0; i < 5; i++) {
                this.game.coins_list.push({
                    x: block.x + i * 30, y: block.y - 50,
                    width: 24, height: 24,
                    collected: false, frame: 0
                });
            }
            block.used = true;
        }
    }

    hitBrickBlock(block) {
        block.bounceOffset = -8;
        block.bounceDir = 1;
        game.engine.particleSystem.emit(block.x + 16, block.y, 'brick', 8);
    }

    growUp() {
        if (this.state === 'small') {
            this.state = 'big';
            this.height = 48;
            this.y -= 16;
        } else if (this.state === 'big') {
            this.state = 'fire';
        }
    }

    takeDamage() {
        if (this.invincible || this.dead) return false;
        if (this.starTimer > 0) return false;
        if (this.state === 'fire') {
            this.state = 'big';
            this.invincibleTimer = 90;
        } else if (this.state === 'big') {
            this.state = 'small';
            this.height = 32;
            this.invincibleTimer = 90;
        } else {
            this.die();
        }
        return true;
    }

    die() {
        if (this.dead) return;
        this.dead = true;
        this.vy = -10;
        this.vx = 0;
    }

    render(ctx) {
        if (this.dead) {
            this.sprites.drawMario(ctx, this.x, this.y, 0, this.state, this.direction, 'idle');
            return;
        }
        if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            return;
        }
        let displayFrame = 0;
        let action = 'idle';
        if (!this.onGround) {
            displayFrame = 1;
            action = 'jump';
        } else if (Math.abs(this.vx) > 0.5) {
            displayFrame = this.frame % 2;
            action = 'walk';
        }
        if (this.crouching) {
            displayFrame = 2;
            action = 'idle';
        }
        this.sprites.drawMario(ctx, this.x, this.y, displayFrame, this.state, this.direction, action);
    }
}

class GameScene {
    constructor(engine, sprites, gameRef) {
        this.engine = engine;
        this.sprites = sprites;
        this.game = gameRef;
    }

    update() {
        this.updatePlayer();
        this.updateEnemies();
        this.updatePowerups();
        this.updateProjectiles();
        this.updateCoins();
        this.updatePlatforms();
        this.updateFloatingTexts();
        this.updateScreenShake();
        this.game.updateCombo();
        this.checkWinCondition();
        this.updateTimer();
        this.updateHUD();
    }

    updateFloatingTexts() {
        this.game.floatingTexts = this.game.floatingTexts.filter(ft => {
            ft.y += ft.vy;
            ft.vy *= 0.95;
            ft.life--;
            return ft.life > 0;
        });
    }

    updateScreenShake() {
        if (this.game.screenShake.active) {
            this.game.screenShake.duration--;
            const intensity = this.game.screenShake.intensity;
            this.game.screenShake.offsetX = (Math.random() - 0.5) * intensity;
            this.game.screenShake.offsetY = (Math.random() - 0.5) * intensity;
            this.game.screenShake.intensity *= 0.9;
            if (this.game.screenShake.duration <= 0) {
                this.game.screenShake.active = false;
                this.game.screenShake.offsetX = 0;
                this.game.screenShake.offsetY = 0;
            }
        }
    }

    updatePlayer() {
        const player = this.game.player;
        if (!player) return;
        player.update(this.engine.input, this.engine.gravity, this.game.platforms, this.engine);
        this.engine.updateCamera(player);
        if (player.dead && player.deathTimer > 90) {
            this.game.lives--;
            if (this.game.lives <= 0) {
                this.game.gameOver();
            } else {
                this.game.loadLevel(this.game.currentLevel);
            }
        }
        if (player.y > 500) {
            player.die();
        }
    }

    updateEnemies() {
        const player = this.game.player;
        const camera = this.engine.camera;
        const viewport = this.engine.width;
        const skipMargin = 300;
        this.game.enemies.forEach(enemy => {
            if (!enemy.alive) return;
            if (enemy.shell && !enemy.shellMoving) return;
            if (enemy.x < camera.x - skipMargin || enemy.x > camera.x + viewport + skipMargin) return;
            enemy.frameCounter++;
            if (enemy.frameCounter >= 10) {
                enemy.frameCounter = 0;
                enemy.frame++;
            }
            if (enemy.type === 'flying-koopa') {
                enemy.flyTime += 0.03;
                enemy.x += enemy.vx;
                enemy.y = enemy.baseY + Math.sin(enemy.flyTime) * 40;
                if (enemy.x < 0 || enemy.x > this.game.levelLength) enemy.vx *= -1;
                this.game.platforms.forEach(p => {
                    if (enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                        enemy.y + enemy.height > p.y && enemy.y < p.y + p.height) {
                        enemy.vx *= -1;
                    }
                });
                this.checkPlayerEnemyCollision(enemy);
                return;
            }
            if (enemy.type === 'fireball') {
                enemy.vy += this.engine.gravity * 0.3;
                enemy.x += enemy.vx;
                enemy.y += enemy.vy;
                this.game.platforms.forEach(p => {
                    if (enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                        enemy.y + enemy.height >= p.y && enemy.y + enemy.height - enemy.vy <= p.y + 5) {
                        enemy.y = p.y - enemy.height;
                        enemy.vy = -6;
                    }
                    if (enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                        enemy.y + enemy.height > p.y && enemy.y < p.y + p.height) {
                        enemy.vx *= -1;
                    }
                });
                if (enemy.y > 500) {
                    enemy.alive = false;
                }
                this.checkPlayerEnemyCollision(enemy);
                return;
            }
            if (enemy.shell && enemy.shellMoving) {
                enemy.x += enemy.shellVx;
                const onPlatform = this.game.platforms.some(p =>
                    enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                    Math.abs(enemy.y + enemy.height - p.y) < 5
                );
                if (!onPlatform) {
                    enemy.shellMoving = false;
                    enemy.alive = false;
                    return;
                }
                this.game.platforms.forEach(p => {
                    if (enemy.x < p.x + p.width && enemy.x + enemy.width > p.x &&
                        enemy.y + enemy.height > p.y + 4 && enemy.y < p.y + p.height - 4) {
                        if (enemy.shellVx > 0 && enemy.x + enemy.width > p.x && enemy.x < p.x) {
                            enemy.shellVx *= -1;
                        } else if (enemy.shellVx < 0 && enemy.x < p.x + p.width && enemy.x + enemy.width > p.x + p.width) {
                            enemy.shellVx *= -1;
                        }
                    }
                });
                enemy.shellVx > 0 ? enemy.x += 2 : enemy.x -= 2;
                this.checkShellEnemyCollision(enemy);
                return;
            }
            enemy.vy += this.engine.gravity;
            enemy.x += enemy.vx;
            this.game.platforms.forEach(p => {
                if (enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                    enemy.y + enemy.height > p.y && enemy.y < p.y + p.height) {
                    if (enemy.vx > 0) {
                        enemy.x = p.x - enemy.width;
                        enemy.vx *= -1;
                    } else {
                        enemy.x = p.x + p.width;
                        enemy.vx *= -1;
                    }
                }
            });
            enemy.y += enemy.vy;
            this.game.platforms.forEach(p => {
                if (enemy.x + enemy.width > p.x && enemy.x < p.x + p.width &&
                    enemy.y + enemy.height >= p.y && enemy.y + enemy.height - enemy.vy <= p.y + 5) {
                    enemy.y = p.y - enemy.height;
                    enemy.vy = 0;
                }
            });
            if (enemy.y > 500) {
                enemy.alive = false;
            }
            this.checkPlayerEnemyCollision(enemy);
        });
        this.game.enemies = this.game.enemies.filter(e => e.alive || (e.shell && !e.shellMoving));
    }

    checkPlayerEnemyCollision(enemy) {
        const player = this.game.player;
        if (!player || player.dead || !this.checkCollision(player, enemy)) return;
        if (player.starTimer > 0) {
            this.killEnemy(enemy);
            const multiplier = this.game.getComboMultiplier();
            const baseScore = Math.floor(100 * multiplier);
            this.game.score += baseScore;
            this.game.achievements.totalKills++;
            this.game.addCombo(1);
            this.game.addFloatingText(enemy.x, enemy.y - 20, '+' + baseScore, '#FFD700');
            if (multiplier > 1) {
                this.game.addFloatingText(enemy.x, enemy.y - 40, 'x' + multiplier + ' COMBO!', '#FF6347');
            }
            return;
        }
        if (enemy.shell && !enemy.shellMoving) {
            enemy.shellMoving = true;
            enemy.shellVx = player.x < enemy.x ? 8 : -8;
            const multiplier = this.game.getComboMultiplier();
            const baseScore = Math.floor(400 * multiplier);
            this.game.score += baseScore;
            this.game.addCombo(1);
            this.game.addFloatingText(enemy.x, enemy.y - 20, '+' + baseScore, '#FF6347');
            this.game.triggerScreenShake(3, 5);
            return;
        }
        if (player.vy > 0 && player.y + player.height - player.vy < enemy.y + enemy.height / 2) {
            if (enemy.type === 'goomba') {
                enemy.alive = false;
                this.engine.particleSystem.emit(enemy.x + 15, enemy.y, 'enemy', 6);
                this.game.achievements.totalKills++;
                this.game.playerStats.enemiesKilledInLevel++;
                this.game.addCombo(1);
                const multiplier = this.game.getComboMultiplier();
                const baseScore = Math.floor(100 * multiplier);
                this.game.score += baseScore;
                this.game.addFloatingText(enemy.x, enemy.y - 20, '+' + baseScore, '#FFD700');
                if (this.game.combo.count >= 5) {
                    this.game.addFloatingText(enemy.x, enemy.y - 45, this.game.combo.count + ' COMBO!', '#FF4500', 18);
                    this.game.triggerScreenShake(4, 8);
                }
            } else if (enemy.type === 'koopa' || enemy.type === 'flying-koopa') {
                if (!enemy.shell) {
                    enemy.shell = true;
                    enemy.shellMoving = false;
                    enemy.height = 24;
                    enemy.y += 14;
                    enemy.vx = 0;
                    this.game.achievements.totalKills++;
                    this.game.playerStats.enemiesKilledInLevel++;
                    this.game.addCombo(1);
                    const multiplier = this.game.getComboMultiplier();
                    const baseScore = Math.floor(100 * multiplier);
                    this.game.score += baseScore;
                    this.game.addFloatingText(enemy.x, enemy.y - 20, '+' + baseScore, '#FFD700');
                    this.game.triggerScreenShake(3, 5);
                }
            } else if (enemy.type === 'fireball') {
                enemy.alive = false;
                this.engine.particleSystem.emit(enemy.x + 14, enemy.y, 'enemy', 8);
                this.game.achievements.totalKills++;
                this.game.playerStats.enemiesKilledInLevel++;
                this.game.addCombo(1);
                const multiplier = this.game.getComboMultiplier();
                const baseScore = Math.floor(200 * multiplier);
                this.game.score += baseScore;
                this.game.addFloatingText(enemy.x, enemy.y - 20, '+' + baseScore, '#FFD700');
                this.game.triggerScreenShake(4, 6);
            }
            player.vy = -8;
        } else {
            if (player.takeDamage()) {
                if (player.dead) return;
                this.game.combo.count = 0;
                this.game.combo.timer = 0;
                this.game.triggerScreenShake(6, 12);
            }
        }
    }

    checkShellEnemyCollision(shell) {
        this.game.enemies.forEach(enemy => {
            if (enemy === shell || !enemy.alive) return;
            if (this.checkCollision(shell, enemy)) {
                this.killEnemy(enemy);
            }
        });
    }

    killEnemy(enemy) {
        enemy.alive = false;
        this.engine.particleSystem.emit(enemy.x + 15, enemy.y, 'enemy', 10);
        this.game.addCombo(1);
    }

    updatePowerups() {
        this.game.powerups.forEach(p => {
            if (!p.active) return;
            p.frame++;
            if (p.type === 'mushroom') {
                p.vy += this.engine.gravity;
                p.y += p.vy;
                if (p.vy >= 0) {
                    p.vx = 2;
                    p.x += p.vx;
                    this.game.platforms.forEach(plat => {
                        if (p.x + p.width > plat.x && p.x < plat.x + plat.width &&
                            p.y + p.height >= plat.y && p.y + p.height - p.vy <= plat.y + 5) {
                            p.y = plat.y - p.height;
                            p.vy = 0;
                        }
                    });
                }
            } else if (p.type === 'star') {
                p.vy += this.engine.gravity;
                p.x += p.vx;
                p.y += p.vy;
                this.game.platforms.forEach(plat => {
                    if (p.x + p.width > plat.x && p.x < plat.x + plat.width &&
                        p.y + p.height >= plat.y && p.y + p.height - p.vy <= plat.y + 5) {
                        p.y = plat.y - p.height;
                        p.vy = -8;
                    }
                });
            }
            const player = this.game.player;
            if (player && !player.dead && this.checkCollision(player, p)) {
                this.collectPowerup(p);
            }
            if (p.y > 500) p.active = false;
        });
        this.game.powerups = this.game.powerups.filter(p => p.active);
    }

    collectPowerup(powerup) {
        powerup.active = false;
        const player = this.game.player;
        if (powerup.type === 'mushroom') {
            player.growUp();
            const multiplier = this.game.getComboMultiplier();
            const baseScore = Math.floor(1000 * multiplier);
            this.game.score += baseScore;
            this.engine.particleSystem.emit(powerup.x, powerup.y, 'powerup', 12);
            this.game.addFloatingText(powerup.x, powerup.y - 20, 'MUSHROOM! +' + baseScore, '#FF6347', 16);
            this.game.triggerScreenShake(5, 10);
        } else if (powerup.type === 'flower') {
            if (player.state === 'small') player.growUp();
            player.state = 'fire';
            const multiplier = this.game.getComboMultiplier();
            const baseScore = Math.floor(1000 * multiplier);
            this.game.score += baseScore;
            this.engine.particleSystem.emit(powerup.x, powerup.y, 'powerup', 12);
            this.game.addFloatingText(powerup.x, powerup.y - 20, 'FIRE! +' + baseScore, '#FF4500', 16);
            this.game.triggerScreenShake(6, 12);
        } else if (powerup.type === 'star') {
            player.starTimer = 600;
            const multiplier = this.game.getComboMultiplier();
            const baseScore = Math.floor(1000 * multiplier);
            this.game.score += baseScore;
            this.engine.particleSystem.emit(powerup.x, powerup.y, 'star', 15);
            this.game.addFloatingText(powerup.x, powerup.y - 20, 'STAR! +' + baseScore, '#FFFF00', 18);
            this.game.triggerScreenShake(8, 15);
        }
    }

    updateProjectiles() {
        const camera = this.engine.camera;
        const viewport = this.engine.width;
        this.game.projectiles.forEach(proj => {
            proj.life--;
            if (proj.x < camera.x - 100 || proj.x > camera.x + viewport + 100) {
                proj.life = 0;
                return;
            }
            if (!proj.noGravity) {
                proj.vy += this.engine.gravity * 0.3;
            }
            proj.x += proj.vx;
            proj.y += proj.vy;
            this.game.platforms.forEach(p => {
                if (proj.x + proj.width > p.x && proj.x < p.x + p.width &&
                    proj.y + proj.height > p.y && proj.y < p.y + p.height) {
                    proj.life = 0;
                    this.engine.particleSystem.emit(proj.x, proj.y, 'powerup', 4);
                }
            });
            this.game.enemies.forEach(enemy => {
                if (!enemy.alive) return;
                if (this.checkCollision(proj, enemy)) {
                    proj.life = 0;
                    this.killEnemy(enemy);
                }
            });
        });
        this.game.projectiles = this.game.projectiles.filter(p => p.life > 0);
    }

    updateCoins() {
        const player = this.game.player;
        if (!player || player.dead) return;
        this.game.coins_list.forEach(coin => {
            if (coin.collected) return;
            coin.frame++;
            if (this.checkCollision(player, coin)) {
                coin.collected = true;
                this.game.coins++;
                this.game.achievements.totalCoins++;
                if (typeof skinShop !== 'undefined') {
                    skinShop.addCoins(1);
                }
                const multiplier = this.game.getComboMultiplier();
                const baseScore = Math.floor(200 * multiplier);
                this.game.score += baseScore;
                this.engine.particleSystem.emit(coin.x + 8, coin.y + 8, 'coin', 8);
                this.game.addFloatingText(coin.x, coin.y - 15, '+' + baseScore, '#FFD700', 14);
                if (this.game.coins > 0 && this.game.coins % 10 === 0) {
                    this.game.addFloatingText(coin.x, coin.y - 35, '10 COINS!', '#FF6347', 18);
                    this.game.triggerScreenShake(3, 8);
                }
            }
        });
    }

    updatePlatforms() {
        this.game.platforms.forEach(p => {
            if (p.bounceOffset !== 0) {
                p.bounceOffset += p.bounceDir * 2;
                if (p.bounceOffset >= 0) {
                    p.bounceOffset = 0;
                    p.bounceDir = 0;
                }
            }
            if (p.moving && p.type === 'platform') {
                p.moveTime += p.moveSpeed;
                p.x = p.origX + Math.sin(p.moveTime) * p.moveRange;
            }
        });
        const player = this.game.player;
        if (player && !player.dead) {
            this.game.platforms.forEach(p => {
                if (!p.moving || p.type !== 'platform') return;
                if (player.onGround &&
                    player.x + player.width > p.x - 5 && player.x < p.x + p.width + 5 &&
                    Math.abs(player.y + player.height - p.y) < 5) {
                    const dx = Math.sin(p.moveTime) * p.moveRange -
                        Math.sin(p.moveTime - p.moveSpeed) * p.moveRange;
                    player.x += dx;
                }
            });
        }
    }

    updateTimer() {
        this.game.timeCounter++;
        if (this.game.timeCounter >= 60) {
            this.game.timeCounter = 0;
            this.game.time--;
            if (this.game.time <= 0) {
                this.game.player.die();
            }
        }
    }

    updateHUD() {
        this.game.updateHUD();
    }

    checkWinCondition() {
        const player = this.game.player;
        const flag = this.game.flag;
        if (!player || !flag || flag.reached || player.dead) return;
        if (player.x + player.width > flag.x && player.x < flag.x + 40 &&
            player.y + player.height > flag.y && player.y < flag.y + flag.height) {
            flag.reached = true;
            this.game.levelComplete();
        }
    }

    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    render(ctx) {
        const game = this.game;
        const theme = this.game.getLevelTheme(game.currentLevel);
        const frustum = this.engine.frustum;
        if (game.screenShake.active) {
            ctx.save();
            ctx.translate(game.screenShake.offsetX, game.screenShake.offsetY);
        }
        this.sprites.drawBackground(ctx, game.currentLevel, theme);
        game.platforms.forEach(p => {
            if (!frustum.isVisible(p.x, p.y, p.width, p.height + 10)) return;
            const drawY = p.y + (p.bounceOffset || 0);
            if (p.type === 'ground') {
                if (theme === 'lava') {
                    this.sprites.drawGround(ctx, p.x, drawY, p.width, p.height);
                    ctx.fillStyle = '#FF4500';
                    ctx.fillRect(p.x, drawY, p.width, 6);
                } else if (theme === 'cave') {
                    ctx.fillStyle = '#3a3a5c';
                    ctx.fillRect(p.x, drawY, p.width, p.height);
                    ctx.fillStyle = '#5a5a7c';
                    const brickSize = 20;
                    for (let bx = p.x; bx < p.x + p.width; bx += brickSize) {
                        for (let by = drawY; by < drawY + p.height; by += brickSize / 2) {
                            ctx.strokeRect(bx, by, brickSize, brickSize / 2);
                        }
                    }
                } else {
                    this.sprites.drawGround(ctx, p.x, drawY, p.width, p.height);
                }
            } else if (p.type === 'pipe') {
                if (theme === 'lava') {
                    ctx.fillStyle = '#4a4a4a';
                    ctx.fillRect(p.x + 4, drawY + 20, p.width - 8, p.height - 20);
                    ctx.fillRect(p.x, drawY, p.width, 20);
                    ctx.fillStyle = '#6a6a6a';
                    ctx.fillRect(p.x + 6, drawY + 22, 8, p.height - 24);
                    ctx.fillRect(p.x + 2, drawY + 2, 8, 16);
                } else {
                    this.sprites.drawPipe(ctx, p.x, drawY, p.width, p.height);
                }
            } else if (p.type === 'brick') {
                if (theme === 'cave') {
                    ctx.fillStyle = '#4a4a6c';
                    ctx.fillRect(p.x, drawY, p.width, p.height);
                    ctx.strokeStyle = '#6a6a8c';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(p.x, drawY, p.width, p.height);
                } else {
                    this.sprites.drawBrick(ctx, p.x, drawY, p.width, p.height);
                }
            } else if (p.type === 'question') {
                this.sprites.drawQuestionBlock(ctx, p.x, drawY, p.used);
            } else if (p.type === 'platform') {
                if (theme === 'sky') {
                    ctx.fillStyle = '#E0E0FF';
                    ctx.fillRect(p.x, drawY, p.width, p.height);
                    ctx.strokeStyle = '#B0B0FF';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(p.x, drawY, p.width, p.height);
                    ctx.fillStyle = '#F0F0FF';
                    ctx.fillRect(p.x + 2, drawY + 2, p.width - 4, 4);
                } else if (theme === 'lava') {
                    ctx.fillStyle = '#5a5a5a';
                    ctx.fillRect(p.x, drawY, p.width, p.height);
                    ctx.strokeStyle = '#7a7a7a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(p.x, drawY, p.width, p.height);
                } else {
                    ctx.fillStyle = '#8B7355';
                    ctx.fillRect(p.x, drawY, p.width, p.height);
                    ctx.strokeStyle = '#6B5335';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(p.x, drawY, p.width, p.height);
                    ctx.fillStyle = '#A0896B';
                    ctx.fillRect(p.x + 2, drawY + 2, p.width - 4, 4);
                }
            }
        });
        if (game.flag && frustum.isVisible(game.flag.x, game.flag.y, 40, game.flag.height)) {
            if (theme === 'lava') {
                ctx.fillStyle = '#888';
                ctx.fillRect(game.flag.x, game.flag.y, 4, game.flag.height);
                ctx.fillStyle = '#FF4500';
                ctx.beginPath();
                ctx.moveTo(game.flag.x + 4, game.flag.y + 10);
                ctx.lineTo(game.flag.x + 40, game.flag.y + 25);
                ctx.lineTo(game.flag.x + 4, game.flag.y + 40);
                ctx.closePath();
                ctx.fill();
            } else {
                this.sprites.drawFlag(ctx, game.flag.x, game.flag.y, game.flag.height);
            }
        }
        game.coins_list.forEach(coin => {
            if (coin.collected) return;
            if (!frustum.isVisible(coin.x, coin.y, coin.width, coin.height)) return;
            this.sprites.drawCoin(ctx, coin.x, coin.y, coin.frame);
        });
        game.powerups.forEach(p => {
            if (!p.active) return;
            if (!frustum.isVisible(p.x, p.y, p.width, p.height)) return;
            if (p.type === 'mushroom') {
                this.sprites.drawMushroom(ctx, p.x, p.y);
            } else if (p.type === 'flower') {
                this.sprites.drawFlower(ctx, p.x, p.y, p.frame);
            } else if (p.type === 'star') {
                this.sprites.drawStar(ctx, p.x, p.y, p.frame);
            }
        });
        game.enemies.forEach(enemy => {
            if (!enemy.alive) return;
            if (!frustum.isVisible(enemy.x, enemy.y, enemy.width, enemy.height)) return;
            if (enemy.shell && !enemy.shellMoving) {
                if (enemy.type === 'koopa' || enemy.type === 'flying-koopa') {
                    this.sprites.drawKoopaShell(ctx, enemy.x, enemy.y);
                } else {
                    this.sprites.drawGoombaShell(ctx, enemy.x, enemy.y);
                }
            } else {
                if (enemy.type === 'goomba') {
                    this.sprites.drawGoomba(ctx, enemy.x, enemy.y, enemy.frame);
                } else if (enemy.type === 'koopa') {
                    this.sprites.drawKoopa(ctx, enemy.x, enemy.y, enemy.frame, enemy.vx > 0 ? 1 : -1);
                } else if (enemy.type === 'flying-koopa') {
                    this.sprites.drawFlyingKoopa(ctx, enemy.x, enemy.y, enemy.frame, enemy.vx > 0 ? 1 : -1);
                } else if (enemy.type === 'fireball') {
                    this.sprites.drawFireball(ctx, enemy.x, enemy.y, enemy.frame);
                }
            }
        });
        game.projectiles.forEach(proj => {
            if (!frustum.isVisible(proj.x, proj.y, proj.width, proj.height)) return;
            ctx.fillStyle = '#FF4500';
            ctx.beginPath();
            ctx.arc(proj.x + 5, proj.y + 5, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(proj.x + 5, proj.y + 5, 3, 0, Math.PI * 2);
            ctx.fill();
        });
        if (game.player) {
            game.player.render(ctx);
        }
        if (theme === 'lava') {
            ctx.fillStyle = 'rgba(255, 69, 0, 0.15)';
            ctx.fillRect(0, 0, game.engine.width, game.engine.height);
        }
        game.floatingTexts.forEach(ft => {
            const alpha = ft.life / ft.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = ft.color;
            ctx.font = `bold ${ft.size}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'rgba(0,0,0,0.5)';
            ctx.lineWidth = 3;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillText(ft.text, ft.x, ft.y);
        });
        ctx.globalAlpha = 1;
        if (game.combo.count >= 2) {
            const comboX = game.engine.width / 2;
            const comboY = 60;
            const comboScale = 1 + Math.min(game.combo.count * 0.05, 0.5);
            const comboColor = game.combo.count >= 10 ? '#FF4500' :
                               game.combo.count >= 7 ? '#FF6347' :
                               game.combo.count >= 4 ? '#FFD700' : '#FFFFFF';
            ctx.save();
            ctx.translate(comboX, comboY);
            ctx.scale(comboScale, comboScale);
            ctx.fillStyle = comboColor;
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'rgba(0,0,0,0.7)';
            ctx.lineWidth = 4;
            ctx.strokeText(game.combo.count + 'x COMBO!', 0, 0);
            ctx.fillText(game.combo.count + 'x COMBO!', 0, 0);
            ctx.restore();
        }
        if (game.screenShake.active) {
            ctx.restore();
        }
    }
}

class MenuScene {
    constructor(engine, sprites) {
        this.engine = engine;
        this.sprites = sprites;
        this.frame = 0;
    }

    update() {
        this.frame++;
    }

    render(ctx) {
        this.sprites.drawBackground(ctx, 1);
        const groundY = 380;
        this.sprites.drawGround(ctx, 0, groundY, 800, 70);
        this.sprites.drawMario(ctx, 350, groundY - 40, Math.floor(this.frame / 10) % 2, 'big', 1);
        this.sprites.drawGoomba(ctx, 200, groundY - 30, Math.floor(this.frame / 10) % 2);
        this.sprites.drawKoopa(ctx, 550, groundY - 38, Math.floor(this.frame / 10) % 2, -1);
        this.sprites.drawMushroom(ctx, 280, groundY - 50);
        this.sprites.drawStar(ctx, 480, groundY - 50, this.frame);
    }
}

const game = new Game();

window.addEventListener('DOMContentLoaded', () => {
    game.init();
});
