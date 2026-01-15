
import { db, auth, googleProvider } from './firebaseConfig';
import { signInWithPopup, signOut, onAuthStateChanged, User, signInAnonymously } from 'firebase/auth';
import { ref, set, push, onValue, update, remove, onDisconnect, get, child, serverTimestamp, query, orderByChild, limitToLast } from 'firebase/database';
import { PlayerProfile, RankTier, LobbyRoom, ChatMessage } from '../types';
import { getRankTier } from '../constants';

export interface GameAction {
    type: 'SPAWN' | 'SKILL' | 'TOWER' | 'UPGRADE_BASE' | 'EMOTE' | 'GG';
    payload: string; // UnitType or Skill Name
    who: string; // User ID
    timestamp: number;
}

class FirebaseService {
    currentUser: User | null = null;
    currentProfile: PlayerProfile | null = null;
    currentRoomId: string | null = null;
    
    // Callbacks
    onRoomUpdate: ((room: LobbyRoom | null) => void) | null = null;
    onGameAction: ((action: GameAction) => void) | null = null;
    onAuthUpdate: ((user: User | null, profile: PlayerProfile | null) => void) | null = null;

    constructor() {
        onAuthStateChanged(auth, async (user) => {
            this.currentUser = user;
            if (user) {
                await this.loadUserProfile(user);
            } else {
                this.currentProfile = null;
            }
            if (this.onAuthUpdate) this.onAuthUpdate(this.currentUser, this.currentProfile);
        });
    }

    // --- AUTHENTICATION ---
    async loginWithGoogle() {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            // Profile load handled by onAuthStateChanged
            return result.user;
        } catch (error) {
            console.error("Login failed", error);
            throw error;
        }
    }

    async loginAsGuest() {
        try {
            const result = await signInAnonymously(auth);
            return result.user;
        } catch (error) {
            console.error("Guest login failed", error);
            throw error;
        }
    }

    async logout() {
        await signOut(auth);
    }

    async loadUserProfile(user: User) {
        const userRef = ref(db, `users/${user.uid}`);
        const snapshot = await get(userRef);
        
        if (snapshot.exists()) {
            this.currentProfile = snapshot.val();
        } else {
            // Create new profile
            const newProfile: PlayerProfile = {
                name: user.displayName || `Guest ${user.uid.slice(0, 4)}`,
                avatarSeed: user.photoURL || user.uid,
                rankedStats: { wins: 0, losses: 0, elo: 1000, streak: 0 },
                casualStats: { wins: 0, losses: 0, streak: 0 },
                rankTier: RankTier.SILVER, // Start at Silver/1000
                status: 'IDLE'
            };
            await set(userRef, newProfile);
            this.currentProfile = newProfile;
        }
        
        // Update presence
        const statusRef = ref(db, `users/${user.uid}/status`);
        set(statusRef, 'IDLE');
        onDisconnect(statusRef).set('OFFLINE');
    }

    // --- LOBBY & ROOMS ---
    listenToRooms(callback: (rooms: LobbyRoom[]) => void) {
        const roomsRef = ref(db, 'rooms');
        return onValue(roomsRef, (snapshot) => {
            const rooms: LobbyRoom[] = [];
            snapshot.forEach((child) => {
                rooms.push(child.val());
            });
            callback(rooms.reverse()); // Newest first
        });
    }

    listenToChat(callback: (msgs: ChatMessage[]) => void) {
        const chatRef = query(ref(db, 'global_chat'), limitToLast(50));
        return onValue(chatRef, (snapshot) => {
            const msgs: ChatMessage[] = [];
            snapshot.forEach((child) => {
                msgs.push(child.val());
            });
            callback(msgs);
        });
    }

    sendChat(text: string) {
        if (!this.currentProfile) return;
        const chatRef = ref(db, 'global_chat');
        const newMsgRef = push(chatRef);
        set(newMsgRef, {
            id: newMsgRef.key,
            sender: this.currentProfile.name,
            text,
            rank: this.currentProfile.rankTier,
            timestamp: serverTimestamp()
        });
    }

    async createRoom(mapIndex: number): Promise<string> {
        if (!this.currentUser || !this.currentProfile) throw new Error("Not logged in");
        
        const roomsRef = ref(db, 'rooms');
        const newRoomRef = push(roomsRef);
        const roomId = newRoomRef.key!;
        
        const roomData: LobbyRoom = {
            id: roomId,
            name: `${this.currentProfile.name}'s Arena`,
            host: this.currentProfile.name,
            hostId: this.currentUser.uid,
            hostElo: this.currentProfile.rankedStats.elo,
            status: 'WAITING',
            players: 1,
            mapIndex,
            createdAt: Date.now() // Added timestamp for sorting
        };

        await set(newRoomRef, roomData);
        this.currentRoomId = roomId;
        this.subscribeToRoom(roomId);
        
        onDisconnect(newRoomRef).remove(); // Delete room if host disconnects
        
        return roomId;
    }

    async joinRoom(roomId: string): Promise<boolean> {
        if (!this.currentUser || !this.currentProfile) return false;

        const roomRef = ref(db, `rooms/${roomId}`);
        const snapshot = await get(roomRef);
        
        if (!snapshot.exists()) return false;
        const room = snapshot.val() as LobbyRoom;
        
        if (room.status !== 'WAITING') return false;

        await update(roomRef, {
            guestName: this.currentProfile.name,
            guestId: this.currentUser.uid,
            guestElo: this.currentProfile.rankedStats.elo,
            status: 'PLAYING',
            players: 2
        });

        this.currentRoomId = roomId;
        this.subscribeToRoom(roomId);
        return true;
    }

    subscribeToRoom(roomId: string) {
        const roomRef = ref(db, `rooms/${roomId}`);
        onValue(roomRef, (snapshot) => {
            const room = snapshot.val();
            if (this.onRoomUpdate) this.onRoomUpdate(room);
        });

        // Listen for Game Actions
        const actionsRef = ref(db, `rooms/${roomId}/actions`);
        onValue(actionsRef, (snapshot) => {
            snapshot.forEach((child) => {
                const action = child.val();
                // Simple dedup based on timestamp would happen in Engine
                if (this.onGameAction) this.onGameAction(action);
            });
        });
        
        // Listen for new actions specifically (optimization for high frequency)
        const newActionsRef = query(ref(db, `rooms/${roomId}/actions`), limitToLast(1));
        onValue(newActionsRef, (snapshot) => {
             snapshot.forEach((child) => {
                const action = child.val();
                if (this.onGameAction && action.timestamp > Date.now() - 2000) {
                    this.onGameAction(action);
                }
            });
        });
    }

    leaveRoom() {
        if (this.currentRoomId) {
            // If host, remove room. If guest, just update status? 
            // For simplicity: Remove room on exit to prevent ghost rooms
            remove(ref(db, `rooms/${this.currentRoomId}`));
            this.currentRoomId = null;
        }
    }

    // --- GAMEPLAY SYNC ---
    sendGameAction(actionType: string, payload: string) {
        if (!this.currentRoomId || !this.currentUser) return;
        
        const actionsRef = ref(db, `rooms/${this.currentRoomId}/actions`);
        const newActionRef = push(actionsRef);
        set(newActionRef, {
            type: actionType,
            payload: payload,
            who: this.currentUser.uid,
            timestamp: serverTimestamp()
        });
    }

    async updateMatchResult(win: boolean) {
        if (!this.currentUser || !this.currentProfile) return;
        
        const userRef = ref(db, `users/${this.currentUser.uid}`);
        
        // Calculate new stats locally (simplified)
        // Ideally Elo calculation happens on server (Cloud Functions)
        const stats = this.currentProfile.rankedStats;
        let newElo = stats.elo;
        
        if (win) {
            stats.wins++;
            stats.streak++;
            newElo += 25;
        } else {
            stats.losses++;
            stats.streak = 0;
            newElo = Math.max(0, newElo - 20);
        }
        
        const newRank = getRankTier(newElo);
        
        await update(userRef, {
            rankedStats: { ...stats, elo: newElo },
            rankTier: newRank,
            status: 'IDLE'
        });
        
        // Refresh local profile
        this.currentProfile = {
            ...this.currentProfile,
            rankedStats: { ...stats, elo: newElo },
            rankTier: newRank
        };
    }
}

export const firebaseService = new FirebaseService();
