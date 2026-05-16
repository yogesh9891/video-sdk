import React from 'react'
import MusicHeaderComponent from '../../components/MusicHeaderComponent'
import { useAnalytics } from '../../hooks/useAnalytics';

const MusicPlayerScreen = ({navigation,route}) => {
  const {logEvent} = useAnalytics("Music_Player_Screen");

  return (
    <MusicHeaderComponent navigation={navigation} music_id={route?.params?.music_id}>
       
    </MusicHeaderComponent>
  )
}

export default MusicPlayerScreen

