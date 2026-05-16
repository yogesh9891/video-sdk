import { StatusBar } from 'react-native'
import React from 'react'
import COLORS from '../../constants/Colors'

export default function StatusBarComponent({ darkStyle }) {
    return (
        darkStyle ?
            <StatusBar
                translucent={true}
                backgroundColor={COLORS.PRIMARY_COLOR}
                barStyle={'light-content'}
            />
            :
            <StatusBar
                translucent={true}
                backgroundColor={COLORS.PRIMARY_COLOR}
                barStyle={'light-content'}
            />

    )
}