import { InventoryItem } from './types';

export const STARTER_INVENTORY: InventoryItem[] = [
  {
    id: 'burger',
    name: 'Pixel Burger',
    category: 'food',
    quantity: 3,
    description: 'Restores 35 health instantly.',
    healAmount: 35,
    price: 25,
  },
  {
    id: 'energy_drink',
    name: 'Volt Soda',
    category: 'food',
    quantity: 3,
    description: 'Refills 60 stamina and 10 health.',
    staminaAmount: 60,
    healAmount: 10,
    price: 15,
  },
  {
    id: 'vest_light',
    name: 'Street Vest',
    category: 'equipment',
    quantity: 1,
    description: 'Adds 50 protective armor.',
    armorAmount: 50,
    price: 250,
  },
  {
    id: 'ammo_pack',
    name: 'Pulse Cells',
    category: 'equipment',
    quantity: 2,
    description: 'Adds +30 blaster ammo charges.',
    price: 120,
  },
  {
    id: 'key_stratum',
    name: 'Comet GT Key',
    category: 'vehicle_key',
    quantity: 1,
    description: 'Starter key fob registered to your garage.',
  },
  {
    id: 'jacket_denim',
    name: 'Blue Street Jacket',
    category: 'clothing',
    quantity: 1,
    description: 'Equip to change your top to Cobalt Blue.',
    color: '#2563eb',
    equipped: true,
  },
  {
    id: 'jacket_crimson',
    name: 'Crimson Racing Jacket',
    category: 'clothing',
    quantity: 1,
    description: 'Equip to change your top to Crimson Red.',
    color: '#dc2626',
  },
];

export interface ShopCatalogItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category: InventoryItem['category'];
  healAmount?: number;
  staminaAmount?: number;
  armorAmount?: number;
  color?: string;
}

export const SUPERMARKET_ITEMS: ShopCatalogItem[] = [
  { id: 'soda', name: 'Sprunk Fizz', price: 12, description: 'Restores 40 stamina.', category: 'food', staminaAmount: 40 },
  { id: 'chips', name: 'Retro Chips', price: 18, description: 'Restores 20 health.', category: 'food', healAmount: 20 },
  { id: 'sandwich', name: 'Club Sandwich', price: 32, description: 'Restores 45 health and 25 stamina.', category: 'food', healAmount: 45, staminaAmount: 25 },
  { id: 'medkit', name: 'First-Aid Kit', price: 140, description: 'Fully restores 100 health.', category: 'equipment', healAmount: 100 },
  { id: 'ammo_pack', name: 'Pulse Cells (+30)', price: 120, description: 'Adds 30 blaster energy charges.', category: 'equipment' },
  { id: 'vest_light', name: 'Tactical Armor', price: 250, description: 'Restores 60 armor.', category: 'equipment', armorAmount: 60 },
  { id: 'fishing_lure', name: 'Golden Lure', price: 80, description: 'Increases rare catch value while fishing.', category: 'misc' },
];

export const RESTAURANT_ITEMS: ShopCatalogItem[] = [
  { id: 'burger', name: 'Double Pixel Burger', price: 28, description: 'Classic diner favorite. +40 HP.', category: 'food', healAmount: 40 },
  { id: 'taco', name: 'Vespucci Fish Taco', price: 24, description: 'Fresh boardwalk taco. +35 HP, +20 Stamina.', category: 'food', healAmount: 35, staminaAmount: 20 },
  { id: 'pizza', name: 'Supreme Slice', price: 30, description: 'Hot pepperoni slice. +45 HP.', category: 'food', healAmount: 45 },
  { id: 'steak', name: 'Vinewood Ribeye', price: 95, description: 'Gourmet plate. +100 HP, +50 Stamina.', category: 'food', healAmount: 100, staminaAmount: 50 },
  { id: 'coffee', name: 'Espresso Shot', price: 14, description: 'Instant energy boost. +80 Stamina.', category: 'food', staminaAmount: 80 },
];

export const CLOTHING_ITEMS: ShopCatalogItem[] = [
  { id: 'cloth_gold', name: 'Sunset Bomber', price: 180, description: 'Amber-gold street jacket.', category: 'clothing', color: '#f59e0b' },
  { id: 'cloth_emerald', name: 'Emerald Track Top', price: 160, description: 'Breathable athletic jacket.', category: 'clothing', color: '#10b981' },
  { id: 'cloth_purple', name: 'Midnight Hoodie', price: 210, description: 'Plush clubwear hoodie.', category: 'clothing', color: '#9333ea' },
  { id: 'cloth_cyan', name: 'Harbor Windbreaker', price: 175, description: 'Weather-resistant coastal shell.', category: 'clothing', color: '#06b6d4' },
  { id: 'cloth_white', name: 'Ivory Suit Jacket', price: 420, description: 'High-end tailored blazer.', category: 'clothing', color: '#f1f5f9' },
  { id: 'cloth_black', name: 'Stealth Leather', price: 340, description: 'Classic matte-black moto jacket.', category: 'clothing', color: '#111827' },
  { id: 'cloth_pink', name: 'Coral Vintage Tee', price: 135, description: 'Bright boardwalk summer top.', category: 'clothing', color: '#ec4899' },
];

export const VENDING_ITEMS: ShopCatalogItem[] = [
  { id: 'energy_drink', name: 'Volt Soda', price: 15, description: '+60 Stamina, +10 HP.', category: 'food', staminaAmount: 60, healAmount: 10 },
  { id: 'snack_bar', name: 'Choco Bar', price: 10, description: '+22 HP.', category: 'food', healAmount: 22 },
  { id: 'water_bottle', name: 'Spring Water', price: 8, description: '+40 Stamina.', category: 'food', staminaAmount: 40 },
];
