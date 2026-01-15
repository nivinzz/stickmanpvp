
import React, { useState, useEffect, useRef } from 'react';
import { PlayerProfile, Language, RankTier, ChatMessage, LobbyRoom } from '../types';
import { generateBotNames, LEVEL_THEMES, getRankTier, CHAT_VN_SHORT, CHAT_VN_MEDIUM, CHAT_VN_LONG, CHAT_EN_SHORT, CHAT_EN_MEDIUM, CHAT_EN_LONG, NAMES_VN, ROOM_NAMES_VN, ROOM_NAMES_EN, getAvatarUrl, TRANS } from '../constants';
import { firebaseService } from '../services/FirebaseService';

interface OnlineLobbyProps {
  onStartMatch: (opponentName: string, opponentElo: number, mapThemeIndex: number, isSpectator?: boolean, isRanked?: boolean, roomId?: string, myUserId?: string) => void;
  onBack: () => void;
  lang: Language;
}

// Reuse RankIcon
export const RankIcon: React.FC<{ tier: RankTier, className?: string }> = ({ tier, className }) => {
    const getDefs = () => (
        <defs>
            <linearGradient id="gradBronze" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#cd7f32" />
                <stop offset="50%" stopColor="#8c5a2b" />
                <stop offset="100%" stopColor="#5c3a1b" />
            </linearGradient>
            <linearGradient id="gradSilver" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f1f5f9" />
                <stop offset="50%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="gradGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#facc15" />
                <stop offset="50%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>
            <linearGradient id="gradPlatinum" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="50%" stopColor="#0891b2" />
                <stop offset="100%" stopColor="#164e63" />
            </linearGradient>
            <linearGradient id="gradDiamond" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="50%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="gradChallenger" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="50%" stopColor="#7e22ce" />
                <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>
            <linearGradient id="gradLegend" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="50%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
        </defs>
    );

    const renderShape = () => {
        switch (tier) {
            case RankTier.BRONZE: return (<g><path d="M50 10 L90 30 L50 95 L10 30 Z" fill="url(#gradBronze)" stroke="#5c3a1b" strokeWidth="2" /><path d="M50 20 L80 35 L50 85 L20 35 Z" fill="#ffffff" fillOpacity="0.2" /></g>);
            case RankTier.SILVER: return (<g><path d="M50 5 L95 50 L50 95 L5 50 Z" fill="url(#gradSilver)" stroke="#475569" strokeWidth="2" /><path d="M50 15 L85 50 L50 85 L15 50 Z" fill="none" stroke="#fff" strokeWidth="1" opacity="0.5" /></g>);
            case RankTier.GOLD: return (<g><path d="M50 5 L95 35 L80 90 L20 90 L5 35 Z" fill="url(#gradGold)" stroke="#854d0e" strokeWidth="2" /><path d="M50 20 L80 40 L70 80 L30 80 L20 40 Z" fill="#fff" fillOpacity="0.2" /><circle cx="50" cy="50" r="10" fill="#fff" fillOpacity="0.4" /></g>);
            case RankTier.PLATINUM: return (<g><path d="M50 5 L85 25 L85 75 L50 95 L15 75 L15 25 Z" fill="url(#gradPlatinum)" stroke="#164e63" strokeWidth="2" /><path d="M50 5 L85 25 M85 75 L50 95 M15 75 L50 95 M15 75 L15 25 M15 25 L50 5" stroke="#fff" strokeWidth="1" opacity="0.6" /><path d="M50 25 L70 35 L70 65 L50 75 L30 65 L30 35 Z" fill="#0891b2" stroke="#fff" strokeWidth="1" /></g>);
            case RankTier.DIAMOND: return (<g><path d="M50 0 L80 20 L100 50 L80 80 L50 100 L20 80 L0 50 L20 20 Z" fill="url(#gradDiamond)" stroke="#1e3a8a" strokeWidth="2" /><circle cx="50" cy="50" r="25" fill="#2563eb" stroke="#93c5fd" strokeWidth="2" /><path d="M50 25 L75 50 L50 75 L25 50 Z" fill="#93c5fd" /></g>);
            case RankTier.CHALLENGER: return (<g filter="url(#glow)"><path d="M50 100 L20 80 L20 30 L50 5 L80 30 L80 80 Z" fill="url(#gradChallenger)" stroke="#3b0764" strokeWidth="3" /><path d="M15 30 L0 10 L30 20 Z" fill="#a855f7" /><path d="M85 30 L100 10 L70 20 Z" fill="#a855f7" /><ellipse cx="50" cy="50" rx="15" ry="20" fill="#3b0764" /><ellipse cx="50" cy="50" rx="8" ry="12" fill="#d8b4fe" /></g>);
            case RankTier.LEGEND: return (<g filter="url(#glow)"><path d="M50 95 L20 70 L10 20 L30 40 L50 10 L70 40 L90 20 L80 70 Z" fill="url(#gradLegend)" stroke="#7f1d1d" strokeWidth="2" /><path d="M50 95 L50 50" stroke="#fca5a5" strokeWidth="2" /><circle cx="50" cy="35" r="8" fill="#fff" /><path d="M10 20 L30 40 M90 20 L70 40" stroke="#fca5a5" strokeWidth="2" /></g>);
            default: return null;
        }
    };

    return (
        <svg viewBox="0 0 100 100" className={`drop-shadow-lg ${className || 'w-12 h-12'}`}>
            {getDefs()}
            {renderShape()}
        </svg>
    );
};

function getRandom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

const OnlineLobby: React.FC<OnlineLobbyProps> = ({ onStartMatch, onBack, lang }) => {
  const [view, setView] = useState<'LOGIN' | 'HOME' | 'CUSTOM_ROOM'>('LOGIN');
  const [userProfile, setUserProfile] = useState<PlayerProfile | null>(null);
  
  // Data State
  const [realRooms, setRealRooms] = useState<LobbyRoom[]>([]); // From Firebase
  const [botRooms, setBotRooms] = useState<LobbyRoom[]>([]);   // Simulated
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  
  // Custom Room State
  const [customMapIndex, setCustomMapIndex] = useState(0);
  
  // Refs
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const botIntervalRef = useRef<number>(0);

  // Initialize
  useEffect(() => {
      // 1. Auth Listener
      const handleAuthUpdate = (user: any, profile: PlayerProfile | null) => {
          if (profile) {
              setUserProfile(profile);
              setView('HOME');
          } else {
              setUserProfile(null);
              setView('LOGIN');
          }
      };

      if (firebaseService.currentProfile) {
          handleAuthUpdate(firebaseService.currentUser, firebaseService.currentProfile);
      }
      firebaseService.onAuthUpdate = handleAuthUpdate;

      // 2. Real Rooms Listener
      const unsubRooms = firebaseService.listenToRooms((rooms) => {
          setRealRooms(rooms);
          
          // Auto-start if my room becomes active
          if (firebaseService.currentRoomId) {
              const myRoom = rooms.find(r => r.id === firebaseService.currentRoomId);
              if (myRoom && myRoom.status === 'PLAYING') {
                  const opponentName = myRoom.host === firebaseService.currentProfile?.name ? (myRoom.guestName || 'Opponent') : myRoom.host;
                  const opponentElo = myRoom.host === firebaseService.currentProfile?.name ? (myRoom.guestElo || 1000) : myRoom.hostElo;
                  
                  // START GAME (REAL PVP)
                  onStartMatch(
                      opponentName, 
                      opponentElo, 
                      myRoom.mapIndex, 
                      false, 
                      true, // Ranked/Online
                      myRoom.id, 
                      firebaseService.currentUser?.uid
                  );
              }
          }
      });

      // 3. Chat Listener (Real)
      const unsubChat = firebaseService.listenToChat((msgs) => {
          setChatHistory(prev => {
              // Merge real messages with existing bot messages
              const realIds = new Set(msgs.map(m => m.id));
              const oldBots = prev.filter(m => !realIds.has(m.id) && m.id.startsWith('bot_'));
              return [...oldBots, ...msgs].sort((a,b) => a.timestamp - b.timestamp).slice(-50);
          });
      });

      // 4. Start Bot Simulation (The "Busy" Look)
      startBotSimulation();

      return () => {
          unsubRooms();
          unsubChat();
          clearInterval(botIntervalRef.current);
          firebaseService.onAuthUpdate = null;
      };
  }, []);

  useEffect(() => {
      if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
  }, [chatHistory]);

  const startBotSimulation = () => {
      // Create initial fake rooms
      const initialBots = generateBotNames(50); // Pool of fake users
      
      const createBotRoom = () => {
          const hostName = getRandom(initialBots);
          const isVN = NAMES_VN.includes(hostName) || Math.random() > 0.5;
          const rName = isVN ? getRandom(ROOM_NAMES_VN) : getRandom(ROOM_NAMES_EN);
          return {
              id: `bot_room_${Math.random()}`,
              name: `${rName} #${Math.floor(Math.random()*99)}`,
              host: hostName,
              hostId: 'bot',
              hostElo: 800 + Math.floor(Math.random() * 1500),
              status: Math.random() > 0.7 ? 'PLAYING' : 'WAITING',
              players: Math.random() > 0.7 ? 2 : 1,
              mapIndex: Math.floor(Math.random() * LEVEL_THEMES.length),
              createdAt: Date.now()
          } as LobbyRoom;
      };

      setBotRooms(Array.from({length: 8}).map(createBotRoom));

      // Update loop
      botIntervalRef.current = window.setInterval(() => {
          // 1. Update Rooms
          setBotRooms(prev => {
              let next = [...prev];
              // Randomly remove one
              if (Math.random() > 0.7 && next.length > 4) next.splice(Math.floor(Math.random() * next.length), 1);
              // Randomly add one
              if (Math.random() > 0.6 && next.length < 12) next.push(createBotRoom());
              return next;
          });

          // 2. Add Fake Chat
          if (Math.random() > 0.6) {
              const botName = getRandom(initialBots);
              const isVN = Math.random() > 0.4;
              const msgText = isVN ? getRandom(CHAT_VN_SHORT) : getRandom(CHAT_EN_SHORT);
              const fakeMsg: ChatMessage = {
                  id: `bot_msg_${Date.now()}`,
                  sender: botName,
                  text: msgText,
                  rank: getRankTier(1000 + Math.random() * 1000),
                  timestamp: Date.now()
              };
              setChatHistory(prev => [...prev, fakeMsg].slice(-50));
          }
      }, 3000);
  };

  const handleGoogleLogin = async () => {
      try {
          await firebaseService.loginWithGoogle();
      } catch (e) {
          alert("Login failed. Check console.");
      }
  };

  const handleGuestLogin = async () => {
      await firebaseService.loginAsGuest();
  };

  const handleLogout = async () => {
      await firebaseService.logout();
      setView('LOGIN');
  };

  const handleCreateRoom = async () => {
      try {
          await firebaseService.createRoom(customMapIndex);
          setView('CUSTOM_ROOM');
      } catch (e) {
          alert("Could not create room.");
      }
  };

  const handleCancelRoom = () => {
      firebaseService.leaveRoom();
      setView('HOME');
  };

  const handleJoinRoom = async (room: LobbyRoom) => {
      if (room.id.startsWith('bot_room_')) {
          // Join Bot Room -> Instant Offline Match simulating Online
          onStartMatch(room.host, room.hostElo, room.mapIndex, false, false); 
      } else {
          // Join Real Room
          const success = await firebaseService.joinRoom(room.id);
          if (!success) alert("Room is full or closed.");
      }
  };

  const handleSendChat = (e: React.FormEvent) => {
      e.preventDefault();
      if (!chatInput.trim()) return;
      firebaseService.sendChat(chatInput);
      setChatInput('');
  };

  const displayRooms = [...realRooms, ...botRooms].sort((a,b) => {
      // Prioritize Real Waiting rooms
      if (!a.id.startsWith('bot') && a.status === 'WAITING') return -1;
      if (!b.id.startsWith('bot') && b.status === 'WAITING') return 1;
      return b.createdAt - a.createdAt;
  });

  // --- VIEW: LOGIN ---
  if (view === 'LOGIN') {
      return (
          <div className="flex flex-col items-center justify-center h-[60vh] animate-fade-in relative">
              <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-8">ONLINE ARENA</h2>
              <div className="bg-slate-800 p-8 rounded-xl border border-slate-600 shadow-2xl w-full max-w-md text-center">
                  <div className="text-slate-300 mb-6 font-bold">Login to save Rank & Stats</div>
                  
                  <button onClick={handleGoogleLogin} className="w-full bg-white hover:bg-slate-100 text-slate-800 font-bold py-3 rounded flex items-center justify-center gap-3 transition-all mb-4">
                      <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6"/> Login with Google
                  </button>
                  
                  <div className="relative flex items-center py-2 mb-4">
                      <div className="flex-grow border-t border-slate-600"></div><span className="flex-shrink mx-4 text-slate-500 text-xs">OR</span><div className="flex-grow border-t border-slate-600"></div>
                  </div>
                  
                  <button onClick={handleGuestLogin} className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded flex items-center justify-center gap-3 transition-all border border-slate-500">
                      👤 Play as Guest
                  </button>
                  
                  <button onClick={onBack} className="w-full mt-6 text-slate-500 hover:text-slate-300 text-sm underline">Back to Menu</button>
              </div>
          </div>
      );
  }

  // --- VIEW: LOBBY ---
  return (
    <div className="w-full max-w-7xl h-[85vh] flex flex-col animate-fade-in bg-slate-900 rounded-lg shadow-2xl overflow-hidden border border-slate-700 relative">
        
        {/* HEADER */}
        <div className="bg-slate-800 p-3 border-b border-slate-600 flex justify-between items-center shadow-md z-10 h-16">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="text-slate-400 hover:text-white font-bold text-xl px-2">←</button>
                <h2 className="text-xl font-black italic text-blue-400">ONLINE ARENA</h2>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="flex flex-col items-end">
                    <span className="font-bold text-white text-lg tracking-wide">{userProfile?.name}</span>
                    <div className="flex items-center gap-1">
                        <span className="text-[10px] text-yellow-500 font-bold">{userProfile?.rankedStats.elo} ELO</span>
                        <RankIcon tier={userProfile?.rankTier || RankTier.BRONZE} className="w-4 h-4" />
                    </div>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-blue-500 overflow-hidden bg-slate-900">
                    <img src={getAvatarUrl(userProfile?.avatarSeed || 'user')} alt="Me" className="w-full h-full object-cover" />
                </div>
                <button onClick={handleLogout} className="ml-2 p-2 bg-red-900/50 hover:bg-red-800 border border-red-700 rounded-lg text-xs text-red-200 font-bold transition-all shadow-lg">
                    🚪
                </button>
            </div>
        </div>

        {/* CONTENT */}
        <div className="flex flex-1 overflow-hidden relative">
            
            {/* LEFT: ACTIONS */}
            <div className="w-64 bg-slate-800/50 border-r border-slate-700 p-4 flex flex-col gap-4">
                {view === 'HOME' ? (
                    <>
                        <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600">
                            <h3 className="text-white font-bold mb-2 text-sm text-center uppercase tracking-wider">CREATE MATCH</h3>
                            <div className="mb-2">
                                <label className="text-[10px] text-slate-400 uppercase">Map</label>
                                <select 
                                    value={customMapIndex}
                                    onChange={(e) => setCustomMapIndex(parseInt(e.target.value))}
                                    className="w-full bg-slate-900 text-white text-xs p-1 rounded border border-slate-600"
                                >
                                    {LEVEL_THEMES.map((t, i) => (
                                        <option key={i} value={i}>{t.nameEn}</option>
                                    ))}
                                </select>
                            </div>
                            <button onClick={handleCreateRoom} className="w-full py-2 bg-blue-600 hover:bg-blue-500 rounded text-white font-bold text-sm shadow-lg">
                                Create Room
                            </button>
                        </div>

                         <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 mt-auto">
                            <h4 className="text-[10px] text-slate-400 font-bold uppercase mb-2">MY STATS</h4>
                            <div className="flex justify-between text-xs text-slate-300 mb-1">
                                <span>Wins:</span> <span className="text-green-400">{userProfile?.rankedStats.wins}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-300 mb-1">
                                <span>Losses:</span> <span className="text-red-400">{userProfile?.rankedStats.losses}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-300">
                                <span>Streak:</span> <span className="text-orange-400">🔥 {userProfile?.rankedStats.streak}</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600 text-center animate-pulse">
                        <div className="text-4xl mb-2">⏳</div>
                        <div className="text-white font-bold mb-2">Waiting for Player...</div>
                        <div className="text-xs text-slate-400 mb-4">Anyone can join your room</div>
                        <button onClick={handleCancelRoom} className="w-full py-2 bg-red-600 hover:bg-red-500 rounded text-white font-bold text-sm">Cancel</button>
                    </div>
                )}
            </div>

            {/* CENTER: ROOM LIST */}
            <div className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-900 flex flex-col border-r border-slate-700">
                <div className="p-3 bg-slate-800/80 border-b border-slate-700 flex justify-between items-center backdrop-blur-sm">
                    <span className="font-bold text-white tracking-wider">LOBBY ROOMS</span>
                    <div className="text-xs text-slate-400 flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div> OPEN</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> PLAYING</span>
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 content-start custom-scrollbar">
                    {displayRooms.map(room => {
                        const isReal = !room.id.startsWith('bot_');
                        return (
                            <div key={room.id} className={`bg-slate-800 border rounded-lg p-2 transition-all shadow flex flex-col gap-1 relative overflow-hidden group ${room.status === 'PLAYING' ? 'border-red-500/30' : (isReal ? 'border-blue-500' : 'border-slate-600 hover:border-slate-500')}`}>
                                {isReal && room.status === 'WAITING' && <div className="absolute top-0 right-0 bg-blue-600 text-white text-[9px] font-bold px-1 rounded-bl">REAL</div>}
                                <div className={`absolute top-0 left-0 bottom-0 w-1 ${room.status === 'WAITING' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                
                                <div className="flex justify-between items-start pl-2">
                                    <div className="flex-1 min-w-0">
                                        <div className="font-bold text-white text-xs truncate">{room.name}</div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            Host: <span className={isReal ? 'text-blue-300 font-bold' : 'text-slate-300'}>{room.host}</span>
                                        </div>
                                    </div>
                                    <div className="bg-slate-900 px-1.5 py-0.5 rounded text-[10px] font-mono border border-slate-700 text-slate-300">
                                        {room.players}/2
                                    </div>
                                </div>

                                <div className="flex justify-between items-center pl-2 mt-1">
                                    <div className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">{LEVEL_THEMES[room.mapIndex].nameEn}</div>
                                    {room.status === 'WAITING' && room.hostId !== firebaseService.currentUser?.uid ? (
                                        <button onClick={() => handleJoinRoom(room)} className="px-3 py-0.5 bg-green-600 hover:bg-green-500 text-white text-[10px] font-bold rounded shadow uppercase">
                                            JOIN
                                        </button>
                                    ) : (
                                        <button className="px-3 py-0.5 bg-slate-700 text-slate-500 text-[10px] font-bold rounded cursor-not-allowed uppercase opacity-50">
                                            {room.status}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* RIGHT: CHAT */}
            <div className="w-80 bg-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-700 font-bold text-white text-xs flex justify-between bg-slate-900">
                    <span>GLOBAL CHAT</span>
                    <span className="text-green-400">1200+ Online</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-slate-800" ref={chatScrollRef}>
                    {chatHistory.map(msg => (
                        <div key={msg.id} className="text-xs break-words animate-fade-in">
                            <span className={`font-bold ${msg.sender === userProfile?.name ? 'text-green-400' : 'text-blue-400'}`}>{msg.sender}</span>
                            <span className="text-slate-500 text-[9px] ml-1">[{msg.rank}]</span>: 
                            <span className="text-slate-200 ml-1">{msg.text}</span>
                        </div>
                    ))}
                </div>
                <form onSubmit={handleSendChat} className="p-2 border-t border-slate-700 bg-slate-900 flex gap-2">
                    <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-white focus:border-blue-500 outline-none"
                        placeholder="Say something..." 
                    />
                    <button type="submit" className="bg-blue-600 text-white px-2 rounded text-xs">➤</button>
                </form>
            </div>
        </div>
    </div>
  );
};

export default OnlineLobby;
