
# Cleaning Up useWebRTC.js


Right now in useWebRTC.js there is a lot of excess code and variables that need to get cleaned up. I'm gonna try to organize everything, and then hopefully move almost all the functions from CallScreen into useWebRTC.js, or possibly make a new hook file if I feel that its getting overwhelming.

### Imports
```js
import { useRef, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { useWebSocketStore } from '../store/webSocketStore';

// WebSocket managed by Zustand
const {
    send,
    userId,
    setPermissionsGranted,
} = useWebSocketStore();

```

The most basic three musketeers from 'react'

Platform for being able to tell what platform we're on

Constants allow us to pull from our .env

and the Zustand useWebSocketStore for global state management

### React Native WebRTC Imports 

```js
import {
    RTCPeerConnection, //used for all platforms
    RTCIceCandidate, //used for all platforms
    RTCSessionDescription, //used for all platforms
    RTCView, //used for all platforms
    mediaDevices, //used for all platforms
  
    MediaStream, //used, for all platforms
  
    registerGlobals, //not used, for all platforms
    MediaStreamTrack, //not used, for all platforms
    RTCRtpTransceiver, //not used, web only
    RTCRtpReceiver, //not used, web only
    RTCRtpSender, //not used, web only
    RTCErrorEvent, //not used, web only
    permissions, //not used, web only
} from 'react-native-webrtc-web-shim';
```

Only the following are actually used:
```js
RTCPeerConnection
RTCIceCandidate
mediaDevices
permissions

RTCView//should be passed on as an export so the main screen can render the video streams
```


### ICE Servers

```js
const {
    STUN_SERVER_URL,
    TURN_SERVER_URL,
    TURN_SERVER_TCP_URL,
    TURN_SERVER_TLS_URL,
    TURN_USERNAME,
    TURN_CREDENTIAL,
    ICE_CANDIDATE_POOL_SIZE,
    BUNDLE_POLICY,
    RTCP_MUX_POLICY,
    ICE_TRANSPORT_POLICY
} = Constants.expoConfig?.extra || {};

// ICE server configuration using environment variables
const ICE_SERVERS = [
    // Primary STUN server for local network discovery
    {
        urls: STUN_SERVER_URL,
    },
    // TURN UDP
    {
        urls: TURN_SERVER_URL,
        username: TURN_USERNAME,
        credential: TURN_CREDENTIAL,
    },
    // TURN TCP
    {
        urls: TURN_SERVER_TCP_URL,
        username: TURN_USERNAME,
        credential: TURN_CREDENTIAL,
    },
    // TURN TLS
    {
        urls: TURN_SERVER_TLS_URL,
        username: TURN_USERNAME,
        credential: TURN_CREDENTIAL,
    },
];

```


## WebRTC 

### WebRTC Variables

```js
peers
remoteVideoStreams

localVideoStream

audioDevices //local devices
videoDevices
selectedAudioDeviceId
selectedVideoDeviceId

microphoneEnabled
cameraEnabled

iceCandidate

isCallActive

```

### WebRTC Functions


```js
getOrCreatePeerConnection

setPeerMicMuted
setPeerCamMuted

startCreatingLocalStream

switchDevices


// True WebRTC functions
startCreatingOffer
startAcceptingOfferAndCreateAnswer
startAcceptingAnswer
addIceCandidate




```

