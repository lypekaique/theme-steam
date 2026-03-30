// friends-status.js — Injected into the Friends window
// Listens for status change requests from the library sidebar via BroadcastChannel
(function() {
    const LOG = (...args) => console.log('[FriendsStatus]', ...args);

    LOG('Script loaded! Window title:', document.title);
    LOG('SteamClient available:', typeof SteamClient !== 'undefined');
    LOG('g_FriendsUIApp available:', !!window.g_FriendsUIApp);

    // BroadcastChannel for cross-window communication
    const channel = new BroadcastChannel('steam-skin-status');

    async function setPersonaState(stateId) {
        // Method 1: SteamClient.User.SetPersonaState (primary — from user's Millennium example)
        try {
            if (window.SteamClient?.User?.SetPersonaState) {
                await window.SteamClient.User.SetPersonaState(stateId);
                LOG('SUCCESS via SteamClient.User.SetPersonaState:', stateId);
                channel.postMessage({ type: 'personaStateChanged', state: stateId });
                return true;
            }
        } catch(e) { LOG('SteamClient.User.SetPersonaState failed:', e); }

        // Method 2: g_FriendsUIApp.FriendStore.SetUserPersonaState (fallback)
        try {
            if (window.g_FriendsUIApp?.FriendStore?.SetUserPersonaState) {
                window.g_FriendsUIApp.FriendStore.SetUserPersonaState(stateId);
                LOG('SUCCESS via g_FriendsUIApp.FriendStore.SetUserPersonaState:', stateId);
                channel.postMessage({ type: 'personaStateChanged', state: stateId });
                return true;
            }
        } catch(e) { LOG('g_FriendsUIApp fallback failed:', e); }

        LOG('FAILED: No API found to set persona state.');
        LOG('SteamClient keys:', typeof SteamClient !== 'undefined' ? Object.keys(SteamClient).join(', ') : 'N/A');
        LOG('g_FriendsUIApp:', !!window.g_FriendsUIApp);
        return false;
    }

    channel.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'setPersonaState') {
            LOG('Received setPersonaState request:', e.data.state);
            setPersonaState(e.data.state);
        }
    });

    // Broadcast current state periodically so library can read it
    function broadcastCurrentState() {
        try {
            if (window.g_FriendsUIApp?.FriendStore) {
                const store = window.g_FriendsUIApp.FriendStore;
                let state = -1;
                if (store.m_ePersonaState !== undefined) state = store.m_ePersonaState;
                else if (typeof store.GetPersonaState === 'function') state = store.GetPersonaState();
                else if (store.ePersonaState !== undefined) state = store.ePersonaState;

                if (state >= 0) {
                    channel.postMessage({ type: 'currentPersonaState', state: state });
                }
            }
        } catch(e) {}
    }

    setInterval(broadcastCurrentState, 5000);
    setTimeout(broadcastCurrentState, 2000);

    LOG('Initialized — listening for status change requests on BroadcastChannel');
})();
