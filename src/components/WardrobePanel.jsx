import React, { useState } from 'react';
import { X, Check, CheckCheck, Shuffle } from 'lucide-react';
import { WARDROBE_CATEGORIES, WARDROBE_ITEMS, normalizeWardrobe } from '../utils/wardrobeData';
import { saveProgression } from '../utils/progressionStorage';
import { soundManager } from '../utils/audioEffects';

export default function WardrobePanel({
  isOpen,
  onClose,
  progression,
  onUpdateProgression,
  onSpeechComment
}) {
  const [activeCategory, setActiveCategory] = useState(() =>
    normalizeWardrobe(progression.wardrobe?.equipped).top.startsWith('tshirt_') ? 'tshirt' : 'shirt'
  );

  if (!isOpen) return null;

  const equipped = normalizeWardrobe(progression.wardrobe?.equipped);
  const currentCategoryKey = ['shirt', 'tshirt'].includes(activeCategory) ? 'top' : activeCategory;

  const items = WARDROBE_ITEMS[activeCategory] || [];

  const handleEquip = (categoryKey, itemId) => {
    soundManager.playPop();
    const newEquipped = itemId;

    const updated = {
      ...progression,
      wardrobe: {
        ...progression.wardrobe,
        equipped: {
          ...equipped,
          [categoryKey]: newEquipped
        }
      }
    };
    saveProgression(updated);
    onUpdateProgression(updated);

  };

  const handleRandomize = () => {
    soundManager.playPop();
    const randomItem = items => items[Math.floor(Math.random() * items.length)].id;
    const newEquipped = {
      top: randomItem([...WARDROBE_ITEMS.shirt, ...WARDROBE_ITEMS.tshirt]),
      pants: randomItem(WARDROBE_ITEMS.pants),
      shoes: randomItem(WARDROBE_ITEMS.shoes)
    };

    const updated = {
      ...progression,
      wardrobe: {
        ...progression.wardrobe,
        equipped: newEquipped
      }
    };
    saveProgression(updated);
    onUpdateProgression(updated);

    setActiveCategory(newEquipped.top.startsWith('tshirt_') ? 'tshirt' : 'shirt');
  };

  const handleSaveLook = () => {
    soundManager.playPop();
    onSpeechComment?.("Look saved!");
    onClose();
  };


  return (
    <div className="wardrobe-inline">
      <div
        className="wardrobe-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="false"
        aria-label="Ayush's Wardrobe"
      >
        <div className="wardrobe-sheet-handle" />

        {/* Wardrobe Header */}
        <div className="wardrobe-header">
          <div className="wardrobe-title-wrap">
            <h2 className="wardrobe-title">Wardrobe</h2>
          </div>
          <button 
            type="button" 
            className="wardrobe-close-btn" 
            onClick={onClose}
            aria-label="Close wardrobe"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category Pill Tabs */}
        <div className="wardrobe-tabs-bar">
          {WARDROBE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              aria-pressed={activeCategory === cat.id}
              type="button"
              className={`wardrobe-category-pill ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => {
                soundManager.playPop();
                setActiveCategory(cat.id);
              }}
            >
              <img className="wardrobe-tab-image" src={`/wardrobe/${cat.previewId}.jpg`} alt="" />
              <span className="pill-label">{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Outfit previews */}
        <div className="wardrobe-grid-container" key={activeCategory}>
          <div className="wardrobe-gallery">
            {items.map((item) => {
              const isEquipped = equipped[currentCategoryKey] === item.id;

              return (
                <button
                  type="button"
                  aria-label={item.name}
                  aria-pressed={isEquipped}
                  key={item.id} 
                  className={`wardrobe-card ${isEquipped ? 'equipped' : ''}`}
                  onClick={() => handleEquip(currentCategoryKey, item.id)}
                >
                  {/* Top-Right Equipped Check Badge */}
                  {isEquipped && (
                    <span className="wardrobe-equipped-check" title="Equipped">
                      <Check size={11} strokeWidth={3.5} />
                    </span>
                  )}

                  <img className="garment-preview" src={item.id === 'tshirt_original' ? '/wardrobe/tshirt_forest.jpg' : `/wardrobe/${item.id}.jpg`}
                    data-tone={item.id === 'tshirt_original' ? 'lilac' : undefined} alt="" />

                  <span className="wardrobe-card-text">
                    <span className="wardrobe-item-title">{item.name}</span>
                    <span className="wardrobe-item-subtitle">{item.description}</span>
                  </span>

                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Action Footer Bar */}
        <div className="wardrobe-footer-bar">

          <button
            type="button"
            className="wardrobe-random-btn"
            onClick={handleRandomize}
            aria-label="Randomize Outfit"
          >
            <Shuffle size={16} />
            <span>Shuffle outfit</span>
          </button>

          <button
            type="button"
            className="wardrobe-save-btn"
            onClick={handleSaveLook}
            aria-label="Save Look"
          >
            <CheckCheck size={16} />
            <span>Save Look</span>
          </button>
        </div>
      </div>
    </div>
  );
}
