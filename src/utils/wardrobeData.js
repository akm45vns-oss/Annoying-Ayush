export const WARDROBE_CATEGORIES = [
  { id: 'shirt', label: 'Shirt', icon: '👔' },
  { id: 'tshirt', label: 'T-shirt', icon: '👕' },
  { id: 'pants', label: 'Pants', icon: '👖' },
  { id: 'shoes', label: 'Shoes', icon: '👟' }
];

const item = (id, name, color, description, icon, pattern = 0) => ({
  id, name, color, description, icon, pattern
});

export const WARDROBE_ITEMS = {
  shirt: [
    item('shirt_white', 'Classic White', '#e8e5df', 'Button front', '👔', 1),
    item('shirt_navy', 'Navy Oxford', '#263950', 'Button front', '👔', 1),
    item('shirt_maroon', 'Maroon', '#87374b', 'Button front', '👔', 1),
    item('shirt_check', 'Blue Check', '#7293aa', 'Checked fabric', '👔', 2)
  ],
  tshirt: [
    item('tshirt_original', 'Original Top', '#b39ddb', 'Original fabric', '👕'),
    item('tshirt_black', 'Black', '#292c32', 'Solid cotton', '👕'),
    item('tshirt_white', 'Ivory', '#e6e1d6', 'Solid cotton', '👕'),
    item('tshirt_stripe', 'Blue Stripe', '#7699bf', 'Striped cotton', '👕', 3)
  ],
  pants: [
    item('pants_original', 'Original Pants', '#37474f', 'Original fabric', '👖'),
    item('pants_denim', 'Blue Denim', '#345474', 'Dark blue', '👖'),
    item('pants_black', 'Black', '#242831', 'Charcoal', '👖'),
    item('pants_beige', 'Beige', '#b6a182', 'Warm neutral', '👖')
  ],
  shoes: [
    item('shoes_original', 'Original Shoes', '#fdfdfd', 'Original sneakers', '👟'),
    item('shoes_white', 'White', '#e9e9e6', 'Clean sneakers', '👟'),
    item('shoes_black', 'Black', '#25262a', 'Dark sneakers', '👟'),
    item('shoes_brown', 'Brown', '#79553d', 'Warm brown', '👟')
  ]
};

export function getWardrobeItemById(id) {
  return Object.values(WARDROBE_ITEMS).flat().find(item => item.id === id) || null;
}

export function normalizeWardrobe(equipped = {}) {
  const legacy = {
    costume_tuxedo: { top: 'shirt_navy', pants: 'pants_black', shoes: 'shoes_black' },
    costume_pajamas: { top: 'tshirt_stripe', pants: 'pants_denim', shoes: 'shoes_white' },
    costume_traditional: { top: 'shirt_maroon', pants: 'pants_beige', shoes: 'shoes_brown' }
  };
  const choices = { ...legacy[equipped.costume], ...equipped };
  const valid = (id, categories) => categories.some(category => WARDROBE_ITEMS[category].some(item => item.id === id));
  return {
    top: valid(choices.top, ['shirt', 'tshirt']) ? choices.top : 'tshirt_original',
    pants: valid(choices.pants, ['pants']) ? choices.pants : 'pants_original',
    shoes: valid(choices.shoes, ['shoes']) ? choices.shoes : 'shoes_original'
  };
}
