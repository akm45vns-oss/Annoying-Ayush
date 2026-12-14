import React, { useState } from 'react';
import { X, Check, CheckCheck, Shuffle } from 'lucide-react';
import {
  WARDROBE_CATEGORIES, WARDROBE_ITEMS, equipItem, getWardrobeItemById,
  isEquipped, normalizeWardrobe, shuffleWardrobe
} from '../utils/wardrobeData';
import GarmentPreview from './GarmentPreview';
import { saveProgression } from '../utils/progressionStorage';
import { soundManager } from '../utils/audioEffects';

export default function WardrobePanel({
  isOpen,
  onClose,
  progression,
  onUpdateProgression,
  onSpeechComment
}) {
  const equipped = normalizeWardrobe(progression.wardrobe?.equipped);
  const currentLook = WARDROBE_ITEMS.outfits.find(look => isEquipped(equipped, look));
  const [activeCategory, setActiveCategory] = useState(() => {
    if (currentLook) return 'outfits';
    if (equipped.top.startsWith('vest_') || equipped.pants.startsWith('boxers_')) return 'innerwear';
    return equipped.top.startsWith('tshirt_') ? 'tshirt' : 'shirt';
  });

  if (!isOpen) return null;
  const items = WARDROBE_ITEMS[activeCategory];

  const applyLook = next => {
    soundManager.playPop();
    const updated = {
      ...progression,
      wardrobe: { ...progression.wardrobe, equipped: next }
    };
    saveProgression(updated);
    onUpdateProgression(updated);
  };

  const handleRandomize = () => {
    if (activeCategory === 'outfits') {
      const otherLooks = items.filter(look => look !== currentLook && !look.pieces.pants.startsWith('boxers_'));
      applyLook(equipItem(equipped, otherLooks[Math.floor(Math.random() * otherLooks.length)]));
      return;
    }
    const next = shuffleWardrobe(equipped, activeCategory === 'innerwear');
    applyLook(next);
    if (activeCategory === 'shirt' || activeCategory === 'tshirt') {
      setActiveCategory(next.top.startsWith('tshirt_') ? 'tshirt' : 'shirt');
    }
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
            {currentLook && <span className="current-look" role="status">{currentLook.name}</span>}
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
              <GarmentPreview className="wardrobe-tab-image" item={getWardrobeItemById(cat.previewId)} />
              <span className="pill-label">{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Outfit previews */}
        <div className="wardrobe-grid-container" key={activeCategory}>
          <div className="wardrobe-gallery">
            {items.map((item) => {
              const selected = isEquipped(equipped, item);

              return (
                <button
                  type="button"
                  aria-label={item.name}
                  aria-pressed={selected}
                  key={item.id} 
                  className={`wardrobe-card ${selected ? 'equipped' : ''}`}
                  onClick={() => applyLook(equipItem(equipped, item))}
                >
                  {/* Top-Right Equipped Check Badge */}
                  {selected && (
                    <span className="wardrobe-equipped-check" title="Equipped">
                      <Check size={11} strokeWidth={3.5} />
                    </span>
                  )}

                  <GarmentPreview item={item} />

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
            <span>{activeCategory === 'innerwear' ? 'Shuffle set' : 'Shuffle outfit'}</span>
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
