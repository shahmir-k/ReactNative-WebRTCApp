import { useRef, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { useWebSocketStore } from '../store/webSocketStore';

import { useWebRTC } from './useWebRTC';

export const useCaller = () => {

    // WebSocket managed by Zustand
    const {
        send,
        disconnect,
        connect,
        isConnected,
        setOnMessage,
        socket,
        userId,
        permissionsGranted,
    } = useWebSocketStore();

    // WebRTC managed by useWebRTC
    const {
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

        stopAndCleanupStream,
    } = useWebRTC();

    // Error message from calling, used to display error messages to the user in the call screen
    const [error, setError] = useState('');

    //CHANNEL CALL VARIABLES------------------------------------------------

    // Current channel object
    const [currentChannel, setCurrentChannel] = useState(null);
    const currentChannelRef = useRef(currentChannel);
    useEffect(() => { currentChannelRef.current = currentChannel; }, [currentChannel]);

    // Available users and channels, used to display the available users and channels in the call screen
    const [availableUsers, setAvailableUsers] = useState([]);
    const availableUsersRef = useRef(availableUsers);
    useEffect(() => { availableUsersRef.current = availableUsers; }, [availableUsers]);

    const [availableChannels, setAvailableChannels] = useState([]);
    const availableChannelsRef = useRef(availableChannels);
    useEffect(() => { availableChannelsRef.current = availableChannels; }, [availableChannels]);


    //DIRECT CALL VARIABLES------------------------------------------------

    // Has the call been accepted? used for both direct and channel calls
    //const [callAccepted, setCallAccepted] = useState(false);
    //const callAcceptedRef = useRef(callAccepted);

    //other persons ID for direct call
    // used to check if the WebRTC call offer is from the correct caller
    // As well as rendering the other persons ID in the front end
    const [otherId, setOtherId] = useState('');

    //call to username for direct call, used when typing into the user ID input field for the front end
    const [callToUsername, setCallToUsername] = useState('');
    
    // Is the user calling? This is used to signal the frontend to show the calling modal
    const [calling, setCalling] = useState(false);

    // Is the user being called? This is used to signal the frontend to show the incoming call modal
    const [incomingCall, setIncomingCall] = useState(false);


    // CHANNEL CALL VARIABLES------------------------------------------------

    // caller variables

    const [channelCalling, setChannelCalling] = useState(false);
    const channelCallingRef = useRef(channelCalling);
    useEffect(() => { channelCallingRef.current = channelCalling; }, [channelCalling]);

    const [userToChannelCall, setUserToChannelCall] = useState('');
    const userToChannelCallRef = useRef(userToChannelCall);
    useEffect(() => { userToChannelCallRef.current = userToChannelCall; }, [userToChannelCall]);

    const [callAccepted, setCallAccepted] = useState(false);
    const callAcceptedRef = useRef(callAccepted);
    useEffect(() => { callAcceptedRef.current = callAccepted; }, [callAccepted]);

    // callee variables
    const [incomingChannelCall, setIncomingChannelCall] = useState(false);
    const incomingChannelCallRef = useRef(incomingChannelCall);
    useEffect(() => { incomingChannelCallRef.current = incomingChannelCall; }, [incomingChannelCall]);

    const [channelCallSender, setChannelCallSender] = useState('');
    const channelCallSenderRef = useRef(channelCallSender);
    useEffect(() => { channelCallSenderRef.current = channelCallSender; }, [channelCallSender]);

    const [channelToJoin, setChannelToJoin] = useState('');
    const channelToJoinRef = useRef(channelToJoin);
    useEffect(() => { channelToJoinRef.current = channelToJoin; }, [channelToJoin]);



    const handleUpdateChannel = (data) => {
        console.log('👥 Received channel update message');
        console.log('data: ', data);
        setCurrentChannel({
            id: data.id,
            users: data.users,
            lastActiveTime: data.lastActiveTime,
        });
        currentChannelRef.current = {
            id: data.id,
            users: data.users,
            lastActiveTime: data.lastActiveTime,
        };
    }

    const fetchAvailableUsers = () => {
        if (isConnected) {
            send({
                type: 'activeUsers',
                sender: userId,
            });
        }
    };

    const fetchAvailableChannels = () => {
        if (isConnected) {
            send({
                type: 'activeChannels',
                sender: userId,
            });
        }
        else {
            setError('WebSocket is not active');
        }
    };

    const fetchChannelUpdate = () => {
        if (isConnected) {
            send({
                type: 'channelUpdate',
                sender: userId,
            });
        }
        else {
            setError('WebSocket is not active');
        }
    }


    const requestNewChannel = () => {
        // Request a new channel from the server and automatically join it
        // The server will internally send a joinChannel request to itself on our behalf
        if (isConnected) {
            setError('');
            send({
                type: 'requestNewChannel',
                sender: userId,
            });
        }
        else {
            setError('WebSocket is not active');
        }
    };

    const joinChannel = (channelId) => {
        if (isConnected) {
            console.log('Joining channel:', channelId);
            send({
                type: 'joinChannel',
                sender: userId,
                data: channelId,
            });
        }
        else {
            setError('WebSocket is not active');
        }
    };

    const handleJoinChannel = (data) => {
        const joinedSuccessfully = data.result;
        if (joinedSuccessfully) {
            console.log('Joined channel:', data.channel.id);

            setCurrentChannel({
                id: data.channel.id,
            });
            currentChannelRef.current = {
                id: data.channel.id,
            };

            console.log('checking if we were calling someone');
            if (channelCallingRef.current) { //if we joined the channel because we were calling someone
                console.log('sending channel call request');
                sendChannelCallRequest();
            }
        }
        else {
            console.log('Failed to join channel:', data.channel.id);
            setError('Failed to join channel');
            setChannelCalling(false); //reset channel calling state in case we were calling someone
        }
    };



    const startChannelCalling = (user = callToUsername) => {

        // This function is for when we are starting a channel call with only one other person
        // Adding more people to the channel is done with the sendChannelCallRequest function

        user = (user || '').toString().trim();
        console.log('user: ', user);

        setUserToChannelCall(user);

        // Some of these checks are redundant, should be improved in the future
        if(user === '') {
            setError('Please enter a valid user ID');
            return;
        }
        if(user === userId) {
            setError('You cannot send a channel call to yourself');
            return;
        }
        if (isCallActive) {
            setError('You are already in a call');
            return;
        }
        if (currentChannelRef.current?.id) {
            setError('You are already in a channel, please leave the channel before calling another user');
            return;
        }
        if (calling || channelCallingRef.current) {
            setError('You are already calling another user');
            return;
        }
        if(Object.values(peers).some(call => call.userId === user)) {
            setError('You are already in a call with this user');
            return;
        }
        if(!isConnected) {
            setError('WebSocket is not active');
            return;
        }

        setError(''); //reset error message


        // const granted = await checkPermissionsAndInitVideo();
        if (permissionsGranted) {
            requestNewChannel();
            //if the server returns a joinChannel message with result true, then send the call offer
            // else return and set error message
            setChannelCalling(true);

            
        }
        else {
            setError('Permissions not granted, please grant permissions and try again');
            if (Platform.OS === 'web') {
                // Put popup here pointing to top of browser where permissions can be granted 
            }
        }

        return;
    }

    const sendChannelCallRequest = (user = userToChannelCallRef.current) => {
        // Send a channel call request to another user
        if (isConnected) {
            console.log('Sending channel call request to:', user);
            setChannelCalling(true);
            setUserToChannelCall(user);

            console.log('currentChannelRef.current?.id: ', currentChannelRef.current?.id);
            console.log('currentChannel: ', currentChannel);

            send({
                type: 'channelCall',
                sender: userId,
                receiver: user,
                data: currentChannelRef.current?.id,
            });


            // Set up connection timeout to handle cases where the remote user doesn't respond
            // This prevents the call from hanging indefinitely
            const connectionTimeout = setTimeout(() => {
                if (callAccepted === false && channelCallingRef.current === true) {
                    rejectChannelCall(user);
                    console.log('⏰ Connection timeout - no response received');
                    setError('Channel call timeout - no response from user');
                    setChannelCalling(false);
                    hangUpAll();
                }
            }, 30000); // 30 second timeout

            // Clear timeout when call becomes active to prevent false timeouts
            const checkCallActive = setInterval(() => {
                if (callAccepted === true || channelCallingRef.current === false) {
                    clearTimeout(connectionTimeout);
                    clearInterval(checkCallActive);
                    setCallAccepted(false);
                }
            }, 1000);

            // Clean up interval after 35 seconds to prevent memory leaks
            setTimeout(() => {
                clearInterval(checkCallActive);
            }, 35000);
        }
        else {
            console.log('WebSocket is not active, could not send channel call request to:', user);
            setChannelCalling(false);
            setError('WebSocket is not active');
        }
    };

    const handleChannelCallRequest = (data) => {
        console.log('📞 Received channel call request from:', data.sender);
        if (incomingChannelCallRef.current === false) {
            console.log('setting incomingChannelCall to true')
            setChannelCallSender(data.sender);
            setChannelToJoin(data.data);
            setIncomingChannelCall(true);
        }
        else {
            console.log('Already being called, rejecting channel call from:', data.sender);
            rejectChannelCall(data.sender);
        }
        
    }



    const acceptChannelCall = (caller = channelCallSenderRef.current) => {
        console.log('Accepting channel call from:', caller);

        setError('');

        if (isConnected) {
            send({
                type: 'acceptChannelCall',
                sender: userId,
                receiver: caller,
            });
            joinChannel(channelToJoinRef.current);
        }
        else {
            setError('WebSocket is not active');
        }
        setIncomingChannelCall(false);
        setChannelCallSender('');
        setChannelToJoin('');
    }

    const handleAcceptChannelCall = (sender) => {
        if (sender === userToChannelCallRef.current) {
            console.log('📞 Received channel call accepted message from:', sender);
            setChannelCalling(false);
            setUserToChannelCall('');
            
            setError('');
            setCallAccepted(true);
        }
        else {
            console.log('acceptChannelCall: msg not from the correct caller');
        }
    }



    const rejectChannelCall = (caller = channelCallSenderRef.current) => {
        console.log('Rejecting channel call from:', caller);
        
        setError(''); //reset error message

        if (isConnected) {
            send({
                type: 'cancelChannelCall',
                sender: userId,
                receiver: caller,
            });
        }
        else {
            setError('WebSocket is not active');
        }
        
        //reset variables for when caller cancels the call
        setChannelCalling(false);
        setUserToChannelCall('');



        //reset variables for when callee cancels the call
        setIncomingChannelCall(false);
        setChannelCallSender('');
        setChannelToJoin('');

        if (!isCallActive && currentChannelRef.current?.id) {
            leaveChannel();
        }
    }
    
    const handleRejectChannelCall = (sender) => {
        if (sender === userToChannelCallRef.current || sender === channelCallSenderRef.current) {
            console.log('📞 Received channel call rejected message from:', sender);

            //reset variables for when caller rejects the call
            setChannelCalling(false);
            setUserToChannelCall('');

            //reset variables for when callee rejects the call
            setIncomingChannelCall(false);
            setChannelCallSender('');
            setChannelToJoin('');
            
            setError('');

            if (!isCallActive && currentChannelRef.current?.id) {
                leaveChannel();
            }
        }
        else {
            console.log('rejectChannelCall: msg not from the correct caller');
        }
    }



    const handleAddPeer = (data) => {
        console.log('👥 Received instruction to add peer:', data.peer.name);

        if (data.shouldOffer) {
            sendCallOffer(data.peer.name);
        }
        
    };

    const handleRemovePeer = (senderId) => {
        console.log('👥 Received channel hang up message from:', senderId);
        handleHangUp(senderId);
    };



    const handleMuteMic = (data) => {
        if (Object.values(peers).some(call => call.userId === data.sender) && (data.data === true || data.data === false)) {
            setPeerMicMuted(data.sender, data.data);
        }
    }

    const handleMuteCam = (data) => {
        if (Object.values(peers).some(call => call.userId === data.sender) && (data.data === true || data.data === false)) {
            setPeerCamMuted(data.sender, data.data);
        }
    }



    const leaveChannel = () => {
        if (isConnected) {
            send({
                type: 'hangUpChannel',
                sender: userId,
            });
        }
        setCurrentChannel(null);
        currentChannelRef.current = null;
    };

    const handleChannelClosed = (channelId) => {
        if (channelId === currentChannelRef.current?.id) {
            console.log('🛌😴 Channel closed by server, leaving channel');
            leaveChannel();
        }
    }






    const startCalling = async (user = callToUsername) => {
        //if (!permissionsGrantedRef.current) {
        //  Alert.alert('Permissions Required', 'Camera and microphone permissions are required to make calls');
        //  return;
        //}
        user = (user || '').toString().trim();
        console.log('user: ', user);
        if(user === '') {
            setError('Please enter a valid user ID');
            return;
        }
        if(user === userId) {
            setError('You cannot call yourself');
            return;
        }
        if (calling) {
            setError('You are already calling another user');
            return;
        }
        if(Object.values(peers).some(call => call.userId === user)) {
            setError('You are already in a call with this user');
            return;
        }
        if(!isConnected) {
            setError('WebSocket is not active');
            return;
        }

        setError('');


        // const granted = await checkPermissionsAndInitVideo();
        if (permissionsGranted) {
            setCalling(true);
            setOtherId(user);
            console.log('Calling to', user);
            send({
                type: 'call',
                sender: userId,
                receiver: user,
            });
            //sendCallOffer(user);

            // Set up connection timeout to handle cases where the remote user doesn't respond
            // This prevents the call from hanging indefinitely
            const connectionTimeout = setTimeout(() => {
                if (callAccepted === false && calling === true) {
                    rejectDirectCall(user);
                    console.log('⏰ Connection timeout - no response received');
                    setError('Call timeout - no response from user');
                    setCalling(false);
                    handleHangUp();
                }
            }, 30000); // 30 second timeout

            // Clear timeout when call becomes active to prevent false timeouts
            const checkCallActive = setInterval(() => {
                if (callAccepted === true || calling === false) {
                    clearTimeout(connectionTimeout);
                    clearInterval(checkCallActive);
                    setCallAccepted(false);
                }
            }, 1000);

            // Clean up interval after 35 seconds to prevent memory leaks
            setTimeout(() => {
                clearInterval(checkCallActive);
            }, 35000);

        }

        return;

    };

    const handleDirectCallRequest = async (request, name) => {
        console.log(name + ' is calling you.');
        if (!isCallActive && incomingCall === false) {
            setIncomingCall(true);
            setOtherId(name);
        }
    };



    const acceptDirectCall = async (caller = otherId) => {
        console.log('Accepting direct call from', caller);
        
        setIncomingCall(false);
        
        setCallAccepted(true);
        callAcceptedRef.current = true;
        
        setOtherId(caller);

        send({
            type: 'acceptCall',
            sender: userId,
            receiver: caller,
        });
        
    };
    
    const handleDirectCallAccepted = async (name) => {
        if (!isCallActive && name === otherId) {
            console.log(name + ' has accepted your call.');
            setCalling(false);
            
            setCallAccepted(true);
            callAcceptedRef.current = true;

            sendCallOffer(name);
        }
        else {
            console.log('Call already active or msg not from the correct caller');
        }
    };



    const rejectDirectCall = async (caller = otherId) => {
        console.log('Rejecting direct call from', caller);
        
        setCalling(false);
        setIncomingCall(false);
        
        setCallAccepted(false);
        callAcceptedRef.current = false;
        
        setOtherId('');

        if (isConnected) {
            send({
                type: 'cancelCall',
                sender: userId,
                receiver: caller,
            });
        }
        else {
            setError('WebSocket is not active');
        }
    };
    
    const handleDirectCallRejected = async (callee) => {
        if (!isCallActive && callee === otherId) {
            console.log('Call rejected by', callee);
            
            setCalling(false); //reset caller
            setIncomingCall(false); //reset callee

            setCallAccepted(false);
            callAcceptedRef.current = false;
            
            setOtherId('');

        }
        else {
            console.log('Call already active or msg not from the correct caller');
        }
    };

    

    const sendCallOffer = (receiverId) => {
        startCreatingOffer(receiverId);
    };

    const handleOffer = async (offer, name) => {
        if (name === otherId || currentChannelRef.current.users.some(user => user.name === name)) { //if offer is from otherId or a user in the current channel
            console.log('Received offer from', name);
            startAcceptingOfferCreatingAnswer(offer, name);
        }
        else {
            console.log('Received offer from', name, 'but not from the correct caller');
        }
    };

    const handleAnswer = (answer, senderId) => {
        if (senderId === otherId || currentChannelRef.current.users.some(user => user.name === senderId)) { //if answer is from otherId or a user in the current channel
            console.log('Received answer from', senderId);
            startAcceptingAnswer(answer, senderId);
        }
        else {
            console.log('Received answer from', senderId, 'but not from the correct caller');
        }

    };

    const handleCandidate = (candidate, senderId) => {
        setCalling(false);

        addIceCandidate(candidate, senderId);
        
        
    };



    



    const hangUpAll = () => {
        console.log('hangUpAll peers', peers);
        //Hang up all peer connections
        for (const call of Object.values(peers)) {
            handleHangUp(call.userId);
        }
        setCurrentChannel(null);
        currentChannelRef.current = null;
        //If in calling or incoming call state, also hang up the call
        if (calling || incomingCall) {
            handleHangUp();
        }
        console.log('Re-enabling microphone and camera');
        setMicrophoneEnabled(true);
        setCameraEnabled(true);

        console.log('peers after hanging up', peers);
    }

    const handleHangUp = (senderId = '') => {
        // This function works for both direct calls and channel calls
        // As well as rejecting direct call requests


        console.log('peers', peers);
        console.log('senderId', senderId);

        // if senderId is a string and is in the peers object, end the call with that user
        if (senderId && typeof senderId === 'string' && Object.values(peers).some(call => call.userId === senderId)) {
            console.log('📞 handleHangUp called - sending hangUp message', { sender: userId, receiver: senderId });
            
            // send hangUp message to the signaling server for direct calls
            if (isConnected) {
                send({
                    type: 'hangUp',
                    sender: userId,
                    receiver: senderId
                });
            }
            else {
                setError('WebSocket is not active');
            }

            if (Object.values(peers).length <= 1) {
                console.log('Re-enabling microphone and camera');
                setMicrophoneEnabled(true);
                setCameraEnabled(true);
            }

            // remove the peer from the peers object
            removePeer(senderId);

            // reset direct call variables
            setCalling(false);
            setIncomingCall(false);

            setCallAccepted(false);
            callAcceptedRef.current = false;
            
            setOtherId('');


            //remove the user from the channel users array
            //if (channelUsersRef.current.includes(senderId)) {
            //    setChannelUsers(channelUsers => channelUsers.filter(user => user !== senderId));
            //}
            
        }

        if (calling) {
            if (isConnected) {
                send({
                    type: 'hangUp',
                    sender: userId,
                    receiver: otherId
                });
            }
            else {
                setError('WebSocket is not active');
            }
            setOtherId('');
            setCalling(false);
        } 
        if (incomingCall) {
            if (isConnected) {
                send({
                    type: 'hangUp',
                    sender: userId,
                    receiver: otherId
                });
            }
            else {
                setError('WebSocket is not active');
            }
            setIncomingCall(false);
            
        }
        // else if ((calling || incomingCall) && typeof otherId !== 'string') {
        //     console.error('handleHangUp: otherId is not a string:', otherId);
        // }
    };



    return {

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


        // Data Channels
        dataChannels,
        dataChannelMessages,
        sendDataChannelMessage,
        clearDataChannelMessages,
        getDataChannelStatus,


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






    }
}