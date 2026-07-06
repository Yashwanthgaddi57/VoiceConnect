# Voice Room Application - Test Plan

## Quick Start Testing

### Prerequisites
1. Docker and Docker Compose installed
2. Two different browsers or one browser + incognito mode

### Start Application
```bash
# Copy environment file
cp .env.example .env

# Start all services
docker-compose up --build
```

Wait for services to start:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Manual Test Scenarios

### 1. User Registration and Authentication

**Test 1.1: Register New User**
- [ ] Navigate to http://localhost:3000
- [ ] Click "Register" link
- [ ] Enter username: `testuser1` and password: `password123`
- [ ] Confirm password: `password123`
- [ ] Click "Create Account"
- [ ] **Expected**: Redirected to login page with success message

**Test 1.2: Register Duplicate User**
- [ ] Try to register with same username
- [ ] **Expected**: Error message "Username already registered"

**Test 1.3: Login with Valid Credentials**
- [ ] Enter username: `testuser1` and password: `password123`
- [ ] Click "Sign In"
- [ ] **Expected**: Redirected to lobby, see "Welcome, testuser1"

**Test 1.4: Login with Invalid Credentials**
- [ ] Logout and try login with wrong password
- [ ] **Expected**: Error message "Incorrect username or password"

### 2. Room Discovery and Creation

**Test 2.1: Empty Lobby State**
- [ ] Login as new user
- [ ] **Expected**: See "No rooms available" empty state
- [ ] **Expected**: See "Create Your First Room" button

**Test 2.2: Create Room**
- [ ] Click "Create Room" button
- [ ] Enter room name: `Test Room 1`
- [ ] Set max participants: `5`
- [ ] Click "Create"
- [ ] **Expected**: Modal closes, success toast appears
- [ ] **Expected**: Room appears in lobby with 0/5 participants

**Test 2.3: Create Duplicate Room**
- [ ] Try to create room with same name
- [ ] **Expected**: Error message "Room name already exists"

**Test 2.4: Live Room List Updates**
- [ ] Open second browser/incognito window
- [ ] Register and login as `testuser2`
- [ ] **Expected**: Both users see the same room in lobby
- [ ] Create new room in second browser
- [ ] **Expected**: First browser automatically shows new room within 5 seconds

### 3. Joining Rooms and Real-time Presence

**Test 3.1: Join Empty Room**
- [ ] As `testuser1`, click "Join Room" on `Test Room 1`
- [ ] Grant microphone permission when prompted
- [ ] **Expected**: Redirected to room page
- [ ] **Expected**: See connection badge showing "Connected"
- [ ] **Expected**: See participant list with only yourself
- [ ] **Expected**: See "Waiting for others..." message

**Test 3.2: Second User Joins**
- [ ] As `testuser2` in second browser, join the same room
- [ ] Grant microphone permission
- [ ] **Expected**: `testuser1` sees animated notification "testuser2 joined"
- [ ] **Expected**: `testuser1` sees `testuser2` appear in participant list
- [ ] **Expected**: `testuser2` sees `testuser1` in participant list
- [ ] **Expected**: Both users see "2 participants" in header

**Test 3.3: Participant Cards Display**
- [ ] Verify each participant card shows:
  - [ ] Avatar with initials
  - [ ] Username
  - [ ] Connection status badge (green "Connected")
  - [ ] Mute indicator (green microphone icon)

### 4. Audio and Speaking Indicators

**Test 4.1: Microphone Permission**
- [ ] Join room without granting microphone permission
- [ ] **Expected**: See orange warning banner
- [ ] **Expected**: See "Microphone access required" message
- [ ] Click "Try Again"
- [ ] Grant permission
- [ ] **Expected**: Warning disappears, success toast appears

**Test 4.2: Speaking Indicators**
- [ ] As `testuser1`, speak into microphone
- [ ] **Expected**: Your own card shows pulsing green ring
- [ ] **Expected**: Status shows "You are speaking"
- [ ] **Expected**: `testuser2` sees speaking indicator on your card
- [ ] Stop speaking
- [ ] **Expected**: Speaking indicator disappears within 1 second

**Test 4.3: Mute/Unmute**
- [ ] As `testuser1`, click mute button (green → red)
- [ ] **Expected**: Button turns red
- [ ] **Expected**: Mute indicator shows red microphone-off icon
- [ ] **Expected**: Status shows "You are muted"
- [ ] **Expected**: `testuser2` sees red mute indicator on your card instantly
- [ ] Speak into microphone
- [ ] **Expected**: No speaking indicator appears while muted
- [ ] Click unmute button
- [ ] **Expected**: Button turns green
- [ ] **Expected**: Both users see green microphone icon
- [ ] **Expected**: Toast notification appears

### 5. WebRTC Audio Streaming

**Test 5.1: Two-way Audio**
- [ ] `testuser1` unmutes and speaks
- [ ] **Expected**: `testuser2` hears audio in their browser
- [ ] `testuser2` unmutes and speaks
- [ ] **Expected**: `testuser1` hears audio in their browser

**Test 5.2: Audio Quality**
- [ ] Both users unmuted, have conversation
- [ ] Check for:
  - [ ] Clear audio
  - [ ] Minimal latency (< 1 second)
  - [ ] No echo (verify echo cancellation works)
  - [ ] No feedback loops

**Test 5.3: Mute During Audio**
- [ ] `testuser1` speaking, `testuser2` listening
- [ ] `testuser1` clicks mute mid-sentence
- [ ] **Expected**: Audio cuts immediately for `testuser2`
- [ ] **Expected**: Mute indicator updates instantly

### 6. Connection State Handling

**Test 6.1: Connection States**
- [ ] Join room and observe connection badge states:
  - [ ] "Connecting..." (yellow, pulsing) on join
  - [ ] "Connected" (green) when established
  - [ ] Verify badge persists in header

**Test 6.2: Network Disconnect Simulation**
- [ ] Open browser DevTools → Network tab
- [ ] Set throttling to "Offline"
- [ ] **Expected**: Connection badge shows "Reconnecting..." (orange, pulsing)
- [ ] **Expected**: Yellow warning banner appears
- [ ] Re-enable network
- [ ] **Expected**: Reconnects within 5 seconds
- [ ] **Expected**: Badge returns to "Connected" (green)
- [ ] **Expected**: Room state syncs (participants still visible)

**Test 6.3: Backend Restart**
- [ ] In terminal: `docker-compose restart backend`
- [ ] **Expected**: All connected users see "Reconnecting..."
- [ ] **Expected**: Automatic reconnection when backend is back
- [ ] **Expected**: Room state restored

### 7. Participant Leave and Cleanup

**Test 7.1: Leave Room Button**
- [ ] As `testuser1`, click "Leave Room" button
- [ ] **Expected**: Redirected to lobby
- [ ] **Expected**: `testuser2` sees notification "testuser1 left"
- [ ] **Expected**: `testuser1` removed from participant list
- [ ] **Expected**: Participant count updates to 1
- [ ] **Expected**: Audio connection closes

**Test 7.2: Browser Close/Refresh**
- [ ] As `testuser1`, rejoin the room
- [ ] Close browser tab (X button)
- [ ] **Expected**: `testuser2` sees "testuser1 left" within 5 seconds
- [ ] Reopen and rejoin
- [ ] Refresh page (F5)
- [ ] **Expected**: Same cleanup behavior
- [ ] **Expected**: Rejoin works correctly

**Test 7.3: Last User Leaves**
- [ ] All users leave room
- [ ] Return to lobby
- [ ] **Expected**: Room still visible with 0 participants
- [ ] Rejoin room
- [ ] **Expected**: Works correctly, shows "Waiting for others..."

### 8. Multi-User Scenarios

**Test 8.1: Three Users**
- [ ] Open three browsers/windows
- [ ] Register `testuser1`, `testuser2`, `testuser3`
- [ ] All join same room
- [ ] **Expected**: All see each other (3 participant cards)
- [ ] **Expected**: Each user can hear other two
- [ ] Test speaking indicators for all three
- [ ] One user mutes
- [ ] **Expected**: Other two see mute state instantly

**Test 8.2: Room Capacity**
- [ ] Create room with max 2 participants
- [ ] Two users join successfully
- [ ] Third user tries to join
- [ ] **Expected**: Error toast "Room is full"
- [ ] **Expected**: "Join Room" button shows "Room Full" (disabled)
- [ ] One user leaves
- [ ] **Expected**: Third user can now join

**Test 8.3: Multiple Rooms**
- [ ] Create 3 different rooms
- [ ] Distribute users across rooms
- [ ] Verify isolation: users in Room A don't hear Room B
- [ ] One user leaves Room A and joins Room B
- [ ] **Expected**: User sees correct participants
- [ ] **Expected**: Audio switches to new room

### 9. UI/UX Dynamic Features

**Test 9.1: Animations**
- [ ] Verify smooth animations:
  - [ ] Room cards fade in when loading
  - [ ] Participant cards slide up when joining
  - [ ] Speaking indicator pulses smoothly
  - [ ] Connection badge pulsates when connecting
  - [ ] Toast notifications slide up from bottom

**Test 9.2: Loading States**
- [ ] Navigate to lobby
- [ ] **Expected**: Skeleton loaders appear briefly
- [ ] Room loads
- [ ] **Expected**: Real content fades in smoothly

**Test 9.3: Empty States**
- [ ] Empty lobby: See empty state with icon and CTA
- [ ] Empty room: See "Waiting for others..." card
- [ ] Verify both have clear messaging and actions

**Test 9.4: Toast Notifications**
- [ ] Verify transient toasts for:
  - [ ] Room created (success, green)
  - [ ] Participant joined (info, blue)
  - [ ] Participant left (info, blue)
  - [ ] Muted/unmuted (info, blue)
  - [ ] Microphone granted (success, green)
  - [ ] Errors (error, red)
- [ ] Verify toasts auto-dismiss after 2-3 seconds
- [ ] Verify close button works

**Test 9.5: Responsive Design**
- [ ] Test on different screen sizes:
  - [ ] Desktop (1920x1080)
  - [ ] Laptop (1366x768)
  - [ ] Tablet (768px width)
  - [ ] Mobile (375px width)
- [ ] Verify layout adapts smoothly
- [ ] Verify controls remain accessible

### 10. Error Handling

**Test 10.1: Invalid Room ID**
- [ ] Navigate to `/room/99999` (non-existent room)
- [ ] **Expected**: Error toast, redirect to lobby

**Test 10.2: Expired Token**
- [ ] Logout and clear localStorage
- [ ] Try to access `/lobby` directly
- [ ] **Expected**: Redirect to login

**Test 10.3: API Failures**
- [ ] Stop backend: `docker-compose stop backend`
- [ ] Try to create room from frontend
- [ ] **Expected**: Error toast with clear message
- [ ] Start backend: `docker-compose start backend`

## Performance Tests

### Latency
- [ ] Measure speaking indicator delay (should be < 100ms)
- [ ] Measure mute state propagation (should be < 200ms)
- [ ] Measure audio latency (should be < 1 second)

### Browser Compatibility
- [ ] Test on Chrome (recommended)
- [ ] Test on Firefox
- [ ] Test on Edge
- [ ] Test on Safari (MacOS)

## Cleanup Verification

After all tests:
- [ ] Stop containers: `docker-compose down`
- [ ] Remove volumes: `docker-compose down -v`
- [ ] Verify no zombie processes
- [ ] Check logs for errors: `docker-compose logs`

## Known Limitations

1. **TURN Server**: Not configured - may not work behind strict NATs
2. **HTTPS**: Required for microphone access in production
3. **Scalability**: Single-instance backend - needs Redis for multi-instance
4. **Browser Support**: WebRTC not supported in older browsers

## Success Criteria

✅ All users can register and login
✅ Real-time room list updates
✅ Dynamic participant presence
✅ Two-way audio streaming works
✅ Speaking indicators respond instantly
✅ Mute/unmute syncs across clients
✅ Connection states display accurately
✅ Reconnection works automatically
✅ Cleanup on disconnect is complete
✅ UI is responsive and animated
✅ No console errors during normal operation
