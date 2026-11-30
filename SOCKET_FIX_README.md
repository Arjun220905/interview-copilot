# Socket.IO Connection Fix - Interview Copilot

## What Was Fixed

### 1. Frontend Socket.IO Client Configuration
**File**: `frontend/src/services/socket.ts`

**Before**:
```ts
export const socket = io('http://localhost:5000')
```

**After**:
```ts
export const socket = io('http://localhost:5000', {
  transports: ['websocket'],
  autoConnect: false,
  auth: callback => callback({ token: localStorage.getItem('token') }),
})
```

**Why**: The missing `transports` configuration caused connection issues. Explicitly setting `websocket` transport ensures proper connection.

### 2. Connection Lifecycle Management
**File**: `frontend/src/pages/SessionPage.tsx`

**Added**:
- ✅ Socket connection event handlers (`connect`, `disconnect`, `connect_error`)
- ✅ Console logs for debugging transcript and suggestion payloads
- ✅ Proper cleanup to prevent memory leaks
- ✅ Explicit socket.connect() call if not already connected

### 3. Visual Connection Status
**File**: `frontend/src/components/shared/SocketStatus.tsx`

**Added**: Real-time connection status indicator in bottom-right corner showing:
- Green pulse = Connected
- Red = Disconnected
- Last event message

### 4. Backend Test Endpoint
**File**: `backend/src/server.ts`

**Added**: `/socket-test` endpoint to verify Socket.IO configuration

## How to Restart Services

### Option 1: Use Batch Scripts (Recommended)

**Restart Everything**:
```bash
restart-services.bat
```

**Stop Everything**:
```bash
stop-services.bat
```

### Option 2: Manual Restart

**Stop all Node processes**:
```bash
taskkill /F /IM node.exe
```

**Start Backend** (in one terminal):
```bash
cd backend
npm run dev
```

**Start Frontend** (in another terminal):
```bash
cd frontend
npm run dev
```

## Verification Steps

### 1. Check Backend is Running
Open browser: http://localhost:5000

Expected response:
```json
{
  "status": "ok",
  "message": "Interview Copilot Backend Running"
}
```

### 2. Check Socket.IO Configuration
Sign in and request `http://localhost:5000/socket-test` with your bearer token. The connected client count is scoped to your account.

Expected response:
```json
{
  "status": "ok",
  "message": "Socket.IO is running",
  "connectedClients": 0,
  "socketPath": "/socket.io/",
  "cors": {
    "origin": "http://localhost:5173",
    "methods": ["GET", "POST"]
  }
}
```

### 3. Check Frontend Connection
1. Open browser: http://localhost:5173
2. Sign in and navigate to the Session page
3. Look for green "Socket Connected" indicator in bottom-right corner
4. Open browser console (F12)
5. Look for: `✅ Socket Connected`

### 4. Test Live Transcript
1. Start a Google Meet session with the bot
2. Speak in the meeting
3. Watch for console logs:
   - `📝 Transcript received: {...}`
   - `💡 AI Suggestion received: {...}`
4. Verify messages appear in the Transcript Panel

## Console Logs to Expect

### Backend Console
```
✅ MongoDB Connected
🚀 Server running on port 5000
Frontend connected
========================
WEBHOOK EVENT RECEIVED
========================
📊 Stats: { ... }
💡 AI Suggestion: ...
```

### Frontend Console
```
✅ Socket Connected
📝 Transcript received: { speaker: "...", text: "..." }
💡 AI Suggestion received: { text: "..." }
```

## Troubleshooting

### Issue: ERR_CONNECTION_REFUSED

**Solution**:
1. Verify backend is running on port 5000
2. Check no firewall blocking localhost:5000
3. Restart services using `restart-services.bat`

### Issue: Socket connects but no transcript

**Solution**:
1. Verify MeetStream bot joined the meeting
2. Check backend webhook is receiving data
3. Look for backend console logs showing webhook events
4. Verify TranscriptManager is initialized

### Issue: Duplicate messages

**Solution**:
- Already handled by TranscriptManager debounce logic
- Check backend console for duplicate detection logs

### Issue: Socket disconnects frequently

**Solution**:
1. Check network stability
2. Verify no proxy/VPN interfering
3. Check backend logs for errors
4. Restart both services

## Architecture Overview

```
Google Meet
    ↓
MeetStream Bot (captures audio)
    ↓
Webhook → Backend (http://localhost:5000/webhook)
    ↓
TranscriptManager (deduplication + debounce)
    ↓
Socket.IO Server (io.emit)
    ↓
Socket.IO Client (frontend)
    ↓
SessionPage (React state)
    ↓
TranscriptPanel + CopilotPanel (UI)
```

## Key Files Modified

1. ✅ `frontend/src/services/socket.ts` - Socket client config
2. ✅ `frontend/src/pages/SessionPage.tsx` - Connection lifecycle
3. ✅ `frontend/src/components/shared/SocketStatus.tsx` - Status indicator
4. ✅ `backend/src/server.ts` - Test endpoint
5. ✅ `restart-services.bat` - Restart script
6. ✅ `stop-services.bat` - Stop script

## Next Steps

1. Run `restart-services.bat`
2. Open http://localhost:5173
3. Navigate to Session page
4. Verify green "Socket Connected" indicator
5. Start Google Meet session
6. Speak and watch transcript appear live

## Support

If issues persist:
1. Check all console logs (backend + frontend)
2. Verify MongoDB is running
3. Check .env file has correct configuration
4. Ensure ports 5000 and 5173 are not in use by other apps
