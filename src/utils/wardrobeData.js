export const WARDROBE_CATEGORIES = [
  { id: 'shirt', label: 'Shirt', previewId: 'shirt_navy' },
  { id: 'tshirt', label: 'T-shirt', previewId: 'tshirt_stripe' },
  { id: 'pants', label: 'Pants', previewId: 'pants_beige' },
  { id: 'shoes', label: 'Shoes', previewId: 'shoes_brown' }
];

const item = (id, name, color, description, pattern = 0) => ({
  id, name, color, description, pattern
});

export const WARDROBE_ITEMS = {
  shirt: [
    item('shirt_sage', 'Sage Oxford', '#899779', 'Button front', 1),
    item('shirt_rose', 'Dusty Rose', '#bd796c', 'Button front', 1),
    item('shirt_white', 'Classic White', '#e8e5df', 'Button front', 1),
    item('shirt_navy', 'Navy Oxford', '#263950', 'Button front', 1),
    item('shirt_maroon', 'Maroon', '#87374b', 'Button front', 1),
    item('shirt_check', 'Blue Check', '#7293aa', 'Checked fabric', 2)
  ],
  tshirt: [
    item('tshirt_original', 'Original Top', '#b39ddb', 'Original fabric'),
    item('tshirt_forest', 'Forest Green', '#34523e', 'Solid cotton'),
    item('tshirt_brick', 'Brick Red', '#943f32', 'Solid cotton'),
    item('tshirt_black', 'Black', '#292c32', 'Solid cotton'),
    item('tshirt_white', 'Ivory', '#e6e1d6', 'Solid cotton'),
    item('tshirt_stripe', 'Blue Stripe', '#7699bf', 'Striped cotton', 3)
  ],
  pants: [
    item('pants_original', 'Original Pants', '#37474f', 'Original fabric'),
    item('pants_olive', 'Olive Chinos', '#777652', 'Olive twill'),
    item('pants_lightdenim', 'Light Denim', '#92abc0', 'Light wash'),
    item('pants_denim', 'Blue Denim', '#345474', 'Dark blue'),
    item('pants_black', 'Black', '#242831', 'Charcoal'),
    item('pants_beige', 'Beige', '#b6a182', 'Warm neutral')
  ],
  shoes: [
    item('shoes_original', 'Original Shoes', '#fdfdfd', 'Original sneakers'),
    item('shoes_navy', 'Midnight Navy', '#303e54', 'Low-top sneakers'),
    item('shoes_wine', 'Burgundy', '#75444a', 'Low-top sneakers'),
    item('shoes_white', 'White', '#e9e9e6', 'Clean sneakers'),
    item('shoes_black', 'Black', '#25262a', 'Dark sneakers'),
    item('shoes_brown', 'Brown', '#79553d', 'Warm brown')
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
