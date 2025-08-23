// Shahmir Khan June 23, 2025
// Github: https://github.com/shahmir-k
// LinkedIn: https://www.linkedin.com/in/shahmir-k

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, Alert, Platform, ScrollView, TouchableOpacity, Picker, InteractionManager } from 'react-native';
import { Text, Button, TextInput, Card, IconButton } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import InCallManager from 'react-native-incall-manager';
import Modal from 'react-native-modal';


import { requestAllPermissions } from '../utils/permissions';
import Constants from 'expo-constants';

import { Icon, ActivityIndicator } from 'react-native-paper';

import { useCaller } from '../hooks/useCaller';
import { useWebSocketStore } from '../store/webSocketStore';
import { enumerateDevices } from '../utils/permissions';

// Get environment variables from Expo config
const {
    SIGNALING_SERVER_URL,
} = Constants.expoConfig?.extra || {};



const highUserVideoWidth = Platform.OS === 'web' ? 550 : 320;
const highUserVideoHeight = Platform.OS === 'web' ? '100' : '100';

const lowUserVideoWidth = Platform.OS === 'web' ? 850 : 160;
const lowUserVideoHeight = Platform.OS === 'web' ? '100' : '100';

export default function CallScreen({ navigation }) {

    // WebSocket and global states managed by Zustand
    const {
        send, // send a message to the signaling server
        disconnect, // disconnect from the signaling server
        connect, // connect to the signaling server
        isConnected, // whether the WebSocket is connected
        setOnMessage, // set the message handler
        socket, // the WebSocket object
        userId, // the user ID
        permissionsGranted, // whether the permissions have been granted
    } = useWebSocketStore();

    const {
        // Error handling
        error,
        setError,



        // Peer Connections
        isCallActive,

        peers,
        removePeer,

        RTCView,
        remoteVideoStreams,
        setRemoteVideoStreams,

        setPeerMicMuted,
        setPeerCamMuted,

        // Local Media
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



        // Available users and channels
        setAvailableUsers,
        availableUsers,
        availableUsersRef,

        setAvailableChannels,
        availableChannels,
        availableChannelsRef,


        // Current channel
        setCurrentChannel,
        currentChannel,
        currentChannelRef,


        // caller variables
        setChannelCalling,
        channelCalling,
        channelCallingRef,

        setUserToChannelCall,
        userToChannelCall,
        userToChannelCallRef,

        setCallAccepted,
        callAccepted,
        callAcceptedRef,


        // callee variables
        setIncomingChannelCall,
        incomingChannelCall,
        incomingChannelCallRef,

        setChannelCallSender,
        channelCallSender,
        channelCallSenderRef,

        setChannelToJoin,
        channelToJoin,
        channelToJoinRef,




        // Channel Management
        handleUpdateChannel,

        fetchAvailableUsers,
        fetchAvailableChannels,
        fetchChannelUpdate,


        requestNewChannel,
        joinChannel,
        handleJoinChannel,


        startChannelCalling,
        sendChannelCallRequest,
        handleChannelCallRequest,


        acceptChannelCall,
        handleAcceptChannelCall,


        rejectChannelCall,
        handleRejectChannelCall,


        handleAddPeer,
        handleRemovePeer,

        
        handleMuteMic,
        handleMuteCam,


        leaveChannel,
        handleChannelClosed,



        // Direct Call Management
        calling,
        setCalling,

        incomingCall,
        setIncomingCall,

        setOtherId,
        otherId,

        setCallToUsername,
        callToUsername,

        startCalling,
        handleDirectCallRequest,

        acceptDirectCall,
        handleDirectCallAccepted,

        rejectDirectCall,
        handleDirectCallRejected,

        sendCallOffer,
        handleOffer, //and send back answer
        handleAnswer,
        handleCandidate,




        hangUpAll,
        handleHangUp,

        stopAndCleanupStream,
        //onLogout,

    } = useCaller();

    // Ref variable to signal logout, this is used to let the reconnect function know that the user is logging out
    const isLoggingOutRef = useRef(false);

    // Modal to add someone to the call, used to set visibility of the modal
    const [addCallModalVisible, setAddCallModalVisible] = useState(false);



    // Render all active calls
    const otherCallerStreams = Object.values(peers).map((call) => (
        <View
            key={call.userId}
            style={[
                styles.callVideos,
                styles.callLocalVideos,
                Object.values(peers).length >= 2
                    ? { width: highUserVideoWidth, height: highUserVideoHeight }
                    : { width: lowUserVideoWidth, height: lowUserVideoHeight }
            ]}
        >
            <View style={styles.callNameText}>
                <Text style={styles.callVideoLabel}>{call.userId}</Text>
            </View>

            <View
                style={call.micMuted ? styles.callMicStatusMuted : styles.callMicStatusUnmuted}
            >
                {call.micMuted ? (
                    <IconButton
                        icon="microphone"
                        size={22}
                        color="#FFF"
                        style={{ position: 'static' }}
                    />
                ) : (
                    <IconButton
                        icon="microphone-off"
                        size={22}
                        color="#FFF"
                        style={{ position: 'static' }}
                    />
                )}
            </View>

            <View
                style={call.camMuted ? styles.callCameraStatusOff : styles.callCameraStatusOn}
            >
                {call.camMuted ? (
                    <IconButton
                        icon="camera"
                        size={22}
                        color="#FFF"
                        style={{ position: 'static' }}
                    />
                ) : (
                    <IconButton
                        icon="camera-off"
                        size={22}
                        color="#FFF"
                        style={{ position: 'static' }}
                    />
                )}
            </View>
            {remoteVideoStreams[call.userId] ? (
                <RTCView
                    stream={remoteVideoStreams[call.userId]}
                    style={styles.callRemoteVideo}
                    objectfit="cover"
                />
            ) : (
                <View style={[styles.callRemoteVideo, styles.callNoVideoContainer]}>
                    <Text style={styles.callNoVideoText}>No remote video stream</Text>
                </View>
            )}
        </View>
    ));
    //How many other calls are active? This is a testing variable, should be removed in the future
    const [otherCallNum, setOtherCallNum] = useState(1);
    
    //Direct call variables------------------------------------------------

    

    //----------------------------------------------------------------------



    const [cleanedUpAfterDisconnection, setCleanedUpAfterDisconnection] = useState(false);
    const cleanedUpAfterDisconnectionRef = useRef(cleanedUpAfterDisconnection);
    useEffect(() => {cleanedUpAfterDisconnectionRef.current = cleanedUpAfterDisconnection;}, [cleanedUpAfterDisconnection]);




    



    

    /**
     * Initialize InCallManager for mobile devices and send join message to signaling server
     * Runs when socket becomes active and userId is available
     */
    useEffect(() => { // Initialize InCallManager for mobile devices and start creating local stream
        console.warn('CallScreen Init useEffect called');
        if (isConnected && userId.length > 0) {
            if (Platform.OS !== 'web') {
                try {
                    InCallManager.start({ media: 'audio' });
                    InCallManager.setForceSpeakerphoneOn(true);
                    InCallManager.setSpeakerphoneOn(true);
                } catch (err) {
                    console.log('InApp Caller ---------------------->', err);
                }
            }

            // Fetch available users
            //fetchAvailableUsers();
            //fetchAvailableChannels();
            if (!localVideoStream) {
                startCreatingLocalStream();
            }
        }
    }, [isConnected, userId]);

    /**
     * Update navigation header with user ID and logout button
     * Runs when userId changes
     */
    useEffect(() => { // Set navigation header
        console.log('Set navigation header useEffect called');
        navigation.setOptions({
            title: 'Your ID - ' + userId,
            headerRight: () => (
                <Button mode="text" onPress={onLogout} style={{ paddingRight: 10 }}>Logout</Button>
            ),
            headerLeft: () => (
                <IconButton
                    icon="arrow-left"
                    size={24}
                    onPress={onLogout}
                    style={{ marginLeft: 10 }}
                />
            ),
        });
    }, [userId, navigation]);


    // Helper: get users not already in a call
    const usersAvailableToAdd = availableUsers
        .filter(u => u.name !== userId && u.inCall === false && !Object.values(peers).some(call => call.userId === u.name));

    // Handler to add a new call
    const handleAddCall = (newUserId) => {
        //setActiveCalls(calls => [...calls, { userId: newUserId }]);
        //activeCalls.current.push({ userId: newUserId });
        setAddCallModalVisible(false);
        sendChannelCallRequest(newUserId);
    };


    useEffect(() => { // Leave empty channel
        // if the user is the only one in the channel, leave the channel
        console.log('Leave empty channel useEffect called ! ');
        //console.log('peers: ', peers);
        //console.log('isCallActive: ', isCallActive);
        //console.log('channelIdRef.current: ', channelIdRef.current);
        if (!isCallActive && currentChannelRef.current?.id) {
            leaveChannel();
        }
    }, [isCallActive, peers]);

    /**
     * Logout user and navigate to login screen
     * Cleans up call state and removes user ID from storage
     */
    const onLogout = async () => {

        console.log('🚪 Starting logout sequence');

        isLoggingOutRef.current = true;

        try {
            // First, send hangup message if in a call
            if (currentChannelRef.current?.id) {
                console.log('📞 Leaving channel:', currentChannelRef.current.id);
                leaveChannel();
            }
            if (isCallActive) {
                console.log('📞 Hanging up all active calls');
                hangUpAll();
            }
            
            setLocalVideoStream(null); // Updating local video stream to null, this will trigger the useEffect hook to clean up the local video stream
            setRemoteVideoStreams({});

            // Disconnect websocket
            disconnect();

            // Remove user ID and navigate
            await AsyncStorage.removeItem('userId');

            console.log('🔄 Navigating to login screen');
            navigation.replace('Login');
            
        } catch (error) {
            console.error('❌ Error during logout:', error);
        }
    };
    
    // Register Zustand WebSocket message handler
    const handleWebSocketMessage = useCallback((msg) => {
        
        const data = JSON.parse(msg.data);
        console.log('📨 Received message from server:', data);
        switch (data.type) {
            case 'join': // Join the list of callable users
                console.log('👥 User joined:', data);
                setError('');
                break;


            // Direct call functions ------------------------------------------------
            case 'call': // Direct call request
                console.log('📞 Received call request from:', data.sender);
                handleDirectCallRequest(data.data, data.sender);
                break;
            case 'acceptCall':
                console.log('📞 Received call accepted confirmation from:', data.sender);
                handleDirectCallAccepted(data.sender);
                break;
            case 'cancelCall': // Direct call rejected/cancelled
                console.log('📞 Received call rejected confirmation from:', data.sender);
                handleDirectCallRejected(data.sender);
                break;
            case 'offer': // WebRTC offer
                console.log('📞 Received offer from:', data.sender);
                handleOffer(data.data, data.sender);
                break;
            case 'answer': // WebRTC answer
                console.log('✅ Received answer from:', data.sender);
                if (typeof handleAnswer === 'function') handleAnswer(data.data, data.sender);
                break;
            case 'candidate': // WebRTC ICE candidate
                console.log('🧊 Received ICE candidate from:', data.sender);
                if (typeof handleCandidate === 'function') handleCandidate(data.data, data.sender);
                break;
            case 'muteMic': // WebRTC mute mic
                console.log('🔇 Received mute mic message from:', data.sender);
                handleMuteMic(data);
                break;
            case 'muteCam': // WebRTC mute cam
                console.log('🔇 Received mute cam message from:', data.sender);
                handleMuteCam(data);
                break;
            case 'hangUp': // Other user hung up the call
                console.log('👋 User hung up:', data);
                handleHangUp(data.sender);
                break;
            case 'activeUsers': // Received list of active users
                console.log('👥 Active users:', data);
                if (data.data && data.data.users) {
                    const userObjects = data.data.users.map((user) => ({
                        name: user.name,
                        inCall: user.inCall,
                    }));
                    setAvailableUsers(userObjects);
                }
                break;
            //----------------------------------------------------------------------

            // Channel functions ------------------------------------------------
            case 'joinChannel': // Received join channel response
                console.log('👥 Received join channel response');
                handleJoinChannel(data.data);
                break;

            case 'channelCall': // Received channel call request
                console.log('📞 Received channel call request from:', data.sender);
                handleChannelCallRequest(data);
                break;
                
            case 'addPeer': // Someone joined the channel, add them to the peer connections
                console.log('👥 ', data.data.peer.name, 'joined the channel, adding them to peer connections');
                handleAddPeer(data.data);
                break;

            case 'removePeer': // Someone left the channel, remove them from peer connections
                console.log('👥 ', data.data, 'left the channel, removing them from peer connections');
                handleRemovePeer(data.data);
                break;

            case 'channelClosed': // Channel closed, remove all peer connections
                console.log('👥 Received channel closed message');
                handleChannelClosed(data.data);
                break;

            case 'acceptChannelCall': // Someone accepted the channel call
                console.log('📞 ', data.sender, 'accepted the channel call');
                handleAcceptChannelCall(data.sender);
                break;

            case 'cancelChannelCall': // Someone rejected the channel call
                console.log('📞 ', data.sender, 'rejected the channel call');
                handleRejectChannelCall(data.sender);
                break;
            

            case 'updateChannel': // Channel updated, update the channel object
                console.log('👥 Received channel updated message');
                handleUpdateChannel(data.data);
                break;

            case 'activeChannels': // Received list of active channels
                console.log('👥 Active channels:', data);
                if (data.data && data.data.channels) {
                    setAvailableChannels(data.data.channels); // store the array of channel objects
                    console.log('👥 Available channels:', availableChannels);
                }
                break;

            //----------------------------------------------------------------------

            // Unknown message type 
            default:
                console.log('❓ Unknown message type:', data.type);
                break;
        }
    }, [disconnect, isConnected, userId, peers,
        // These functions are called inside the handleWebSocketMessage function
        // Therefore they need to be added as dependencies to the useEffect hook
        handleDirectCallRequest, handleDirectCallAccepted, handleDirectCallRejected, 
        handleOffer, handleAnswer, handleCandidate, 
        handleHangUp, setAvailableUsers,
        handleJoinChannel, handleChannelCallRequest, handleAddPeer,
        handleRemovePeer, handleChannelClosed, handleAcceptChannelCall,
        handleRejectChannelCall, handleUpdateChannel, setAvailableChannels,
        setPeerMicMuted, setPeerCamMuted,
        ]);


    


    useEffect(() => {//clean up after disconnection
        if (!isConnected && !cleanedUpAfterDisconnectionRef.current) {
            console.log('Cleaning up after disconnection');
            console.log('localVideoStream: ', localVideoStream);
            if (availableUsers.length > 0) {
                setAvailableUsers([]);
            }
            if (availableChannels.length > 0) {
                setAvailableChannels([]);
            }
            if (currentChannelRef.current?.id) {
                leaveChannel();
            }
            if (Object.values(peers).length > 0) {
                hangUpAll();
            }
            setCalling(false);
            setIncomingCall(false)
            

            // Channel Caller Variables
            setChannelCalling(false);
            channelCallingRef.current = false;
            
            setUserToChannelCall('');
            userToChannelCallRef.current = '';
            
            setCallAccepted(false);
            callAcceptedRef.current = false;

            // Channel Callee Variables
            setIncomingChannelCall(false);
            incomingChannelCallRef.current = false;
            
            setChannelCallSender('');
            channelCallSenderRef.current = '';

            setChannelToJoin('');
            channelToJoinRef.current = '';


            setCleanedUpAfterDisconnection(true);
        }
    }, [isConnected, connect, setOnMessage, handleWebSocketMessage, userId,
        setAvailableUsers, setAvailableChannels, leaveChannel, hangUpAll, handleHangUp, removePeer,
        peers, setError,
    ]);

    /**
     * Reconnects WebSocket if disconnected, or replaces message handler if already connected
     */
    useEffect(function checkWebSocketConnection() {
        if (isLoggingOutRef.current) return;
        if (!isConnected && cleanedUpAfterDisconnectionRef.current) {
            connect(SIGNALING_SERVER_URL, handleWebSocketMessage, userId, setError);
            console.log('peers after reconnect', peers);
        } else {
            setOnMessage(handleWebSocketMessage);
        }
    }, [isConnected, connect, setOnMessage, handleWebSocketMessage, userId, onLogout,
        //setAvailableUsers, setAvailableChannels, leaveChannel, hangUpAll, handleHangUp, removePeer,
        //peers, setError,
        
        // // Channel Calling Variables
        // peers,
        // removePeer,

        // setAvailableUsers,
        // availableUsers,
        // //availableUsersRef,

        // setAvailableChannels,
        // availableChannels,
        // //availableChannelsRef,

        // //setChannelId,
        // //channelId,
        // //channelIdRef,

        // //setChannelUsers,
        // //channelUsers,
        // //channelUsersRef,

        // // caller variables
        // setChannelCalling,
        // channelCalling,
        // //channelCallingRef,

        // setUserToChannelCall,
        // userToChannelCall,
        // //userToChannelCallRef,

        // setCallAccepted,
        // callAccepted,
        // //callAcceptedRef,

        // // callee variables
        // setIncomingChannelCall,
        // incomingChannelCall,
        // //incomingChannelCallRef,

        // setChannelCallSender,
        // channelCallSender,
        // //channelCallSenderRef,

        // setChannelToJoin,
        // channelToJoin,
        // //channelToJoinRef,

        // // Channel Calling Functions
        // handleUpdateChannel,

        // startChannelCalling,
        // requestNewChannel,
        // joinChannel,
        // handleJoinChannel,

        // sendChannelCallRequest,
        // handleChannelCallRequest,

        // acceptChannelCall,
        // handleAcceptChannelCall,

        // rejectChannelCall,
        // handleRejectChannelCall,

        // handleAddPeer,
        // handleRemovePeer,

        // leaveChannel,
        // handleChannelClosed,

        // // used in both direct and channel calling
        // sendCallOffer,
        // handleOffer, //and send back answer
        // handleAnswer,
        // handleCandidate,

        // hangUpAll,
        // handleHangUp,
        // onLogout,


    ]);





    return (
        <View style={isCallActive && styles.callVideoContainer}>

            {!isCallActive && (
                <View style={styles.root}>
                    <ScrollView
                        style={styles.scrollView}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={Platform.OS === 'web'}
                    >
                        <View style={styles.content}>

                            {/* direct call input field */}
                            <View style={styles.inputField}>
                                <TextInput
                                    label="Enter Friends ID"
                                    mode="outlined"
                                    style={styles.textInput}
                                    onChangeText={(text) => setCallToUsername(text)}
                                    value={callToUsername}
                                    error={!!error}
                                />
                                {error ? (
                                    <Text style={styles.errorText}>
                                        {error}
                                    </Text>
                                ) : null}
                                <Text style={styles.statusText} children={`SOCKET ACTIVE: ${isConnected ? 'TRUE' : 'FALSE'}, FRIEND ID: ${otherId || callToUsername}`} />
                                <Text style={[styles.statusText, { color: permissionsGranted ? '#4CAF50' : '#F44336', marginBottom: 10 }]} children={`PERMISSIONS: ${permissionsGranted ? 'GRANTED' : 'NOT GRANTED'}`} />
                                <View style={styles.buttonContainer}>
                                    <Button
                                        mode="contained"
                                        onPress={() => startCalling()}
                                        loading={calling}
                                        contentStyle={styles.btnContent}
                                        disabled={!isConnected || callToUsername === '' || isCallActive }
                                        style={[styles.button, styles.callButton]}
                                        children="Call" />
                                    <Button
                                        mode="contained"
                                        onPress={() => hangUpAll()}
                                        contentStyle={styles.btnContent}
                                        disabled={!isCallActive}
                                        style={[styles.button, styles.endCallButton]}
                                        children="End Call" />
                                </View>
                            </View>

                            
                            {/* available users containers */}
                            <View style={styles.availableUsersContainer}>
                                <Text style={styles.availableUsersText}>Available Users</Text>
                                {availableUsers.filter(user => user.name !== userId).length > 0 ? (
                                    <View style={styles.usersGrid}>
                                        {availableUsers
                                            .filter(user => user.name !== userId) // Don't show current user
                                            .map((userName, index) => (
                                                <TouchableOpacity
                                                    key={index}
                                                    onPress={() => startCalling(userName.name)}
                                                    disabled={!isConnected || isCallActive || calling || userName.inCall}
                                                    style={styles.gridCardContainer}
                                                >
                                                    <Card style={styles.userCard}>
                                                        <Card.Content style={styles.userCardContent}>
                                                            <Text style={styles.userName}>{userName.name}</Text>
                                                            <Button
                                                                mode="contained"
                                                                icon="phone"
                                                                onPress={() => startCalling(userName.name)}
                                                                disabled={!isConnected || isCallActive || calling || userName.inCall}
                                                                style={styles.callIcon}
                                                                compact
                                                            >
                                                                Direct Call
                                                            </Button>
                                                            <Button
                                                                mode="contained"
                                                                icon="phone"
                                                                onPress={() => startChannelCalling(userName.name)}
                                                                disabled={!isConnected || isCallActive || calling || userName.inCall}
                                                                style={styles.callIcon}
                                                                compact
                                                            >
                                                                Channel Call
                                                            </Button>
                                                        </Card.Content>
                                                    </Card>
                                                </TouchableOpacity>
                                            ))}
                                    </View>
                                ) : (
                                    <Text style={[styles.statusText, { textAlign: 'center' }]}>
                                        No other users available
                                    </Text>
                                )}
                            </View>

                            {/* channel input field */}
                            <View style={styles.inputField}>
                                <TextInput
                                    label="Direct Channel ID Join"
                                    mode="outlined"
                                    style={styles.textInput}
                                    onChangeText={(text) => setChannelToJoin(text)}
                                    value={channelToJoin}
                                    error={!!error}
                                />
                                <Text style={styles.statusText} children={`CURRENT CHANNEL ID: ${currentChannel?.id || 'None'}`} />
                                <View style={styles.buttonContainer}>
                                    <Button
                                        mode="contained"
                                        onPress={() => joinChannel(channelToJoinRef.current)}
                                        loading={calling}
                                        contentStyle={styles.btnContent}
                                        disabled={!isConnected || !channelToJoin || isCallActive || currentChannel?.id}
                                        style={[styles.button, styles.callButton]}
                                        children="Join Channel" />
                                    <Button
                                        mode="contained"
                                        onPress={() => requestNewChannel()}
                                        loading={calling}
                                        contentStyle={styles.btnContent}
                                        disabled={!isConnected || isCallActive || currentChannel?.id}
                                        style={[styles.button, styles.callButton]}
                                        children="Create Empty Channel" />
                                    <Button
                                        mode="contained"
                                        onPress={() => leaveChannel()}
                                        contentStyle={styles.btnContent}
                                        disabled={!currentChannel?.id}
                                        style={[styles.button, styles.endCallButton]}
                                        children="Leave Channel" />
                                </View>
                            </View>

                            {/* available channels containers */}
                            <View style={styles.availableUsersContainer}>
                                <Text style={styles.availableUsersText}>Available Channels</Text>
                                {availableChannels.length > 0 ? (
                                    <View style={styles.usersGrid}>
                                        {availableChannels
                                            //.filter(channel => !channel.users.includes(userId)) // Don't show channels containing current user
                                            .map((channel, index) => (
                                                <TouchableOpacity
                                                    key={index}
                                                    onPress={() => joinChannel(channel.id)}
                                                    disabled={!isConnected || isCallActive || calling || channel.users.some(user => user.name === userId)}
                                                    style={styles.gridCardContainer}
                                                >
                                                    <Card style={styles.userCard}>
                                                        <Card.Content style={styles.userCardContent}>
                                                            <Text style={styles.userName}>{channel.id}</Text>
                                                            <Text style={styles.userName}>Users: </Text>
                                                            <Text style={styles.userName}>{channel.users.map(user => user.name).join(', ')}</Text>
                                                            <Button
                                                                mode="contained"
                                                                icon="phone"
                                                                onPress={() => joinChannel(channel.id)}
                                                                disabled={!isConnected || isCallActive || calling || channel.users.some(user => user.name === userId)}
                                                                style={styles.callIcon}
                                                                compact
                                                            >
                                                                {channel.users.some(user => user.name === userId) ? 'In Channel' : 'Join Channel'}
                                                            </Button>
                                                        </Card.Content>
                                                    </Card>
                                                </TouchableOpacity>
                                            ))}
                                    </View>
                                ) : (
                                    <Text style={[styles.statusText, { textAlign: 'center' }]}>
                                        No active channels available
                                    </Text>
                                )}
                            </View>


                            <View style={styles.videoContainer}>
                                <View style={[styles.videos, styles.localVideos]}>
                                    <Text style={styles.videoLabel} children="Your Video" />
                                    {localVideoStream ? (
                                        <RTCView
                                            stream={localVideoStream}
                                            style={styles.localVideo}
                                            objectfit="cover"
                                            muted={true}
                                        />
                                    ) : (
                                        <View style={[styles.localVideo, styles.noVideoContainer]}>
                                            <Text style={styles.noVideoText} children="No local video stream" />
                                            <Text style={[styles.noVideoText, { fontSize: 12 }]} children={`Permissions: ${permissionsGranted ? 'Granted' : 'Not Granted'}`} />
                                        </View>
                                    )}
                                </View>


                                {Platform.OS === 'web' && (
                                    <View>
                                        <Text>Camera:</Text>
                                        <Picker
                                            selectedValue={selectedVideoDeviceId}
                                            onValueChange={(value) => {
                                                setSelectedVideoDeviceId(value);
                                            }}>
                                            {(videoDevices || []).map(device => (
                                                <Picker.Item key={device.deviceId} label={device.label || 'Camera'} value={device.deviceId} />
                                            ))}
                                        </Picker>
                                        <Text>Microphone:</Text>
                                        <Picker
                                            selectedValue={selectedAudioDeviceId}
                                            onValueChange={(value) => {
                                                setSelectedAudioDeviceId(value);
                                            }}>
                                            {(audioDevices || []).map(device => (
                                                <Picker.Item key={device.deviceId} label={device.label || 'Microphone'} value={device.deviceId} />
                                            ))}
                                        </Picker>
                                        <Button onPress={() => switchDevices(selectedAudioDeviceId, selectedVideoDeviceId)}>
                                            Switch Devices
                                        </Button>
                                    </View>
                                )}



                                <View style={[styles.videos, styles.remoteVideos]}>
                                    <Text style={styles.videoLabel} children="Friends Video" />
                                    {Object.values(remoteVideoStreams)[0] ? (
                                        <RTCView
                                            stream={Object.values(remoteVideoStreams)[0]}
                                            style={styles.remoteVideo}
                                            objectfit="cover"
                                        />
                                    ) : (
                                        <View style={[styles.remoteVideo, styles.noVideoContainer]}>
                                            <Text style={styles.noVideoText} children="No remote video stream" />
                                        </View>
                                    )}
                                </View>
                            </View>

                            {/* Web-specific content for better scrolling experience */}
                            {Platform.OS === 'web' && (
                                <View style={styles.webFooter}>
                                    <Text style={styles.footerText} children="WebRTC Video Call App" />
                                    <Text style={styles.footerSubtext} children="Built with React Native and Expo" />
                                </View>
                            )}
                            {Platform.OS !== 'web' && (
                                <View style={styles.webFooter}>
                                    <Text style={styles.footerText} children="WebRTC Video Call App" />
                                    <Text style={styles.footerSubtext} children="Built with React Native and Expo" />
                                </View>
                            )}
                        </View>
                    </ScrollView>

                    {/* incoming channel call modal */}
                    <Modal isVisible={incomingChannelCall && !isCallActive}>
                        <View style={styles.modalContent}>

                            <Icon
                                source="account-circle"
                                size={104}
                                color="#c4dcff"
                            />

                            <Text children={`${channelCallSender} is calling you`} />

                            <ActivityIndicator animating={true} color="#5166EC" size={50} style={styles.loadingIndicator} />

                            <View style={styles.callContainer}>
                                {/* <Button onPress={acceptCall} style={styles.finalCallButton} icon="phone" /> */}

                                <TouchableOpacity
                                    onPress={() => {
                                        acceptChannelCall();
                                    }}
                                    style={styles.finalAcceptCallButton}
                                >
                                    <Icon
                                        source="phone"
                                        size={54}
                                        color="#FFF"
                                    />
                                </TouchableOpacity>

                                {/* <Button onPress={handleHangUp} style={styles.finalHangupCallButton} icon="phone-hangup" /> */}

                                <TouchableOpacity
                                    onPress={() => rejectChannelCall()} style={styles.finalHangupCallButton}
                                >
                                    <Icon
                                        source="phone-hangup"
                                        size={54}
                                        color="#FFF"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {/* channel calling modal */}
                    <Modal isVisible={channelCalling && !isCallActive}>
                        <View style={styles.modalContentCall}>

                            <Icon
                                source="account-circle"
                                size={104}
                                color="#c4dcff"
                            />

                            <Text children={`Calling ${userToChannelCall}...`} />

                            <ActivityIndicator animating={true} color="#5166EC" size={50} style={styles.loadingIndicator} />

                            {/* <Button onPress={handleHangUp} style={styles.finalHangupCallButton} icon="phone-hangup" /> */}
                            <TouchableOpacity
                                onPress={() => rejectChannelCall(userToChannelCallRef.current)} style={styles.finalHangupCallButton}
                            >
                                <Icon
                                    source="phone-hangup"
                                    size={54}
                                    color="#FFF"
                                />
                            </TouchableOpacity>
                        </View>
                    </Modal>

                    {/* incoming direct call modal */}
                    <Modal isVisible={incomingCall && !isCallActive}>
                        <View style={styles.modalContent}>

                            <Icon
                                source="account-circle"
                                size={104}
                                color="#c4dcff"
                            />

                            <Text children={`${otherId} is calling you`} />

                            <ActivityIndicator animating={true} color="#5166EC" size={50} style={styles.loadingIndicator} />

                            <View style={styles.callContainer}>
                                {/* <Button onPress={acceptCall} style={styles.finalCallButton} icon="phone" /> */}

                                <TouchableOpacity
                                    onPress={() => {
                                        acceptDirectCall();
                                    }}
                                    style={styles.finalAcceptCallButton}
                                >
                                    <Icon
                                        source="phone"
                                        size={54}
                                        color="#FFF"
                                    />
                                </TouchableOpacity>

                                {/* <Button onPress={handleHangUp} style={styles.finalHangupCallButton} icon="phone-hangup" /> */}

                                <TouchableOpacity
                                    onPress={() => rejectDirectCall()} style={styles.finalHangupCallButton}
                                >
                                    <Icon
                                        source="phone-hangup"
                                        size={54}
                                        color="#FFF"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {/* direct calling modal */}
                    <Modal isVisible={calling}>
                        <View style={styles.modalContentCall}>

                            <Icon
                                source="account-circle"
                                size={104}
                                color="#c4dcff"
                            />

                            <Text children={`Calling ${otherId}...`} />

                            <ActivityIndicator animating={true} color="#5166EC" size={50} style={styles.loadingIndicator} />

                            {/* <Button onPress={handleHangUp} style={styles.finalHangupCallButton} icon="phone-hangup" /> */}
                            <TouchableOpacity
                                onPress={() => rejectDirectCall()} style={styles.finalHangupCallButton}
                            >
                                <Icon
                                    source="phone-hangup"
                                    size={54}
                                    color="#FFF"
                                />
                            </TouchableOpacity>
                        </View>
                    </Modal>
                </View>
            )}

            {isCallActive && (
                <View style={styles.callVideoContainer}>

                    {/* <Text style={{ color: '#FFF', fontSize: 20, marginBottom: 10 }} children={'Callers: ' + (otherCallNum + 1)} /> */}

                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                        <View style={[
                            styles.callVideos,
                            styles.callLocalVideos,
                            otherCallNum >= 2 ?
                                { width: highUserVideoWidth, height: highUserVideoHeight }
                                : { width: lowUserVideoWidth, height: lowUserVideoHeight }
                        ]}>

                            <View style={styles.callNameText}>
                                <Text style={styles.callVideoLabel} children={userId} />
                            </View>

                            <View
                                style={microphoneEnabled ? styles.callMicStatusUnmuted : styles.callMicStatusMuted}
                            >
                                {microphoneEnabled ? (
                                    <IconButton
                                        icon="microphone"
                                        size={22}
                                        color="#FFF"
                                        style={{ position: 'static' }}
                                    />
                                ) : (
                                    <IconButton
                                        icon="microphone-off"
                                        size={22}
                                        color="#FFF"
                                        style={{ position: 'static' }}
                                    />
                                )}
                            </View>

                            <View
                                style={cameraEnabled ? styles.callCameraStatusOn : styles.callCameraStatusOff}
                            >
                                {cameraEnabled ? (
                                    <IconButton
                                        icon="camera"
                                        size={22}
                                        color="#FFF"
                                        style={{ position: 'static' }}
                                    />
                                ) : (
                                    <IconButton
                                        icon="camera-off"
                                        size={22}
                                        color="#FFF"
                                        style={{ position: 'static' }}
                                    />
                                )}
                            </View>

                            {localVideoStream ? (
                                <RTCView
                                    stream={localVideoStream}
                                    style={styles.callLocalVideo}
                                    objectfit="cover"
                                    muted={true}
                                />
                            ) : (
                                <View style={[styles.callLocalVideo, styles.callNoVideoContainer]}>
                                    <Text style={styles.callNoVideoText} children="No local video stream" />
                                    <Text style={[styles.callNoVideoText, { fontSize: 12 }]} children={`Permissions: ${permissionsGranted ? 'Granted' : 'Not Granted'}`} />
                                </View>
                            )}

                        </View>

                        <View>

                        </View>

                        {/* <View style={[styles.callVideos, styles.callRemoteVideos]}>

                            <View style={styles.callNameText}>
                                <Text style={styles.callVideoLabel} children={otherId} />
                            </View>

                            {remoteStream ? (
                                <RTCView
                                    stream={remoteStream}
                                    style={styles.callRemoteVideo}
                                    objectfit="cover"
                                />
                            ) : (
                                <View style={[styles.callRemoteVideo, styles.callNoVideoContainer]}>
                                    <Text style={styles.callNoVideoText} children="No remote video stream" />
                                </View>
                            )}

                        </View> */}

                        {otherCallerStreams}

                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                        {/* Mute/Unmute Microphone */}
                        <Button
                            onPress={() => {
                                setMicrophoneEnabled(!microphoneEnabled);
                                // microphoneEnabledRef.current = !microphoneEnabled;

                                // if (isCallActive) {
                                //     const sender = yourConn.current?.getSenders().forEach(sender => {
                                //         if (sender.track != null && sender.track.kind == 'audio') {
                                //             sender.track.enabled = microphoneEnabledRef.current;
                                //             console.log(`Audio track checked here: ${sender.track.kind} (${sender.track.id})`);
                                //             console.log(sender.track);
                                //             console.log(remoteStreamRef.current.getAudioTracks());
                                //         }
                                //     });
                                // }
                            }}

                            style={microphoneEnabled ? styles.callMuteButtonUnmuted : styles.callMuteButtonMuted}
                        >
                            {microphoneEnabled ? (
                                <Icon
                                    source="microphone"
                                    size={30}
                                    style={{ padding: 20 }}
                                />
                            ) : (
                                <Icon
                                    source="microphone-off"
                                    size={30}
                                    style={{ padding: 20 }}
                                />
                            )
                            }

                            {/* <Text children="Microphone" /> */}
                        </Button>

                        {/* Mute/Unmute Camera */}
                        <Button
                            onPress={() => {
                                setCameraEnabled(!cameraEnabled);
                                // cameraEnabledRef.current = !cameraEnabled;

                                // if (isCallActive) {
                                //     const sender = yourConn.current?.getSenders().forEach(sender => {
                                //         if (sender.track != null && sender.track.kind == 'video') {
                                //             sender.track.enabled = cameraEnabledRef.current;
                                //             console.log(`Video track checked here: ${sender.track.kind} (${sender.track.id})`);
                                //         }
                                // });
                                // }
                            }}

                            style={cameraEnabled ? styles.callCameraButtonOn : styles.callCameraButtonOff}
                        >
                            {cameraEnabled ? (
                                <Icon
                                    source="video"
                                    size={30}
                                    style={{ padding: 20 }}
                                />
                            ) : (
                                <Icon
                                    source="video-off"
                                    size={30}
                                    style={{ padding: 20 }}
                                />
                            )}
                        </Button>

                        {/* Add to call modal */}
                        {currentChannel?.id ? (
                        <Button
                            style={styles.callAddContactsButton}
                            onPress={() => setAddCallModalVisible(true)}
                            isVisible={currentChannel?.id ? true : false}
                        >
                            <Icon
                                source="account-multiple-plus"
                                size={30}
                                style={{ padding: 20 }}
                            />
                        </Button>
                        ) : null}
                        {/* Hang Up */}
                        <Button
                            mode="contained"
                            onPress={() => {
                                // Alert.alert("Call Ended", "You have ended the call.");
                                // send({
                                //     type: 'hangUp',
                                //     sender: userIdRef.current,
                                //     receiver: connectedUserId.current,
                                // });
                                if (currentChannelRef.current?.id) { //since this is being used in logic and not to drive UI rendering, we can use the ref for latest value
                                    leaveChannel();
                                }
                                else {
                                    hangUpAll();
                                }
                                // navigation.goBack();
                            }}

                            style={styles.callHangupButton}
                        >
                            <Icon
                                source="phone-hangup"
                                size={30}
                                style={{ padding: 20 }}
                            />
                        </Button>

                    </View>

                    {/* <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                        <Button
                            mode="contained"
                            onPress={() => {
                                setOtherCallNum(otherCallNum - 1);
                            }}
                        >
                            <Text children="Remove -" />
                        </Button>

                        <Button
                            mode="contained"
                            onPress={() => {
                                setOtherCallNum(otherCallNum + 1);
                            }}
                        >
                            <Text children="Add +" />
                        </Button>
                    </View> */}

                    {/* Add Call Modal */}
                    <Modal isVisible={addCallModalVisible} onBackdropPress={() => setAddCallModalVisible(false)}>
                        <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 10 }}>
                            <Text style={{ fontWeight: 'bold', fontSize: 18, marginBottom: 10 }}>Add a Call</Text>
                            {usersAvailableToAdd.length === 0 ? (
                                <Text>No users available to add.</Text>
                            ) : (
                                usersAvailableToAdd.map(u => (
                                    <Button key={u.name} onPress={() => handleAddCall(u.name)} style={{ marginVertical: 5 }}>{u.name}</Button>
                                ))
                            )}
                            <Button onPress={() => setAddCallModalVisible(false)} style={{ marginTop: 10 }}>Cancel</Button>
                        </View>
                    </Modal>

                    {/* channel calling modal */}
                    <Modal isVisible={channelCalling && isCallActive}>
                        <View style={styles.modalContentCall}>

                            <Icon
                                source="account-circle"
                                size={104}
                                color="#c4dcff"
                            />

                            <Text children={`Calling ${userToChannelCall}...`} />

                            <ActivityIndicator animating={true} color="#5166EC" size={50} style={styles.loadingIndicator} />

                            {/* <Button onPress={handleHangUp} style={styles.finalHangupCallButton} icon="phone-hangup" /> */}
                            <TouchableOpacity
                                onPress={() => rejectChannelCall(userToChannelCallRef.current)} style={styles.finalHangupCallButton}
                            >
                                <Icon
                                    source="phone-hangup"
                                    size={54}
                                    color="#FFF"
                                />
                            </TouchableOpacity>
                        </View>
                    </Modal>


                </View>
            )}

        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        backgroundColor: '#fff',
        height: Platform.OS === 'web' ? '100vh' : '100%',
        padding: Platform.OS === 'web' ? 20 : 20,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: Platform.OS === 'web' ? 40 : 20,
    },
    content: {
        maxWidth: Platform.OS === 'web' ? 500 : '100%',
        alignSelf: Platform.OS === 'web' ? 'center' : 'stretch',
        width: '100%',
    },
    inputField: {
        marginBottom: Platform.OS === 'web' ? 30 : 20,
        flexDirection: 'column',
        width: '100%',
        maxWidth: Platform.OS === 'web' ? 400 : '100%',
        minWidth: Platform.OS === 'web' ? 100 : '100%',
        alignSelf: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: 'red',
        marginBottom: 10,
        textAlign: 'center',
    },
    videoContainer: {
        marginBottom: Platform.OS === 'web' ? 30 : 20,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
    },
    videos: {
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 12,
        backgroundColor: '#f8f9fa',
        borderWidth: 1,
        borderColor: '#e9ecef',
        margin: Platform.OS === 'web' ? 10 : 10,

        minHeight: Platform.OS === 'web' ? 100 : 50,
        maxHeight: Platform.OS === 'web' ? 500 : 300,
        minWidth: Platform.OS === 'web' ? 100 : 50,
        maxWidth: Platform.OS === 'web' ? '100%' : '100%',
    },
    localVideos: {
        //height: Platform.OS === 'web' ? 400 : 350,
        //minHeight: Platform.OS === 'web' ? 300 : 50,
        //marginBottom: Platform.OS === 'web' ? 20 : 15,
    },
    remoteVideos: {
        //height: Platform.OS === 'web' ? 400 : 350,
        //minHeight: Platform.OS === 'web' ? 300 : 50,
    },
    localVideo: {
        backgroundColor: '#f8f9fa',
        height: '100%',
        width: '100%',
    },
    remoteVideo: {
        backgroundColor: '#f8f9fa',
        height: '100%',
        width: '100%',
    },
    btnContent: {
        alignItems: 'center',
        justifyContent: 'center',
        height: Platform.OS === 'web' ? 50 : 60,
        minWidth: Platform.OS === 'web' ? 100 : '100%',
        maxWidth: Platform.OS === 'web' ? 500 : '100%',
    },
    modalContent: {
        maxWidth: Platform.OS === 'web' ? 400 : '100%',
        backgroundColor: '#00132e',
        padding: 32,
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 4,
        borderColor: 'rgba(0, 0, 0, 0.1)',
    },
    modalContentCall: {
        maxWidth: Platform.OS === 'web' ? 400 : '100%',
        backgroundColor: '#00132e',
        paddingVertical: 32,
        paddingHorizontal: 80,
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 4,
        borderColor: 'rgba(0, 0, 0, 0.1)',
    },
    statusText: {
        marginBottom: 8,
        fontSize: Platform.OS === 'web' ? 14 : 12,
        color: '#666',
    },
    button: {
        marginBottom: 10,
        borderRadius: 8,
    },
    endCallButton: {
        backgroundColor: '#dc3545',
        flex: 1,
    },
    videoLabel: {
        margin: 8,
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    noVideoContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
    },
    noVideoText: {
        color: '#666',
        fontSize: 14,
        textAlign: 'center',
    },
    webFooter: {
        marginTop: 40,
        marginBottom: 40,
        padding: 30,
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e9ecef',
        alignItems: 'center',
    },
    footerText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
        color: '#333',
    },
    footerSubtext: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
    },
    callButton: {
        flex: 1,
        marginRight: 10,
    },
    textInput: {
        marginBottom: 10,
        width: '100%',
        flex: 1,
    },
    availableUsersContainer: {
        marginBottom: Platform.OS === 'web' ? 30 : 20,
        width: '100%',
        alignItems: 'center',
        alignSelf: 'center',
        justifyContent: 'center',
    },
    availableUsersText: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        textAlign: 'center',
        color: '#333',
    },
    userCard: {
        marginBottom: 10,
        //marginHorizontal: 10,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        height: 120,
        //maxWidth: 120,
        backgroundColor: '#FFFDE7',
    },
    userCardContent: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        height: '100%',
    },
    userName: {
        fontSize: 14,
        fontWeight: '500',
        color: '#333',
        textAlign: 'center',
        marginBottom: 8,
    },
    callIcon: {
        marginTop: 4,
    },
    usersGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        //width: '100%',
        //maxWidth: Platform.OS === 'web' ? 600 : '100%',
        alignSelf: 'center',
    },
    gridCardContainer: {
        width: 120,
        marginBottom: 10,
        marginHorizontal: 5,
    },
    callContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 10,
    },
    finalAcceptCallButton: {
        backgroundColor: "#5166EC",
        padding: 10,
        borderRadius: 50,
        marginRight: 10,
        marginLeft: 10,
    },
    finalHangupCallButton: {
        backgroundColor: "#F44336",
        padding: 10,
        borderRadius: 50,
        marginRight: 10,
        marginLeft: 10,
    },
    loadingIndicator: {
        marginTop: 20,
        marginBottom: 20,
    },





    callVideoContainer: {
        flex: 1,
        padding: 10,
        backgroundColor: '#222',
        justifyContent: 'center',
        alignItems: 'center',
    },
    callVideos: {
        // width: '100%',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 12,
        // backgroundColor: '#f8f9fa',
        // borderWidth: 1,
        // borderColor: '#e9ecef',
        margin: 15,

        // width: highUserVideoWidth,
        // height: highUserVideoHeight,

        // minHeight: Platform.OS === 'web' ? 100 : 50,
        // maxHeight: Platform.OS === 'web' ? 500 : 300,
        // minWidth: Platform.OS === 'web' ? 100 : 50,
        // maxWidth: Platform.OS === 'web' ? '100%' : '100%',
    },
    callLocalVideos: {
        position: 'relative',
        // height: Platform.OS === 'web' ? 400 : 350,
        // minHeight: Platform.OS === 'web' ? 300 : 50,
        marginBottom: Platform.OS === 'web' ? 20 : 15,
        // width: highUserVideoWidth,
        // height: highUserVideoHeight,
    },
    callRemoteVideos: {
        position: 'relative',
        // minHeight: Platform.OS === 'web' ? 300 : 50,
        marginBottom: Platform.OS === 'web' ? 20 : 15,
        // width: highUserVideoWidth,
        // height: highUserVideoHeight,
    },
    callLocalVideo: {
        // backgroundColor: '#f8f9fa',
        height: '100%',
        width: '100%',
        borderRadius: 12,
    },
    callRemoteVideo: {
        // backgroundColor: '#f8f9fa',
        height: '100%',
        width: '100%',
        borderRadius: 12,
    },
    callVideoLabel: {
        margin: 8,
        fontSize: 16,
        fontWeight: '600',
        color: '#FFF',
    },
    callNameText: {
        position: 'absolute',
        top: 10,
        left: 10,
        zIndex: 1,
        backgroundColor: '#5166EC',
        padding: 4,
        borderRadius: 8,
        opacity: 0.8,
    },
    callMicStatusUnmuted: {
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 1,
        backgroundColor: '#525252ff',
        padding: 4,
        borderRadius: 8,
        opacity: 0.8,
    },
    callMicStatusMuted: {
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 1,
        backgroundColor: '#FF3B30',
        padding: 4,
        borderRadius: 8,
        opacity: 1,
    },

    callCameraStatusOn: {
        position: 'absolute',
        top: 10,
        right: 75,
        zIndex: 1,
        backgroundColor: '#525252ff',
        padding: 4,
        borderRadius: 8,
        opacity: 0.8,
    },

    callCameraStatusOff: {
        position: 'absolute',
        top: 10,
        right: 75,
        zIndex: 1,
        backgroundColor: '#FF3B30',
        padding: 4,
        borderRadius: 8,
        opacity: 1,
    },

    callNoVideoContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
    },
    callNoVideoText: {
        color: '#888',
    },

    callMuteButtonUnmuted: {
        backgroundColor: '#525252ff',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 10,
    },

    callMuteButtonMuted: {
        backgroundColor: '#FF3B30',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 10,
    },

    callCameraButtonOn: {
        backgroundColor: '#525252ff',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 5,
    },

    callCameraButtonOff: {
        backgroundColor: '#FF3B30',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 5,
    },

    callHangupButton: {
        backgroundColor: '#FF3B30',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 10,
    },

    callAddContactsButton: {
        backgroundColor: '#5166EC',
        borderRadius: 100,
        // padding: 10,
        marginHorizontal: 10,
    },
}); 