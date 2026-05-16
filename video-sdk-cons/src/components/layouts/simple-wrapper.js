import { View, Text, TouchableOpacity, StatusBar } from 'react-native'
import React from 'react'
import { BackwardIcon2 } from '../../utils/icons'
import { goBack } from '../../screens/_index'

export default function SimpleWrapper({ topSafe,children, rightHeader = null, title = 'Screen' }) {
    
    return <View style={{ flex: 1, position: 'relative', backgroundColor: '#fff', paddingTopr: topSafe ? StatusBar.currentHeight + 10 : 0 }}>
        <View style={{
            padding: 20,
            flexDirection: 'row',
            backgroundColor: '#fff',
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                },
                android: {
                    elevation: 5,
                }
            })
        }}>
            <TouchableOpacity onPress={() => goBack()}>
                <BackwardIcon2 w={30} />
            </TouchableOpacity>
            <Text style={{ flex: 1, color: '#000', fontSize: 20, fontWeight: '500', textAlign: 'center' }}>{title}</Text>
            {rightHeader}
        </View>
        <View style={{ flex: 1 }}>
            {children}
        </View>
    </View>
}