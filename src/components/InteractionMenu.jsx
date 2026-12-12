import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { soundManager } from '../utils/audioEffects';
import ChatPanel from './ChatPanel';

const actions = [
  ['kiss', 'Kiss', 'kiss'],
  ['hug', 'Hug', 'bear'],
  ['blush', 'Blush', 'blush'],
  ['cuddle', 'Cuddle', 'moon'],
  ['laugh', 'Tease', 'laugh'],
  ['loveNote', 'Love Note', 'letter']
];

export default function InteractionMenu({
  onTriggerAction, currentAction, activeTab, setActiveTab, gfName, ayushName, onAyushReply, children
}) {
  function select(tab) {
    soundManager.playPop();
    setActiveTab(tab);
  }

  if (activeTab === 'chat') {
    return (
      <div className="chat-window">
        <ChatPanel isOpen onClose={() => select('play')} gfName={gfName}
          ayushName={ayushName} onAyushReply={onAyushReply} />
      </div>
    );
  }

  if (activeTab === 'romance') {
    return (
      <div className="romance-tray" role="group" aria-label="Play and romance">
        <button className="round-control" type="button" onClick={() => select('play')} aria-label="Back to home">
          <ArrowLeft />
        </button>
        {actions.map(([id, label, art]) => (
          <button type="button" key={id} onClick={() => onTriggerAction(id)}
            className={`gesture ${currentAction === id ? 'is-playing' : ''}`}>
            <span className={`toy toy-${art}`} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="play-controls">
      <button type="button" className="play-key pink-key" onClick={() => select('romance')}>
        <span className="toy toy-wings" aria-hidden="true" />
        <span>Play &amp; Romance</span>
      </button>
      {children}
      <button type="button" className="play-key purple-key" onClick={() => select('chat')}>
        <span className="toy toy-chat" aria-hidden="true" />
        <span>AI Chat</span>
      </button>
    </div>
  );
}
