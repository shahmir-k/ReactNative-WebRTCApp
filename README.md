# ReactNative-WebRTCApp

[![React Native](https://img.shields.io/badge/React%20Native-0.79.5-blue.svg?style=flat-square&logo=react)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-53.0.20-white.svg?style=flat-square&logo=expo)](https://expo.dev/)
[![WebRTC](https://img.shields.io/badge/WebRTC-124.0.5-orange.svg?style=flat-square)](https://webrtc.org/)

A cross-platform WebRTC demo application built with React Native that works seamlessly across Web, iOS, and Android platforms. This app demonstrates real-time video calling capabilities with group call support, data channel messaging, and advanced WebRTC features.

## 📱 Screenshots

### Login Screen
![Login Screen](pictures/loginscreen.png)

### Main Screen
![Main Screen](pictures/main-screen.png)

### Go Server Architecture
![Go Server Architecture](pictures/go-server.png)

## ✨ Features

### WebRTC Core Features
- 🎥 High-quality video calls (1280x720 @ 60fps)
- 👥 Group video calling support with multiple participants
- 💬 Data channel messaging between peers
- 🔄 Device switching support (camera/microphone)
- 🎚️ Audio/Video controls (mute/unmute)
- 🌐 Advanced ICE configuration with STUN/TURN support

### Channel Management
- 📡 Channel-based group calls
- ➕ Create and join channels
- 👥 Dynamic user management in channels
- ⚡ Real-time channel state updates

### Cross-Platform Support
- 📱 Works on Web, iOS, and Android
- 🎨 Responsive UI design
- 🔒 Platform-specific permission handling
- 📲 Native device API support

### Advanced Features
- 🔄 Automatic reconnection handling
- 🧹 Comprehensive media cleanup
- 🛡️ Robust error handling
- 💾 Call state persistence
- 👤 Active user tracking

## 🛠️ Tech Stack

- React Native 0.79.5
- Expo 53.0.20
- React Native WebRTC 124.0.5
- Go (Backend)
- Zustand (State Management)
- React Navigation 7
- React Native Paper

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm or yarn
- Go 1.x (for backend)
- Expo CLI
- iOS Simulator / Android Emulator (for mobile development)

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/ReactNative-WebRTCApp.git
cd ReactNative-WebRTCApp
```

2. Install dependencies
```bash
npm install
# or
yarn install
```

3. Start the Go backend server
```bash
cd go-backend
go run .
```

4. Start the React Native app
```bash
# For Expo development
npm start

# For specific platforms
npm run android
npm run ios
npm run web
```

## 📖 Project Structure

- `/screens` - Main application screens
  - `LoginScreen.jsx` - User authentication
  - `CallScreen.jsx` - Main call interface
  - `CallStart.jsx` - Call initialization
- `/contexts` - React Context providers
  - `CallContext.js` - WebRTC call state management
- `/hooks` - Custom React hooks
  - `useWebRTC.js` - Core WebRTC functionality with group calling and data channel support
  - `useCaller.js` - Call management hook
- `/store` - Zustand store
  - `webSocketStore.js` - WebSocket state management
- `/utils` - Utility functions
  - `permissions.js` - Cross-platform permission handling
- `/go-backend` - Go signaling server
  - `main.go` - Server entry point
  - `handler.go` - WebSocket message handling
  - `models.go` - Data structures
  - `service.go` - Business logic

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/yourusername/ReactNative-WebRTCApp/issues).

## 🙏 Acknowledgments

Special thanks to:
- [BenchPress200](https://github.com/BenchPress200/webrtc-tutorial)
- [delta4infotech](https://github.com/delta4infotech/React-native-webrtcApp)

For their similar apps that helped make this project possible.