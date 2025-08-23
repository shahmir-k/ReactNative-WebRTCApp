import { useRef, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { useWebSocketStore } from '../store/webSocketStore';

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
    // TURN TLS
    {
        urls: TURN_SERVER_TLS_URL,
        username: TURN_USERNAME,
        credential: TURN_CREDENTIAL,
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
    }
];

// RTCPeerConnection configuration
const RTC_PEER_CONFIG = {
    iceServers: ICE_SERVERS,
    iceCandidatePoolSize: parseInt(ICE_CANDIDATE_POOL_SIZE),
    bundlePolicy: BUNDLE_POLICY,
    rtcpMuxPolicy: RTCP_MUX_POLICY,
    iceTransportPolicy: ICE_TRANSPORT_POLICY
};







/**
 * Custom hook that handles all WebRTC operations including peer connection setup
 */
export const useWebRTC = () => {

    // WebSocket managed by Zustand
    const {
        send,
        userId,
        setPermissionsGranted,
    } = useWebSocketStore();


    // Remove peerConnectionsRef, use only peers state
    const [peers, setPeers] = useState({}); // { [userId]: {userId, pc, dataChannel, ...} }

    // Replace single remoteVideoStream with a map of remote streams
    const [remoteVideoStreams, setRemoteVideoStreams] = useState({}); // { [userId]: MediaStream }

    // Data Channel State
    const [dataChannels, setDataChannels] = useState({}); // { [userId]: RTCDataChannel }
    const [dataChannelMessages, setDataChannelMessages] = useState({}); // { [userId]: Array<{message, timestamp, type}> }

    // Media Stream State
    const [localVideoStream, setLocalVideoStream] = useState(null); // Local media stream state
    // const [remoteVideoStream, setRemoteVideoStream] = useState(null); // Remote media stream state

    // Device selection state
    const [audioDevices, setAudioDevices] = useState([]); // Audio device list
    const [videoDevices, setVideoDevices] = useState([]); // Video device list
    const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState(); // Selected Audio device
    const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState(); // Selected Video device 


    //Microphone Enabled----------------------------------------------------
    const [microphoneEnabled, setMicrophoneEnabled] = useState(true);
    useEffect(() => {
        // Enable/disable tracks in local stream
        if (localVideoStream) {
            localVideoStream.getAudioTracks().forEach(track => {
                track.enabled = microphoneEnabled;
            });
        }
        
        // Handle peer connections if they exist
        if (Object.values(peers).length > 0) {
            Object.values(peers).forEach(peer => {
                peer.pc.getSenders().forEach(sender => {
                    if (sender.track != null && sender.track.kind == 'audio') {
                        sender.track.enabled = microphoneEnabled;
                    }
                });
                send({
                    type: 'muteMic',
                    sender: userId,
                    receiver: peer.userId,
                    data: !microphoneEnabled,
                });
            });
        }
    }, [microphoneEnabled]);
    //----------------------------------------------------------------------


    //Camera Enabled--------------------------------------------------------
    const [cameraEnabled, setCameraEnabled] = useState(true);
    useEffect(() => {
        // Enable/disable tracks in local stream
        if (localVideoStream) {
            localVideoStream.getVideoTracks().forEach(track => {
                track.enabled = cameraEnabled;
            });
        }
        
        // Handle peer connections if they exist
        if (Object.values(peers).length > 0) {
            Object.values(peers).forEach(peer => {
                peer.pc.getSenders().forEach(sender => {
                    if (sender.track != null && sender.track.kind == 'video') {
                        sender.track.enabled = cameraEnabled;
                    }
                });
                send({
                    type: 'muteCam',
                    sender: userId,
                    receiver: peer.userId,
                    data: !cameraEnabled,
                });
            });
        }
    }, [cameraEnabled]);
    //----------------------------------------------------------------------



    // Export isCallActive as a derived value
    const isCallActive = Object.keys(peers).length > 0;




    /**
     * Initialize the WebRTC peer connection once on component mount
     */
    useEffect(function init() {

        // Check if permissions are granted
        if (Platform.OS === 'web') {
            // Promise.all([
            //     permissions.query({ name: 'microphone' }),
            //     permissions.query({ name: 'camera' })
            // ]).then(([micResult, camResult]) => {
            //     const micPermission = micResult.state === 'granted';
            //     const camPermission = camResult.state === 'granted';
            //     if (micPermission || camPermission) {
            //         setPermissionsGranted(true);
            //         console.log('useWebRTC: Setting permissions granted to true');
            //     }
            //     console.log('useWebRTC: Permissions granted:', micPermission, camPermission);
            // });
        }

        // Clean up when the component unmounts
        return () => {
            // Close all peer connections and clear peers
            setPeers(prev => {
                Object.values(prev).forEach(peer => {
                    peer.pc.close();
                });
                return {};
            });
            // Clear remote video streams
            setRemoteVideoStreams({});
        };
    }, []);

    /**
     * Clean up local media tracks when component unmounts
     */
    useEffect(function cleanUp() { //clean up local video stream when component unmounts
        return () => {
            console.log('useWebRTC: useEffect cleanUp called, cleaning up local video stream');
            if (localVideoStream) {
                console.log('useWebRTC: localVideoStream: ', localVideoStream);
                localVideoStream.getTracks().forEach(track => track.stop());
            }
        }
    }, [localVideoStream])

    useEffect(function cleanUpOrphanedStreams() { //clean up remote streams that no longer have corresponding peers
        // Clean up streams for peers that no longer exist
        console.log('useWebRTC: orphaned remote streams useEffect called');
        setRemoteVideoStreams(prev => {
            const newStreams = { ...prev };
            let hasChanges = false;
            
            Object.entries(prev).forEach(([userId, stream]) => {
                if (!peers[userId]) {
                    console.log('useWebRTC: Cleaning up orphaned stream for user:', userId);
                    stream.getTracks().forEach(track => {
                        console.log('useWebRTC: Stopping track:', track.kind, track.id);
                        track.stop();
                    });
                    delete newStreams[userId];
                    hasChanges = true;
                }
            });
            
            return hasChanges ? newStreams : prev;
        });
    }, [peers]) // Only depend on peers changes, not remoteVideoStreams to avoid infinite loops

    useEffect(function cleanUp() { //clean up remote video streams when component unmounts
        return () => {
            console.log('useWebRTC: useEffect cleanUp on dismount called, cleaning up remote video streams');
            
            console.log('useWebRTC: remoteVideoStreams: ', remoteVideoStreams);
            Object.values(remoteVideoStreams).forEach(stream => {
                stream.getTracks().forEach(track => track.stop());
                delete remoteVideoStreams[stream.userId];
            });
            
        }
    }, [])



    // Helper to get or create a peer connection for a given userId
    const getOrCreatePeerConnection = (remoteUserId) => {
        if (!peers[remoteUserId]) {
            const pc = new RTCPeerConnection(RTC_PEER_CONFIG);

            // Create data channel (caller creates the channel)
            let dataChannel = null;
            try {
                dataChannel = pc.createDataChannel('messages', {
                    ordered: true,
                    maxRetransmits: 3,
                });
                
                // Set up data channel event handlers
                dataChannel.onopen = () => {
                    console.log(`useWebRTC: Data channel opened for user ${remoteUserId}`);
                    setDataChannels(prev => ({ ...prev, [remoteUserId]: dataChannel }));
                };
                
                dataChannel.onclose = () => {
                    console.log(`useWebRTC: Data channel closed for user ${remoteUserId}`);
                    setDataChannels(prev => {
                        const newChannels = { ...prev };
                        delete newChannels[remoteUserId];
                        return newChannels;
                    });
                };
                
                dataChannel.onmessage = (event) => {
                    console.log(`useWebRTC: Data channel message received from ${remoteUserId}:`, event.data);
                    try {
                        const messageData = JSON.parse(event.data);
                        setDataChannelMessages(prev => ({
                            ...prev,
                            [remoteUserId]: [
                                ...(prev[remoteUserId] || []),
                                {
                                    ...messageData,
                                    timestamp: Date.now(),
                                    fromUser: remoteUserId,
                                }
                            ]
                        }));
                    } catch (error) {
                        console.error('useWebRTC: Error parsing data channel message:', error);
                        // Handle plain text messages
                        setDataChannelMessages(prev => ({
                            ...prev,
                            [remoteUserId]: [
                                ...(prev[remoteUserId] || []),
                                {
                                    message: event.data,
                                    type: 'text',
                                    timestamp: Date.now(),
                                    fromUser: remoteUserId,
                                }
                            ]
                        }));
                    }
                };
                
                dataChannel.onerror = (error) => {
                    console.error(`useWebRTC: Data channel error for user ${remoteUserId}:`, error);
                };
            } catch (error) {
                console.error('useWebRTC: Error creating data channel:', error);
            }

            // Handle incoming data channels (callee receives the channel)
            pc.ondatachannel = (event) => {
                const receivedChannel = event.channel;
                console.log(`useWebRTC: Received data channel from user ${remoteUserId}`);
                
                // Set up the same event handlers for received channel
                receivedChannel.onopen = () => {
                    console.log(`useWebRTC: Received data channel opened for user ${remoteUserId}`);
                    setDataChannels(prev => ({ ...prev, [remoteUserId]: receivedChannel }));
                };
                
                receivedChannel.onclose = () => {
                    console.log(`useWebRTC: Received data channel closed for user ${remoteUserId}`);
                    setDataChannels(prev => {
                        const newChannels = { ...prev };
                        delete newChannels[remoteUserId];
                        return newChannels;
                    });
                };
                
                receivedChannel.onmessage = (event) => {
                    console.log(`useWebRTC: Data channel message received from ${remoteUserId}:`, event.data);
                    try {
                        const messageData = JSON.parse(event.data);
                        setDataChannelMessages(prev => ({
                            ...prev,
                            [remoteUserId]: [
                                ...(prev[remoteUserId] || []),
                                {
                                    ...messageData,
                                    timestamp: Date.now(),
                                    fromUser: remoteUserId,
                                }
                            ]
                        }));
                    } catch (error) {
                        console.error('useWebRTC: Error parsing data channel message:', error);
                        // Handle plain text messages
                        setDataChannelMessages(prev => ({
                            ...prev,
                            [remoteUserId]: [
                                ...(prev[remoteUserId] || []),
                                {
                                    message: event.data,
                                    type: 'text',
                                    timestamp: Date.now(),
                                    fromUser: remoteUserId,
                                }
                            ]
                        }));
                    }
                };
                
                receivedChannel.onerror = (error) => {
                    console.error(`useWebRTC: Received data channel error for user ${remoteUserId}:`, error);
                };
            };

            pc.ontrack = (event) => {
                const [remoteStream] = event.streams;
                setRemoteVideoStreams(prev => ({ ...prev, [remoteUserId]: remoteStream }));
            };
            pc.onicecandidate = (event) => {
                console.log('useWebRTC: 📋 onicecandidate called', event);
                if (event.candidate) {
                    send({
                        type: 'candidate',
                        sender: userId,
                        receiver: remoteUserId,
                        data: event.candidate,
                    });
                }
            };
            pc.oniceconnectionstatechange = () => {
                if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
                }
            };
            // Add local tracks if available
            if (localVideoStream) {
                localVideoStream.getTracks().forEach(track => {
                    pc.addTrack(track, localVideoStream);
                });
            }
            const newPeer = { 
                userId: remoteUserId, 
                pc, 
                dataChannel, 
                iceCandidateQueue: [], 
                remoteDescriptionSet: false, 
                micMuted: false, 
                camMuted: false 
            };
            setPeers(prev => ({
                ...prev,
                [remoteUserId]: newPeer
            }));
            return newPeer;
        }
        return peers[remoteUserId];
    };

    const setPeerMicMuted = (remoteUserId, micMuted) => {
        setPeers(prevPeers => {
            const newPeers = { ...prevPeers };
            if (newPeers[remoteUserId]) {
                newPeers[remoteUserId] = {
                    ...newPeers[remoteUserId],
                    micMuted: micMuted
                };
            }
            return newPeers;
        });
    }
    
    const setPeerCamMuted = (remoteUserId, camMuted) => {
        setPeers(prevPeers => {
            const newPeers = { ...prevPeers };
            if (newPeers[remoteUserId]) {
                newPeers[remoteUserId] = {
                    ...newPeers[remoteUserId],
                    camMuted: camMuted
                };
            }
            return newPeers;
        });
    }

    // When removing a peer (e.g. on hangup), use setPeers
    // Example function to remove a peer:
    const removePeer = (remoteUserId) => {
        setPeers(prev => {
            const newPeers = { ...prev };
            if (newPeers[remoteUserId]) {
                // Close data channel if it exists
                if (newPeers[remoteUserId].dataChannel) {
                    newPeers[remoteUserId].dataChannel.close();
                }
                newPeers[remoteUserId].pc.close();
                delete newPeers[remoteUserId];
            }
            return newPeers;
        });
        setRemoteVideoStreams(prev => {
            const newStreams = { ...prev };
            //Stop tracks before deleting the stream
            if (newStreams[remoteUserId]) {
                console.log(`useWebRTC: Stopping tracks for removed peer: ${remoteUserId}`);
                newStreams[remoteUserId].getTracks().forEach(track => {
                    console.log(`useWebRTC: Stopping track: ${track.kind} (${track.id})`);
                    track.stop();
                });
                delete newStreams[remoteUserId];
            }
            
            return newStreams;
        });
        // Clean up data channel messages
        setDataChannelMessages(prev => {
            const newMessages = { ...prev };
            delete newMessages[remoteUserId];
            return newMessages;
        });
        // Clean up data channels
        setDataChannels(prev => {
            const newChannels = { ...prev };
            delete newChannels[remoteUserId];
            return newChannels;
        });
    };

    // Data Channel Functions
    const sendDataChannelMessage = (remoteUserId, message, type = 'text') => {
        const dataChannel = dataChannels[remoteUserId];
        if (dataChannel && dataChannel.readyState === 'open') {
            try {
                const messageData = {
                    message,
                    type,
                    timestamp: Date.now(),
                    fromUser: userId,
                };
                dataChannel.send(JSON.stringify(messageData));
                
                // Add to local messages for UI
                setDataChannelMessages(prev => ({
                    ...prev,
                    [remoteUserId]: [
                        ...(prev[remoteUserId] || []),
                        messageData
                    ]
                }));
                
                console.log(`useWebRTC: Sent data channel message to ${remoteUserId}:`, message);
                return true;
            } catch (error) {
                console.error('useWebRTC: Error sending data channel message:', error);
                return false;
            }
        } else {
            console.warn(`useWebRTC: Data channel not available for user ${remoteUserId}`);
            return false;
        }
    };

    const clearDataChannelMessages = (remoteUserId) => {
        setDataChannelMessages(prev => {
            const newMessages = { ...prev };
            if (remoteUserId) {
                delete newMessages[remoteUserId];
            } else {
                // Clear all messages if no specific user
                return {};
            }
            return newMessages;
        });
    };

    const getDataChannelStatus = (remoteUserId) => {
        const dataChannel = dataChannels[remoteUserId];
        return dataChannel ? dataChannel.readyState : 'closed';
    };


    /**
     * handles starting the process of setting up the local media stream (camera and microphone).
     * - Sets loading state to true to indicate the setup is in progress
     * - Calls the async function `setUpLocalStream()` to acquire and attach local media tracks
     */
    const startCreatingLocalStream = async () => {
        
        const constraints = {
            audio: {
                echoCancellation: false,        // Disable echo cancellation
                noiseSuppression: false,        // Disable noise suppression
                autoGainControl: false,         // Disable auto gain
                sampleRate: 48000,              // Audio sample rate
                channelCount: 2,                // Stereo audio
            },
            video: {
                width: 1280,
                height: 720,
                frameRate: { ideal: 60, max: 120 },
            },
        };
        try {
            const localStream = await mediaDevices.getUserMedia(constraints);  // Request access to user's camera and microphone based on the above constraints
            setPermissionsGranted(true);
            setLocalVideoStream(localStream); // Save the local media stream to state for video rendering
     
            // Add each media track (audio/video) to the RTCPeerConnection instance
            // This is required to send your own media (camera and microphone) to the remote peer
            Object.values(peers).forEach(peer => {
                localStream.getTracks().forEach(track => {
                    peer.pc.addTrack(track, localStream);
                });
            });
     
            
            // Get all available media input/output devices
            const allDevices = await mediaDevices.enumerateDevices();
            const audioInputs = allDevices.filter(device => device.kind === 'audioinput' && device.deviceId !== 'default');
            const videoInputs = allDevices.filter(device => device.kind === 'videoinput');
     
            // Set state with available devices and currently active device IDs
            setAudioDevices(audioInputs);
            setVideoDevices(videoInputs);
     
            const audioTracks = localStream.getAudioTracks();
            const videoTracks = localStream.getVideoTracks();
     
            // Set state with currently active device IDs
            setSelectedAudioDeviceId(audioTracks[0].getSettings().deviceId);
            setSelectedVideoDeviceId(videoTracks[0].getSettings().deviceId);
        } catch (error) {
            
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                console.log('useWebRTC: Permissions denied');
                setPermissionsGranted(false);
                return;
            }
            else {
                console.error('useWebRTC: Error getting user media:', error);
                return;
            }
        }
    }

    /**
     * Handles switching the active audio and video input devices during an ongoing session.
     */
    const switchDevices = async (audioDeviceId, videoDeviceId) => {
        // Stop all existing local media tracks before switching
        if (localVideoStream) {
            localVideoStream.getTracks().forEach(track => track.stop());
        }

        // Build media constraints using selected device IDs
        const constraints = {
            audio: audioDeviceId ? {
                deviceId: { exact: audioDeviceId },
                echoCancellation: false,        // Disable echo cancellation
                noiseSuppression: false,        // Disable noise suppression
                autoGainControl: false,         // Disable auto gain
                sampleRate: 48000,              // Audio sample rate
                channelCount: 2,                // Stereo audio
            } : true,
            video: videoDeviceId
                ? {
                    deviceId: { exact: videoDeviceId },
                    width: 1280,
                    height: 720,
                    frameRate: { ideal: 60, max: 120 },
                }
                : true,
        };

        const localStream = await mediaDevices.getUserMedia(constraints); // Request a new media stream with the selected devices
        setLocalVideoStream(localStream); // Save the new local stream to state for rendering

        // Replace each track in the peer connection with the new one
        Object.values(peers).forEach(peer => {
            localStream.getTracks().forEach((track) => {
                const sender = peer.pc.getSenders().find((s) => s.track?.kind === track.kind);
                sender?.replaceTrack(track);
            });
        });

        // Update the selected device IDs in state
        setSelectedAudioDeviceId(audioDeviceId);
        setSelectedVideoDeviceId(videoDeviceId);
    };

    

    /**
     * handles starting the process of creating an SDP offer to start a peer connection
     * - Sets loading state to indicate the offer creation process is in progress
     * - Calls the async `createOffer()` to generate and set the local description
     */
    const startCreatingOffer = async (receiverId) => {
        console.log('useWebRTC: Calling to', receiverId);
        const pc = getOrCreatePeerConnection(receiverId);
        const offer = await pc.pc.createOffer();
        await pc.pc.setLocalDescription(offer);        
        console.log('useWebRTC: Sending Offer');
        send({
            type: 'offer',
            sender: userId,
            receiver: receiverId,
            data: offer,
        });
    };

    /**
     * handles starting the process of accepting an SDP offer received from a remote peer
     * - Sets loading state to indicate accepting offer process is in progress
     * - Calls the async `setRemoteOffer()` to set SDP offer received from a remote peer
     */
    const startAcceptingOfferCreatingAnswer = async (offer, senderId) => {
        console.log('useWebRTC: Accepting Offer', senderId, offer);
        const peer = getOrCreatePeerConnection(senderId);
        await peer.pc.setRemoteDescription(offer);
        peer.remoteDescriptionSet = true;

        // Process any queued ICE candidates that arrived before we set the remote description
        while (peer.iceCandidateQueue.length > 0) {
            const candidate = peer.iceCandidateQueue.shift();
            console.log('useWebRTC: setRemoteOffer: adding queued ICE candidate', candidate);
            await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
        
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        //send answer to the caller
        send({
            type: 'answer',
            sender: userId,
            receiver: senderId,
            data: answer,
        });
        
    };

    /**
     * hanldes stating the process of accepting an SDP answer received from the remote peer
     * - Sets loading state to indicate accepting answer is in progress
     * - Calls the async `setRemoteAnswer()` to set SDP answer received from a remote peer
     */
    const startAcceptingAnswer = async (answer, senderId) => {
        const peer = getOrCreatePeerConnection(senderId);
        await peer.pc.setRemoteDescription(answer)
            .catch(err => console.log('useWebRTC: Error setting remote description:', err));

        peer.remoteDescriptionSet = true;

        // Process any queued ICE candidates that arrived before we set the remote description
        while (peer.iceCandidateQueue.length > 0) {
            const candidate = peer.iceCandidateQueue.shift();
            console.log('useWebRTC: setRemoteAnswer: adding queued ICE candidate', candidate);
            await peer.pc.addIceCandidate(new RTCIceCandidate(candidate))
                .catch(err => console.log('useWebRTC: Error adding queued ICE candidate:', err));
        }

        
    };

    /**
     * Handles adding a received ICE candidate from the remote peer to the peer connection.
     */
    const addIceCandidate = async (candidate, senderId) => {
        const peer = getOrCreatePeerConnection(senderId);

        if (!peer.remoteDescriptionSet) {
            console.log('useWebRTC: 📋 Queuing ICE candidate - remote description not yet set');
            peer.iceCandidateQueue.push(candidate);
            return;
        }
        console.log('useWebRTC: 📋 Adding ICE candidate', candidate);
        await peer.pc.addIceCandidate(new RTCIceCandidate(candidate))
            .catch(err => console.log('useWebRTC: Error adding ICE candidate:', err));
    };

    

    


    return {
        
        isCallActive,

        // Peer Connections -------------------------------------------------------------
        peers,
        removePeer,
        
        RTCView,
        remoteVideoStreams, // now an object keyed by userId
        setRemoteVideoStreams,
        
        setPeerMicMuted,
        setPeerCamMuted,
        // Peer Connections -------------------------------------------------------------
        


        // Data Channels -------------------------------------------------------------
        dataChannels,
        dataChannelMessages,
        sendDataChannelMessage,
        clearDataChannelMessages,
        getDataChannelStatus,
        // Data Channels -------------------------------------------------------------


        // Local Media -------------------------------------------------------------
        localVideoStream,
        startCreatingLocalStream,
        setLocalVideoStream,

        audioDevices,
        selectedAudioDeviceId,
        setSelectedAudioDeviceId,
        
        videoDevices,
        selectedVideoDeviceId,
        setSelectedVideoDeviceId,
        
        switchDevices,

        microphoneEnabled,
        setMicrophoneEnabled,
        cameraEnabled,
        setCameraEnabled,
        // Local Media ------------------------------------------------------------




        // WebRTC Offer and Answer ----------------------------------------
        startCreatingOffer, // now requires userId
        startAcceptingOfferCreatingAnswer, // now requires offer and senderId
        startAcceptingAnswer, // now requires answer and senderId
        addIceCandidate, // now requires candidate and senderId
        // WebRTC Offer and Answer ----------------------------------------
        
    };
}