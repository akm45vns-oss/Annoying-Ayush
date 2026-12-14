import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  X, 
  Trash2, 
  Sparkles, 
  RotateCcw, 
  AlertCircle,
  Heart,
  Mic,
  Volume2,
  VolumeX,
  Square
} from 'lucide-react';
import { soundManager } from '../utils/audioEffects';
import { generateOfflineFallback, detectCharacterReaction } from '../utils/aiPersonality';
import { getBanterReply } from '../utils/chatBanter';
import { loadChatHistory, saveChatHistory, clearChatHistory } from '../utils/chatStorage';
import { clonedVoiceEngine } from '../utils/clonedVoiceEngine';

const DEFAULT_TEXTING_STYLE = 'Keep replies short and casual. Mix English and Hinglish naturally. Slang I use: yaar, arey.';
const TEXTING_STYLE_STORAGE_KEY = 'annoying-ayush-texting-style';

const createChatMsg = (idPrefix, sender, text, isOffline = false, provider = undefined) => ({
  id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  sender,
  text,
  timestamp: Date.now(),
  isOfflineFallback: isOffline,
  ...(provider ? { provider } : {})
});

export default function ChatPanel({
  isOpen,
  onClose,
  gfName = 'Babe',
  ayushName = 'Ayush',
  onAyushReply = () => {}
}) {
  const [messages, setMessages] = useState(() => {
    const saved = loadChatHistory();
    if (saved && saved.length > 0) return saved;
    // Friendly initial welcome message
    return [
      createChatMsg('welcome', 'ayush', `Hey ${gfName}! ❤️ Type anything to me—ask me what I'm doing, tease me, or send me some love!`)
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking'); // 'live' | 'offline' | 'checking'
  const [activeProvider, setActiveProvider] = useState('');
  const [lastFailedMessage, setLastFailedMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [speakReplies, setSpeakReplies] = useState(false);
  const [dictationError, setDictationError] = useState('');
  const [isDictating, setIsDictating] = useState(false);
  const [textingStyle, setTextingStyle] = useState(() => {
    try {
      return window.localStorage.getItem(TEXTING_STYLE_STORAGE_KEY) || DEFAULT_TEXTING_STYLE;
    } catch {
      return DEFAULT_TEXTING_STYLE;
    }
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const isSubmittingRef = useRef(false);
  const abortControllerRef = useRef(null);
  const dictationRef = useRef(null);

  useEffect(() => () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    dictationRef.current?.abort();
    clonedVoiceEngine.stopPlayback();
  }, []);

  const SUGGESTED_PROMPTS = [
    "Tell me a sweet joke! 😂",
    "What are you doing right now? 👀",
    "Give me a cute compliment 💕",
    "Why are you so annoying? 😜"
  ];

  const handleToggleDictation = () => {
    soundManager.playPop();
    setDictationError('');
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      setDictationError('Voice typing is unavailable in this browser. You can still type a message.');
      return;
    }

    if (isDictating) {
      if (dictationRef.current) {
        try { dictationRef.current.stop(); } catch {}
      }
      setIsDictating(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      setIsDictating(true);
      recognition.onresult = (event) => {
        if (dictationRef.current !== recognition) return;
        const transcript = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join('');
        setInputText(transcript.slice(0, 300));
      };
      recognition.onerror = event => {
        if (dictationRef.current !== recognition) return;
        setIsDictating(false);
        if (event.error === 'aborted') return;
        setDictationError(event.error === 'not-allowed'
          ? 'Allow microphone access to dictate a message.'
          : event.error === 'no-speech' ? 'No speech heard. Try again.'
          : 'Voice typing is unavailable. Try again or type your message.');
      };
      recognition.onend = () => {
        if (dictationRef.current !== recognition) return;
        dictationRef.current = null;
        setIsDictating(false);
      };

      dictationRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Dictation start failed:', err);
      setDictationError('Could not start voice typing. Check microphone access.');
      setIsDictating(false);
    }
  };

  const handleStopGeneration = () => {
    soundManager.playPop();
    if (abortControllerRef.current) {
      try { abortControllerRef.current.abort(); } catch {}
      abortControllerRef.current = null;
    }
    setIsTyping(false);
    isSubmittingRef.current = false;
  };

  // Auto-scroll to bottom of message list on new messages or typing state change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isTyping]);

  // Opening the keyboard automatically covers the conversation on phones.
  useEffect(() => {
    if (isOpen && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, [isOpen]);

  // Persist messages and the editable texting-style profile on this device.
  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TEXTING_STYLE_STORAGE_KEY, textingStyle.slice(0, 400));
    } catch {
      // Chat still works if browser storage is unavailable.
    }
  }, [textingStyle]);

  // Probe API readiness on mount so status badge transitions from 'checking' to actual live/offline status
  useEffect(() => {
    let isMounted = true;
    const probe = new AbortController();
    const timer = setTimeout(() => probe.abort(), 4000);
    fetch('/api/chat', { 
      method: 'GET', 
      headers: { 'x-app-client': 'annoying-ayush' },
      signal: probe.signal
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted) return;
        if (data && data.configured) {
          setApiStatus('live');
          if (data.provider) setActiveProvider(data.provider);
        } else {
          setApiStatus('offline');
          setActiveProvider('offline');
        }
      })
      .catch(() => {
        if (isMounted) {
          setApiStatus('offline');
          setActiveProvider('offline');
        }
      });
    return () => {
      isMounted = false;
      clearTimeout(timer);
      probe.abort();
    };
  }, []);

  // Quick emoji buttons for fast sweet messages
  const quickEmojis = ['❤️', '😘', '🥺', '😂', '🧸', '🌸'];

  const handleAddEmoji = (emoji) => {
    soundManager.playPop();
    setInputText(prev => prev.length + emoji.length <= 300 ? prev + emoji : prev);
    inputRef.current?.focus();
  };

  const handleClearChat = () => {
    soundManager.playPop();
    if (window.confirm(`Clear your chat history with ${ayushName}?`)) {
      handleStopGeneration();
      clearChatHistory();
      const freshWelcome = [
        createChatMsg('welcome-reset', 'ayush', `All fresh! What's on your mind today, ${gfName}? 🥰`)
      ];
      setMessages(freshWelcome);
      setErrorMessage('');
      setLastFailedMessage(null);
    }
  };

  const lastReply = messages.findLast(message => message.sender === 'ayush')?.text;

  const showReply = ({ reply, reaction, provider, isOfflineFallback }) => {
    const offline = Boolean(isOfflineFallback);
    if (provider !== 'banter') {
      setApiStatus(offline ? 'offline' : 'live');
      setActiveProvider(offline ? 'offline' : provider);
    }
    const message = createChatMsg('reply', 'ayush', reply, offline, provider);
    setMessages(previous => [...previous, message]);
    soundManager.playChime();
    onAyushReply(reply, reaction || detectCharacterReaction(reply));
    if (speakReplies) clonedVoiceEngine.speakPhraseWithMode(reply, 'device').catch(() => {});
  };

  const handleSend = async (textToSend = inputText, retry = false) => {
    const text = textToSend.trim();
    if (!text || isSubmittingRef.current) return;

    setDictationError('');
    if (dictationRef.current) {
      dictationRef.current.abort();
      dictationRef.current = null;
      setIsDictating(false);
    }
    isSubmittingRef.current = true;
    soundManager.playPop();
    setErrorMessage('');
    setLastFailedMessage(null);

    // A retry reuses the existing user bubble and the same style preferences.
    const history = retry ? messages.slice(0, -1) : messages;
    const historyPayload = history.slice(-6).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text
    }));

    if (!retry) {
      setMessages([...messages, createChatMsg('msg', 'user', text)]);
      setInputText('');
    }
    setIsTyping(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 13000);

    try {
      // Call server-side endpoint (/api/chat)
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-app-client': 'annoying-ayush'
        },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          gfName,
          ayushName,
          textingStyle: textingStyle.trim().slice(0, 400)
        }),
        signal: controller.signal
      });

      const data = await res.json().catch(() => null);

      if (abortControllerRef.current !== controller) return;
      if (res.ok && data && data.ok) {
        showReply(data);
      } else {
        showReply(generateOfflineFallback(text, gfName, ayushName, lastReply));
      }
    } catch (err) {
      if (abortControllerRef.current !== controller) return;
      const banter = getBanterReply(text, ayushName, lastReply);
      if (banter) {
        showReply({ ...banter, isOfflineFallback: true });
        return;
      }
      console.warn('Chat request error, using fallback or allowing retry:', err.message);
      setLastFailedMessage(text);
      setErrorMessage(
        'Could not reach AI server. You can retry, or tap below for an offline answer.'
      );
      soundManager.playBoing();
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsTyping(false);
        isSubmittingRef.current = false;
      }
    }
  };

  const handleUseOfflineFallback = () => {
    if (!lastFailedMessage) return;
    showReply(generateOfflineFallback(lastFailedMessage, gfName, ayushName, lastReply));
    setLastFailedMessage(null);
    setErrorMessage('');
  };

  const handleRetry = () => {
    if (lastFailedMessage) handleSend(lastFailedMessage, true);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="chat-panel-container"
      role="region"
      aria-label={`Chat with ${ayushName}`}
    >
      {/* Top Drag Handle / Header */}
      <div className="chat-header">
        <div className="chat-header-identity">
          <div className="chat-avatar-wrapper">
            <span className="toy toy-chat" aria-hidden="true" />
            <span className={`status-dot ${apiStatus === 'live' ? 'online' : 'offline'}`} />
          </div>
          <div>
            <h3 className="chat-title">Chat with {ayushName}</h3>
            <div className="chat-status-indicator">
              {apiStatus === 'live' ? (
                <span className="status-badge live-badge">
                  ⚡ Live AI {activeProvider ? `(${activeProvider.toUpperCase()})` : ''}
                </span>
              ) : apiStatus === 'checking' ? (
                <span className="status-badge checking-badge" title="Testing AI connection...">
                  ⏳ Connecting...
                </span>
              ) : (
                <span className="status-badge offline-badge" title="Using saved replies while AI is unavailable.">
                  📱 Offline replies
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className={`chat-icon-btn ${speakReplies ? 'active-speaker' : ''}`}
            onClick={() => {
              soundManager.playPop();
              if (speakReplies) clonedVoiceEngine.stopPlayback();
              setSpeakReplies(!speakReplies);
            }}
            title={speakReplies ? "Spoken replies: ON" : "Spoken replies: OFF"}
            aria-pressed={speakReplies}
            aria-label="Toggle spoken replies"
          >
            {speakReplies ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            type="button"
            className="chat-icon-btn"
            onClick={handleClearChat}
            title="Clear conversation history"
            aria-label="Clear conversation history"
          >
            <Trash2 size={16} />
          </button>

          <button
            type="button"
            className="chat-icon-btn chat-close-btn"
            onClick={() => {
              soundManager.playPop();
              onClose();
            }}
            title="Close chat"
            aria-label="Close chat"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="chat-messages-stream">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div 
              key={m.id} 
              className={`chat-bubble-row ${isUser ? 'user-row' : 'ayush-row'}`}
            >
              {!isUser && (
                <div className="bubble-avatar">
                  <Heart size={12} className="bubble-avatar-heart" />
                </div>
              )}
              <div className={`chat-bubble ${isUser ? 'user-bubble' : 'ayush-bubble'}`}>
                <p className="bubble-text">{m.text}</p>
                <div className="bubble-meta">
                  {m.isOfflineFallback && !isUser && !m.id?.startsWith('welcome') && (
                    <span className="offline-tag">Offline</span>
                  )}
                  <span className="bubble-time">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Animated Typing Indicator */}
        {isTyping && (
          <div className="chat-bubble-row ayush-row">
            <div className="bubble-avatar">
              <Sparkles size={12} className="bubble-avatar-heart" />
            </div>
            <div className="chat-bubble ayush-bubble typing-bubble">
              <span className="typing-dot dot-1" />
              <span className="typing-dot dot-2" />
              <span className="typing-dot dot-3" />
            </div>
          </div>
        )}

        {/* Error / Retry Banner */}
        {errorMessage && (
          <div className="chat-error-card">
            <div className="error-text-row">
              <AlertCircle size={15} className="error-icon" />
              <span>{errorMessage}</span>
            </div>
            <div className="error-actions-row">
              <button
                type="button"
                className="error-action-btn retry-btn"
                onClick={handleRetry}
              >
                <RotateCcw size={12} />
                <span>Retry</span>
              </button>
              <button
                type="button"
                className="error-action-btn fallback-btn"
                onClick={handleUseOfflineFallback}
              >
                <span>Use Offline Answer</span>
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <details name="chat-tools" className="chat-shortcuts">
        <summary>Quick replies &amp; emoji</summary>
        {/* Suggested Prompt Chips */}
        <div className="chat-suggested-chips">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="suggested-chip"
              onClick={() => handleSend(prompt)}
              disabled={isTyping}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Quick Emoji Bar */}
        <div className="chat-quick-emojis">
          {quickEmojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="quick-emoji-btn"
              onClick={() => handleAddEmoji(emoji)}
              aria-label={`Insert ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

      </details>

      <details name="chat-tools" className="chat-style-settings">
        <summary>My texting style</summary>
        <label className="chat-style-label" htmlFor="chat-texting-style">
          Add words, slang, or example messages you want Ayush to use.
        </label>
        <textarea
          id="chat-texting-style"
          className="chat-style-input"
          value={textingStyle}
          maxLength={400}
          onChange={(event) => setTextingStyle(event.target.value)}
          placeholder="Example: I say yaar and arey. Keep it short and casual."
          rows={3}
        />
        <span className="chat-style-note">Saved on this device. Used as style guidance for AI replies.</span>
      </details>

      {dictationError && <p className="voice-typing-error" role="alert">{dictationError}</p>}
      {/* Input Composer Bar */}
      <div className="chat-input-bar">
        <input
          ref={inputRef}
          type="text"
          className="chat-text-input"
          value={inputText}
          maxLength={300}
          placeholder={isDictating ? "Listening..." : `Message ${ayushName}...`}
          onChange={(e) => { setInputText(e.target.value); setDictationError(''); }}
          onKeyDown={handleKeyDown}
          disabled={isTyping}
          aria-label="Type a message"
        />

        {/* Dictation Mic Button */}
        <button
          type="button"
          className={`chat-mic-btn ${isDictating ? 'dictating' : ''}`}
          onClick={handleToggleDictation}
          disabled={isTyping}
          title={isDictating ? "Stop voice dictation" : "Dictate with voice"}
          aria-pressed={isDictating}
          aria-label="Voice input"
        >
          <Mic size={16} className={isDictating ? 'mic-pulse' : ''} />
        </button>

        {isTyping ? (
          <button
            type="button"
            className="chat-stop-btn"
            onClick={handleStopGeneration}
            title="Stop generating"
            aria-label="Stop generating"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            className="chat-send-btn"
            onClick={() => handleSend()}
            disabled={!inputText.trim()}
            title="Send message (Enter)"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
