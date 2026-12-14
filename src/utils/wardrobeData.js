export const WARDROBE_CATEGORIES = [
  { id: 'outfits', label: 'Outfits', previewId: 'date_night' },
  { id: 'shirt', label: 'Shirt', previewId: 'shirt_navy' },
  { id: 'tshirt', label: 'T-shirt', previewId: 'tshirt_stripe' },
  { id: 'pants', label: 'Pants', previewId: 'pants_beige' },
  { id: 'shoes', label: 'Shoes', previewId: 'shoes_brown' },
  { id: 'innerwear', label: 'Innerwear', previewId: 'boxers_navy' }
];

const item = (id, name, color, description, pattern = 0) => ({
  id, name, color, description, pattern
});

const look = (id, name, description, top, pants, shoes) => ({
  id, name, description, pieces: { top, pants, shoes }
});

export const WARDROBE_ITEMS = {
  outfits: [
    look('date_night', 'Date Night', 'Rose & charcoal', 'shirt_rose', 'pants_black', 'shoes_wine'),
    look('cafe_walk', 'Café Walk', 'Sage & sand', 'shirt_sage', 'pants_beige', 'shoes_brown'),
    look('blue_hour', 'Blue Hour', 'Stripes & denim', 'tshirt_stripe', 'pants_denim', 'shoes_white'),
    look('movie_date', 'Movie Date', 'Black & light wash', 'tshirt_black', 'pants_lightdenim', 'shoes_black'),
    look('lazy_sunday', 'Lazy Sunday', 'Ivory & navy checks', 'vest_ivory', 'boxers_navy', 'socks_ivory'),
    look('midnight', 'Midnight', 'Navy & sky blue', 'vest_navy', 'boxers_blue', 'socks_navy')
  ],
  shirt: [
    item('shirt_sage', 'Sage Oxford', '#899779', 'Button front', 1),
    item('shirt_rose', 'Dusty Rose', '#bd796c', 'Button front', 1),
    item('shirt_white', 'Classic White', '#e8e5df', 'Button front', 1),
    item('shirt_navy', 'Navy Oxford', '#263950', 'Button front', 1),
    item('shirt_maroon', 'Maroon', '#87374b', 'Button front', 1),
    item('shirt_check', 'Blue Check', '#7293aa', 'Checked fabric', 2)
  ],
  tshirt: [
    item('tshirt_original', 'Lilac', '#b39ddb', 'Solid cotton'),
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
    item('shoes_brown', 'Brown', '#79553d', 'Warm brown'),
    item('socks_ivory', 'Ivory Socks', '#ede7d8', 'Ribbed cotton'),
    item('socks_navy', 'Navy Socks', '#283653', 'Ribbed cotton'),
    item('socks_grey', 'Grey Socks', '#91939a', 'Ribbed cotton')
  ],
  innerwear: [
    item('vest_ivory', 'Ivory Vest', '#ede7d8', 'Ribbed cotton'),
    item('vest_navy', 'Navy Vest', '#283653', 'Ribbed cotton'),
    item('vest_sage', 'Sage Vest', '#83967d', 'Ribbed cotton'),
    item('boxers_navy', 'Navy Boxers', '#293e61', 'Windowpane check', 2),
    item('boxers_blue', 'Blue Boxers', '#789bbd', 'Pinstripes', 3),
    item('boxers_sage', 'Sage Boxers', '#788970', 'Soft cotton')
  ]
};

// Presets write the same three slots as individual pieces. Swapping a single
// piece never leaves a separate, stale outfit id in a player's saved game.
const byId = new Map(Object.values(WARDROBE_ITEMS).flat().map(entry => [entry.id, entry]));
const slots = { shirt: 'top', tshirt: 'top', vest: 'top', pants: 'pants', boxers: 'pants', shoes: 'shoes', socks: 'shoes' };

export function getWardrobeItemById(id) {
  return byId.get(id) || null;
}

// Outfits combine the individual previews. Cotton basics are drawn inline.
export function garmentImagePath(item) {
  if (item.pieces || /^(vest|boxers|socks)_/.test(item.id)) return null;
  // The original avatar image shows a jacket. Tint the short-sleeve tee instead.
  const imageId = item.id === 'tshirt_original' ? 'tshirt_forest' : item.id;
  return '/wardrobe/' + imageId + '.jpg';
}

function slotFor(id) {
  const entry = byId.get(id);
  return entry && !entry.pieces ? slots[id.split('_')[0]] : null;
}

export function isEquipped(equipped, entry) {
  return entry.pieces
    ? Object.entries(entry.pieces).every(([slot, id]) => equipped[slot] === id)
    : equipped[slotFor(entry.id)] === entry.id;
}

export function equipItem(equipped, entry) {
  return normalizeWardrobe(entry.pieces || { ...equipped, [slotFor(entry.id)]: entry.id });
}

export function shuffleWardrobe(equipped, innerwear) {
  const choices = innerwear
    ? [...WARDROBE_ITEMS.innerwear, ...WARDROBE_ITEMS.shoes.filter(item => item.id.startsWith('socks_'))]
    : [...WARDROBE_ITEMS.shirt, ...WARDROBE_ITEMS.tshirt, ...WARDROBE_ITEMS.pants,
      ...WARDROBE_ITEMS.shoes.filter(item => item.id.startsWith('shoes_'))];
  const pick = slot => {
    const options = choices.filter(entry => slotFor(entry.id) === slot && entry.id !== equipped[slot]);
    return options[Math.floor(Math.random() * options.length)].id;
  };
  return { top: pick('top'), pants: pick('pants'), shoes: pick('shoes') };
}

export function normalizeWardrobe(equipped = {}) {
  const legacy = {
    costume_tuxedo: { top: 'shirt_navy', pants: 'pants_black', shoes: 'shoes_black' },
    costume_pajamas: { top: 'tshirt_stripe', pants: 'pants_denim', shoes: 'shoes_white' },
    costume_traditional: { top: 'shirt_maroon', pants: 'pants_beige', shoes: 'shoes_brown' }
  };
  const choices = { ...legacy[equipped?.costume], ...equipped };
  return {
    top: slotFor(choices.top) === 'top' ? choices.top : 'tshirt_original',
    pants: slotFor(choices.pants) === 'pants' ? choices.pants : 'pants_original',
    shoes: slotFor(choices.shoes) === 'shoes' ? choices.shoes : 'shoes_original'
  };
}
