import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import {calculateHeight} from '../constants/Dimensions';
import {View} from 'react-native';
import {ENDPOINTS, _post} from '../constants/Networking';
import ErrorToast from './ErrorToast';
import { API_URL } from '../utils/constants';

type props = {
  flag?: boolean;
  play: {
    id: string;
    state: boolean;
    value: string;
  };
  disableIFrame: () => void;
};

const IFrame = ({flag, play, disableIFrame}: props) => {
  const playingRef = useRef('paused');
  const iFrameRef = useRef();
  const iFrameHeight = calculateHeight(29);
  const [ready, setReady] = useState(false);
  const [playDuration, setPlayDuration] = useState(0);
  const [flagged, setFlagged] = useState(false);

  useEffect(() => {
    playingRef.current == 'playing' && trackWatchTime('playing');
  }, [playDuration]);

  const flagVideo = async () => {
    const url = API_URL + ENDPOINTS.mainStack.growthFlag;
    const _payload = {
      growthTrainingMediaId: play.id,
    };
    try {
      const response = await _post(url, _payload);
      response.status == 200 && setFlagged(true);
    } catch (error) {
      ErrorToast(error);
    }
  };

  const trackWatchTime = (event: string) => {
    if (event == 'playing') {
      playingRef.current = 'playing';
      setTimeout(() => {
        setPlayDuration(playDuration + 1);
      }, 1000);
      !flagged &&
        iFrameRef.current
          ?.getDuration()
          .then(
            duration =>
              !flagged && playDuration > (75 / 100) * duration && flagVideo(),
          );
    } else playingRef.current = event;
  };

  return (
    <Modal visible={play.state} transparent animationType="slide">
      <Pressable
        style={styles.container}
        onPress={() => {
          setReady(false);
          disableIFrame();
        }}>
        <Pressable onPress={null}>
          <YoutubePlayer
            ref={iFrameRef}
            height={iFrameHeight}
            play={ready}
            videoId={play.value}
            onReady={() => setReady(true)}
            onChangeState={trackWatchTime}
          />
        </Pressable>
      </Pressable>
      {!ready && (
        <View style={styles.overlay}>
          <ActivityIndicator
            animating
            color="#CD2F38"
            style={{top: calculateHeight(50)}}
          />
        </View>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    opacity: Platform.OS == 'android' ? 0.5 : 1,
    justifyContent: 'center',
  },
  overlay: {
    height: calculateHeight(100),
    backgroundColor: '#000',
    opacity: 0.9,
  },
});

export default IFrame;
