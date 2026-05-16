import { useEffect, useState } from 'react';
import VoipPushNotification from 'react-native-voip-push-notification';

export const useVoipToken = (timeoutMs = 15_000) => {
  const [token, setToken] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        setError(new Error('VOIP token registration timed out'));
      }
    }, timeoutMs);

    const cleanup = () => {
      clearTimeout(timeoutId);
      VoipPushNotification.removeEventListener('register', handleRegister);
      VoipPushNotification.removeEventListener(
        'didLoadWithEvents',
        handleDidLoadWithEvents
      );
    };

    const handleRegister = (t) => {
      if (!settled) {
        settled = true;
        cleanup();
        setToken(t);
      }
    };

    const handleDidLoadWithEvents = (
      events
    ) => {
      if (!Array.isArray(events)) return;
      events.forEach(({ name, data }) => {
        if (
          name ===
          VoipPushNotification.RNVoipPushRemoteNotificationsRegisteredEvent
        ) {
          handleRegister(data);
        }
      });
    };

    VoipPushNotification.addEventListener('register', handleRegister);
    // VoipPushNotification.addEventListener('notification', payload => {
    //   console.log('[VoIP] Notification:', payload);
    
    //   // You can trigger a custom call screen, etc here if needed
    //   // NOTE: CallKeep is already called from native side, so no need to display incoming call again
    // });
    VoipPushNotification.addEventListener(
      'didLoadWithEvents',
      handleDidLoadWithEvents
    );

    try {
      VoipPushNotification.registerVoipToken();

    } catch (err) {
      console.log("err", err);
      if (!settled) {
        settled = true;
        cleanup();
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    }

    return cleanup;
  }, [timeoutMs]);

  return { token, error };
};
