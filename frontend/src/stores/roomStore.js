import { create } from 'zustand'

export const useRoomStore = create((set, get) => ({
  // Room state
  currentRoom: null,
  participants: [],
  
  // Connection state
  connectionState: 'disconnected', // disconnected, connecting, connected, reconnecting, failed
  
  // Audio/Video state
  isMuted: false,
  isVideoOn: false,
  isScreenSharing: false,
  localStream: null,
  
  // WebSocket
  ws: null,
  sessionId: null,
  
  // Actions
  setCurrentRoom: (room) => set({ currentRoom: room }),
  
  setParticipants: (participants) => set({ participants }),
  
  addParticipant: (participant) => 
    set((state) => ({
      participants: [...state.participants, participant]
    })),
  
  removeParticipant: (sessionId) =>
    set((state) => ({
      participants: state.participants.filter(p => p.session_id !== sessionId)
    })),
  
  updateParticipant: (sessionId, updates) =>
    set((state) => ({
      participants: state.participants.map(p =>
        p.session_id === sessionId ? { ...p, ...updates } : p
      )
    })),
  
  setConnectionState: (state) => set({ connectionState: state }),
  
  setMuted: (muted) => set({ isMuted: muted }),
  
  setVideoOn: (videoOn) => set({ isVideoOn: videoOn }),
  
  setScreenSharing: (sharing) => set({ isScreenSharing: sharing }),
  
  setLocalStream: (stream) => set({ localStream: stream }),
  
  setWebSocket: (ws) => set({ ws }),
  
  setSessionId: (sessionId) => set({ sessionId }),
  
  reset: () => set({
    currentRoom: null,
    participants: [],
    connectionState: 'disconnected',
    isMuted: false,
    isVideoOn: false,
    isScreenSharing: false,
    localStream: null,
    ws: null,
    sessionId: null,
  }),
}))
