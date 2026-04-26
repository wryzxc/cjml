/**
 * 皮肤商店 - 皮肤数据定义
 */

const SKIN_CATEGORIES = {
    MARIO: 'mario',
    GOOMBA: 'goomba',
    KOOPA: 'koopa',
    BLOCKS: 'blocks',
    EFFECTS: 'effects'
};

const SKINS = [
    // 马里奥皮肤
    {
        id: 'mario_classic',
        name: '经典马里奥',
        category: SKIN_CATEGORIES.MARIO,
        price: 0,
        rarity: 'default',
        description: '原汁原味的马里奥形象',
        colors: {
            hat: '#E73C3C',
            shirt: '#E73C3C',
            overalls: '#3C3CE7',
            shoes: '#8B4513',
            skin: '#FFCC99',
            gloves: '#FFFFFF'
        }
    },
    {
        id: 'mario_fire',
        name: '火焰马里奥',
        category: SKIN_CATEGORIES.MARIO,
        price: 2000,
        rarity: 'rare',
        description: '拥有火焰力量的马里奥',
        colors: {
            hat: '#FFFFFF',
            shirt: '#FF4500',
            overalls: '#FFD700',
            shoes: '#8B4513',
            skin: '#FFCC99',
            gloves: '#FFFFFF'
        }
    },
    {
        id: 'mario_gold',
        name: '黄金马里奥',
        category: SKIN_CATEGORIES.MARIO,
        price: 5000,
        rarity: 'epic',
        description: '闪耀的黄金战士',
        colors: {
            hat: '#FFD700',
            shirt: '#FFD700',
            overalls: '#DAA520',
            shoes: '#B8860B',
            skin: '#FFCC99',
            gloves: '#FFFFFF'
        }
    },
    {
        id: 'mario_shadow',
        name: '暗影马里奥',
        category: SKIN_CATEGORIES.MARIO,
        price: 3000,
        rarity: 'rare',
        description: '神秘的暗影战士',
        colors: {
            hat: '#4B0082',
            shirt: '#4B0082',
            overalls: '#2F0852',
            shoes: '#1A0030',
            skin: '#FFCC99',
            gloves: '#888888'
        }
    },
    {
        id: 'mario_snow',
        name: '冰雪马里奥',
        category: SKIN_CATEGORIES.MARIO,
        price: 4000,
        rarity: 'rare',
        description: '来自冰天雪地的勇士',
        colors: {
            hat: '#87CEEB',
            shirt: '#E0F7FF',
            overalls: '#4169E1',
            shoes: '#191970',
            skin: '#FFCC99',
            gloves: '#F0F8FF'
        }
    },
    // 蘑菇怪皮肤
    {
        id: 'goomba_classic',
        name: '经典蘑菇怪',
        category: SKIN_CATEGORIES.GOOMBA,
        price: 0,
        rarity: 'default',
        description: '经典的蘑菇怪形象',
        colors: {
            body: '#8B4513',
            head: '#A0522D',
            foot: '#654321',
            eye: '#000000'
        }
    },
    {
        id: 'goomba_gold',
        name: '黄金蘑菇怪',
        category: SKIN_CATEGORIES.GOOMBA,
        price: 3000,
        rarity: 'epic',
        description: '闪闪发光的黄金蘑菇怪',
        colors: {
            body: '#FFD700',
            head: '#DAA520',
            foot: '#B8860B',
            eye: '#000000'
        }
    },
    {
        id: 'goomba_pink',
        name: '粉红蘑菇怪',
        category: SKIN_CATEGORIES.GOOMBA,
        price: 2000,
        rarity: 'rare',
        description: '可爱的粉色蘑菇怪',
        colors: {
            body: '#FF69B4',
            head: '#FFB6C1',
            foot: '#FF1493',
            eye: '#000000'
        }
    },
    // 乌龟皮肤
    {
        id: 'koopa_classic',
        name: '经典乌龟',
        category: SKIN_CATEGORIES.KOOPA,
        price: 0,
        rarity: 'default',
        description: '经典的乌龟士兵',
        colors: {
            body: '#00CC00',
            head: '#90EE90',
            shell: '#006400',
            foot: '#FFCC99',
            eye: '#000000'
        }
    },
    {
        id: 'koopa_fire',
        name: '火焰乌龟',
        category: SKIN_CATEGORIES.KOOPA,
        price: 3500,
        rarity: 'epic',
        description: '能喷吐火焰的乌龟',
        colors: {
            body: '#FF4500',
            head: '#FF6347',
            shell: '#8B0000',
            foot: '#FFD700',
            eye: '#FFFF00'
        }
    },
    {
        id: 'koopa_ice',
        name: '寒冰乌龟',
        category: SKIN_CATEGORIES.KOOPA,
        price: 3000,
        rarity: 'rare',
        description: '冻结一切的冰龟',
        colors: {
            body: '#00BFFF',
            head: '#87CEFA',
            shell: '#0000CD',
            foot: '#E0FFFF',
            eye: '#000000'
        }
    },
    // 方块皮肤
    {
        id: 'brick_classic',
        name: '经典砖块',
        category: SKIN_CATEGORIES.BLOCKS,
        price: 0,
        rarity: 'default',
        description: '经典的棕色砖块',
        colors: {
            base: '#C84C09',
            detail: '#A03800',
            line: '#8B4513'
        }
    },
    {
        id: 'brick_gold',
        name: '金砖块',
        category: SKIN_CATEGORIES.BLOCKS,
        price: 4000,
        rarity: 'epic',
        description: '价值连城的金砖',
        colors: {
            base: '#FFD700',
            detail: '#DAA520',
            line: '#B8860B'
        }
    },
    {
        id: 'brick_crystal',
        name: '水晶砖块',
        category: SKIN_CATEGORIES.BLOCKS,
        price: 5000,
        rarity: 'legendary',
        description: '闪闪发光的水晶',
        colors: {
            base: '#E0E0FF',
            detail: '#B0B0FF',
            line: '#8080FF'
        }
    },
    // 特效皮肤
    {
        id: 'star_rainbow',
        name: '彩虹星星',
        category: SKIN_CATEGORIES.EFFECTS,
        price: 6000,
        rarity: 'legendary',
        description: '彩虹色的无敌星星',
        colors: {
            primary: '#FF0000',
            secondary: '#00FF00',
            tertiary: '#0000FF',
            glow: '#FFFF00'
        }
    },
    {
        id: 'star_fire',
        name: '火焰星星',
        category: SKIN_CATEGORIES.EFFECTS,
        price: 4500,
        rarity: 'epic',
        description: '燃烧的星星',
        colors: {
            primary: '#FF4500',
            secondary: '#FFD700',
            tertiary: '#FF6347',
            glow: '#FF0000'
        }
    },
    {
        id: 'star_crystal',
        name: '水晶星星',
        category: SKIN_CATEGORIES.EFFECTS,
        price: 7000,
        rarity: 'legendary',
        description: '最珍贵的水晶星星',
        colors: {
            primary: '#00BFFF',
            secondary: '#E0FFFF',
            tertiary: '#87CEFA',
            glow: '#FFFFFF'
        }
    }
];

const SKIN_RARITY_CONFIG = {
    default: { color: '#888888', label: '默认', bg: '#2a2a2a' },
    rare: { color: '#4169E1', label: '稀有', bg: '#1a2a4a' },
    epic: { color: '#9400D3', label: '史诗', bg: '#2a1a3a' },
    legendary: { color: '#FFD700', label: '传说', bg: '#3a2a0a' }
};
