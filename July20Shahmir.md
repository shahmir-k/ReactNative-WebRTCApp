Shahmir Khan

July 20th, 2025


# Zustand WebSocket Store for login screen

For zustand to handle the websocket connections instead of saving the websocket globally, I have to begin by changing all the back in LoginScreen

I first removed all of our commented out webrtc functions in callscreen to make it more readable

I then removed the websocket code in LoginScreen. Created webSocketStore.js based on BenchPress2000's code

I then edited the websocketstore to also save the userID along with the socket




I then changed the connect function to take in the functions setLoading and setError as inputs

So that it could change the loginScreen error and loading states