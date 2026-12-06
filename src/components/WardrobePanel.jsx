import React, { useState } from 'react';
import { X, Check, Sparkles, Dices } from 'lucide-react';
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
  const [activeCategory, setActiveCategory] = useState('shirt');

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

    if (onSpeechComment) {
      onSpeechComment("How do I look?");
    }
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

    if (onSpeechComment) {
      onSpeechComment("Ooh! Check out this brand new combo! 🎲✨");
    }
  };

  const handleSaveLook = () => {
    soundManager.playPop();
    if (onSpeechComment) {
      onSpeechComment("I look amazing! Look saved forever! 💖✨");
    }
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
            <h2 className="wardrobe-title">Ayush's Wardrobe 👗</h2>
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
              type="button"
              className={`wardrobe-category-pill ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => {
                soundManager.playPop();
                setActiveCategory(cat.id);
              }}
            >
              <span className="pill-icon">{cat.icon}</span>
              <span className="pill-label">{cat.label}</span>
            </button>
          ))}
        </div>

        {/* 3-Column Item Grid */}
        <div className="wardrobe-grid-container">
          <div className="wardrobe-items-3col">
            {items.map((item) => {
              const isEquipped = equipped[currentCategoryKey] === item.id;

              return (
                <div 
                  key={item.id} 
                  className={`wardrobe-card ${isEquipped ? 'equipped' : ''}`}
                  onClick={() => handleEquip(currentCategoryKey, item.id)}
                >
                  {/* Top-Right Equipped Check Badge */}
                  {isEquipped && (
                    <div className="wardrobe-equipped-check" title="Equipped">
                      <Check size={11} strokeWidth={3.5} />
                    </div>
                  )}

                  <div className="wardrobe-icon-circle" style={{ backgroundColor: item.color ? item.color + '18' : '#f1f5f9' }}>
                    <span className="wardrobe-card-emoji">{item.icon}</span>
                  </div>

                  <div className="wardrobe-card-text">
                    <span className="wardrobe-item-title">{item.name}</span>
                    <span className="wardrobe-item-subtitle">{item.description}</span>
                  </div>

                  <button
                    type="button"
                    className={`wardrobe-action-btn ${isEquipped ? 'btn-equipped' : 'btn-wear'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEquip(currentCategoryKey, item.id);
                    }}
                  >
                    {isEquipped ? 'EQUIPPED' : 'Wear'}
                  </button>
                </div>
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
            <Dices size={16} />
            <span>Random</span>
          </button>

          <button
            type="button"
            className="wardrobe-save-btn"
            onClick={handleSaveLook}
            aria-label="Save Look"
          >
            <Sparkles size={15} />
            <span>Save Look</span>
          </button>
        </div>
      </div>
    </div>
  );
}
