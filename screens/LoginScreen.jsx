// Shahmir Khan June 23, 2025
// Github: https://github.com/shahmir-k
// LinkedIn: https://www.linkedin.com/in/shahmir-k

import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useWebSocketStore } from '../store/webSocketStore';

// Get environment variables from Expo config
const SIGNALING_SERVER_URL = Constants.expoConfig?.extra?.SIGNALING_SERVER_URL;
//const SIGNALING_SERVER_URL = process.env.SIGNALING_SERVER_URL || 'ws://192.168.1.107:9090/signal';

export default function LoginScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Zustand store
  const userId = useWebSocketStore((state) => state.userId);
  const setUserId = useWebSocketStore((state) => state.setUserId);
  const connect = useWebSocketStore((state) => state.connect);
  const disconnect = useWebSocketStore((state) => state.disconnect);

  const onLogin = async () => {
    if (!userId.trim()) {
      setError('Please enter a user ID');
      return;
    }

    setLoading(true);
    setError('');

    console.log('SIGNALING_SERVER_URL:', SIGNALING_SERVER_URL);

    let didRespond = false;

    // Handler for login response
    const handleLoginResponse = (event) => {
      console.log('📨 Received login response:', event);
      setError('test');
      didRespond = true;
      
      const data = JSON.parse(event.data);
      console.log('📨 Received login response:', data);

      if (data.type === 'join') {
        if (data.data && data.data.result === true) {
          AsyncStorage.setItem('userId', userId).then(() => {
            setLoading(false);
            navigation.navigate('CallSetup');
          });
        } else {
          setError('User ID already taken. Please choose another one.');
          setLoading(false);
          disconnect();
        }
      }
    };

    // Use Zustand to connect and set up the handler
    connect(SIGNALING_SERVER_URL, handleLoginResponse, userId, setError, setLoading);

    // Add a timeout to handle server not responding (browser quirk fallback)
    setTimeout(() => {
      if (!didRespond) {
        setError('Server connection timed out. Please try again.');
        setLoading(false);
        disconnect();
      }
    }, 15000); // 15 seconds
  };

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.heading}>
          React-Native WebRTC Video Chat{"\n\n"}Enter your ID
        </Text>
        <TextInput
          label="Your ID"
          placeholder="Enter your user ID"
          autoFocus={true}
          onChangeText={setUserId}
          mode="outlined"
          style={styles.input}
          value={userId}
          error={!!error}
          onSubmitEditing={onLogin}
        />

        {error ? (
          <Text style={styles.errorText}>
            {error}
          </Text>
        ) : null}

        <Button
          mode="contained"
          onPress={onLogin}
          loading={loading}
          style={styles.btn}
          contentStyle={styles.btnContent}
          disabled={!userId || userId.length === 0 || loading}
        >
          {loading ? "Connecting..." : "Login"}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#fff',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: 20,
    justifyContent: 'center',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 400 : '100%',
    alignSelf: 'center',
  },
  heading: {
    fontSize: 18,
    marginBottom: 10,
    fontWeight: '600',
    textAlign: 'center',
    color: 'black',
  },
  input: {
    height: 60,
    marginBottom: 20,
  },
  btn: {
    height: 60,
    alignItems: 'stretch',
    justifyContent: 'center',
    fontSize: 18,
  },
  btnContent: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },
}); 