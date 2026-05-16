import { View, Text, Dimensions, FlatList } from 'react-native'
import React, { useCallback, useState } from 'react'
import YoutubeIframe from 'react-native-youtube-iframe';

const YoutubeIFrame = (youtubelink:any) => {
    const [playingStates, setPlayingStates] = useState('');
  const [link, setLink] = useState('');




  const dimensionsForScreen = Dimensions.get('screen');
  const onStateChanged = useCallback((state:any, itemId:any) => {
      setPlayingStates('playing');
  
        // If the video has ended, restart it
    if (state === 'ended') {
      setTimeout(() => {
        // Set the 'playing' state to true to restart the video
        setPlayingStates('ended');
      }, 1000); // Add a delay (1 second in this case) before restarting the video
    }
    }, []);



  const videoIdMatch = youtubelink?.youtubelink && youtubelink?.youtubelink?.match(/(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);



  return (
    <View>
      <YoutubeIframe
                height={250}
                width={(dimensionsForScreen.width)*1}
                play={playingStates|| false}
                videoId={videoIdMatch[1]}
                onChangeState={()=>onStateChanged}
              />
           
        
    </View>
  )
}

export default YoutubeIFrame