import { View, Dimensions, Animated, TouchableOpacity, PanResponder } from 'react-native'
import FastImage from 'react-native-fast-image'
import React, { useRef, useState, useEffect } from 'react'
import {
    PanGestureHandler,
    PinchGestureHandler,
    TapGestureHandler,
    State,
} from 'react-native-gesture-handler'

const width = Dimensions.get('window').width - 40

export default function ImageViewer({
    uri,
    width: containerWidth = width,
    height: containerHeight = '80%'
}) {
    // Animation values
    const scale = useRef(new Animated.Value(1)).current
    const translateX = useRef(new Animated.Value(0)).current
    const translateY = useRef(new Animated.Value(0)).current

    // Base position values (absolute position)
    const baseTranslateX = useRef(0)
    const baseTranslateY = useRef(0)

    // Gesture handler refs
    const panRef = useRef(null)
    const pinchRef = useRef(null)

    // State
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 })
    const [containerDimensions, setContainerDimensions] = useState({ width: 0, height: 0 })
    const [isZoomed, setIsZoomed] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [lastPanPosition, setLastPanPosition] = useState({ x: 0, y: 0 })

    // Constants
    const MIN_SCALE = 1
    const MAX_SCALE = 3
    const DOUBLE_TAP_SCALE = 2
    const PAN_THRESHOLD = 5 // Minimum movement to trigger pan
    const SPRING_CONFIG = {
        tension: 100,
        friction: 8,
        useNativeDriver: true,
    }

    // Get container dimensions
    useEffect(() => {
        const width = typeof containerWidth === 'number' ? containerWidth : Dimensions.get('window').width - 40
        let height = containerHeight

        // Handle percentage height
        if (typeof containerHeight === 'string' && containerHeight.includes('%')) {
            const percentage = parseFloat(containerHeight.replace('%', ''))
            height = (Dimensions.get('window').height * percentage) / 100
        } else if (typeof containerHeight === 'number') {
            height = containerHeight
        } else {
            height = Dimensions.get('window').height * 0.8 // fallback to 80%
        }

        setContainerDimensions({ width, height })
        if (__DEV__) {
            console.log('Container dimensions set:', { width, height, containerHeight })
        }
    }, [containerWidth, containerHeight])

    // Handle image load to get dimensions
    const onImageLoad = (event) => {
        const { width, height } = event.nativeEvent
        setImageDimensions({ width, height })
        if (__DEV__) {
            console.log('Image dimensions:', { width, height })
        }
    }

    // Handle container layout to get actual dimensions
    const onContainerLayout = (event) => {
        const { width, height } = event.nativeEvent.layout
        setContainerDimensions({ width, height })
        if (__DEV__) {
            console.log('Container layout dimensions:', { width, height })
        }
    }

    // Simple double tap handler
    const handleDoubleTap = () => {
        if (__DEV__) {
            console.log('Double tap triggered!')
        }
        const currentScale = scale._value
        const newScale = currentScale > MIN_SCALE ? MIN_SCALE : DOUBLE_TAP_SCALE

        if (__DEV__) {
            console.log('Current scale:', currentScale, 'New scale:', newScale)
            console.log('Container dimensions:', containerDimensions)
            console.log('Image dimensions:', imageDimensions)
        }

        if (newScale > MIN_SCALE) {
            setIsZoomed(true)
        } else {
            setIsZoomed(false)
            baseTranslateX.current = 0
            baseTranslateY.current = 0
        }

        // Only reset pan position when zooming out to minimum scale
        if (newScale === MIN_SCALE) {
            Animated.parallel([
                Animated.spring(scale, {
                    toValue: newScale,
                    useNativeDriver: true,
                    tension: 100,
                    friction: 8,
                }),
                Animated.spring(translateX, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 100,
                    friction: 8,
                }),
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 100,
                    friction: 8,
                }),
            ]).start()
        } else {
            // When zooming in, keep current pan position
            Animated.spring(scale, {
                toValue: newScale,
                useNativeDriver: true,
                tension: 100,
                friction: 8,
            }).start()
        }
    }

    // Optimized PanResponder for smooth pan handling
    const panResponder = PanResponder.create({
        onStartShouldSetPanResponder: () => isZoomed,
        onMoveShouldSetPanResponder: (evt, gestureState) => {
            // Only respond to pan when zoomed and movement is significant
            return isZoomed && (Math.abs(gestureState.dx) > PAN_THRESHOLD || Math.abs(gestureState.dy) > PAN_THRESHOLD)
        },
        onPanResponderGrant: (event) => {
            if (!isZoomed) return

            if (__DEV__) {
                console.log('PanResponder pan start')
            }
            setIsDragging(true)
            setLastPanPosition({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })
            baseTranslateX.current = translateX._value
            baseTranslateY.current = translateY._value
        },
        onPanResponderMove: (event, gestureState) => {
            if (!isZoomed || !isDragging) return

            // Use gestureState for smoother movement
            const deltaX = gestureState.dx
            const deltaY = gestureState.dy

            const newX = baseTranslateX.current + deltaX
            const newY = baseTranslateY.current + deltaY

            // Apply immediate translation for smooth movement
            translateX.setValue(newX)
            translateY.setValue(newY)
        },
        onPanResponderRelease: (event, gestureState) => {
            if (!isZoomed || !isDragging) return

            if (__DEV__) {
                console.log('PanResponder pan end')
            }
            setIsDragging(false)

            const currentScale = scale._value
            const currentTranslateX = translateX._value
            const currentTranslateY = translateY._value

            // Calculate bounds based on current scale
            const scaledImageWidth = imageDimensions.width * currentScale
            const scaledImageHeight = imageDimensions.height * currentScale

            // Only apply bounds if the scaled image is larger than container
            let maxTranslateX = 0
            let maxTranslateY = 0

            if (scaledImageWidth > containerDimensions.width) {
                maxTranslateX = (scaledImageWidth - containerDimensions.width) / 2
            }

            if (scaledImageHeight > containerDimensions.height) {
                maxTranslateY = (scaledImageHeight - containerDimensions.height) / 2
            }

            // Clamp translation values only if they exceed bounds
            const clampedTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, currentTranslateX))
            const clampedTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, currentTranslateY))

            // Update base position for next gesture
            baseTranslateX.current = clampedTranslateX
            baseTranslateY.current = clampedTranslateY

            if (__DEV__) {
                console.log('PanResponder pan ended at:', clampedTranslateX, clampedTranslateY)
            }

            // Only animate if the values actually changed
            if (clampedTranslateX !== currentTranslateX || clampedTranslateY !== currentTranslateY) {
                Animated.parallel([
                    Animated.spring(translateX, {
                        toValue: clampedTranslateX,
                        ...SPRING_CONFIG,
                    }),
                    Animated.spring(translateY, {
                        toValue: clampedTranslateY,
                        ...SPRING_CONFIG,
                    }),
                ]).start()
            }
        },
    })

    // Optimized pan gesture handler
    const onPanGestureEvent = (event) => {
        const { translationX, translationY } = event.nativeEvent

        // Only process pan when zoomed
        if (!isZoomed) return

        // Add base position to translation for continuous dragging
        const newX = baseTranslateX.current + translationX
        const newY = baseTranslateY.current + translationY

        // Apply immediate translation for smooth movement
        translateX.setValue(newX)
        translateY.setValue(newY)
    }

    const onPanHandlerStateChange = (event) => {
        // Only process pan when zoomed
        if (!isZoomed) return

        if (event.nativeEvent.state === State.BEGAN) {
            // Set the base position to current animated values
            baseTranslateX.current = translateX._value
            baseTranslateY.current = translateY._value
            if (__DEV__) {
                console.log('Pan started at:', baseTranslateX.current, baseTranslateY.current)
            }
            return
        }

        if (event.nativeEvent.state === State.END || event.nativeEvent.state === State.CANCELLED) {
            const currentScale = scale._value
            const currentTranslateX = translateX._value
            const currentTranslateY = translateY._value

            // Calculate bounds based on current scale
            const scaledImageWidth = imageDimensions.width * currentScale
            const scaledImageHeight = imageDimensions.height * currentScale

            // Only apply bounds if the scaled image is larger than container
            let maxTranslateX = 0
            let maxTranslateY = 0

            if (scaledImageWidth > containerDimensions.width) {
                maxTranslateX = (scaledImageWidth - containerDimensions.width) / 2
            }

            if (scaledImageHeight > containerDimensions.height) {
                maxTranslateY = (scaledImageHeight - containerDimensions.height) / 2
            }

            // Clamp translation values only if they exceed bounds
            const clampedTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, currentTranslateX))
            const clampedTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, currentTranslateY))

            // Update base position for next gesture
            baseTranslateX.current = clampedTranslateX
            baseTranslateY.current = clampedTranslateY

            if (__DEV__) {
                console.log('Pan ended at:', clampedTranslateX, clampedTranslateY)
            }

            // Only animate if the values actually changed
            if (clampedTranslateX !== currentTranslateX || clampedTranslateY !== currentTranslateY) {
                Animated.parallel([
                    Animated.spring(translateX, {
                        toValue: clampedTranslateX,
                        ...SPRING_CONFIG,
                    }),
                    Animated.spring(translateY, {
                        toValue: clampedTranslateY,
                        ...SPRING_CONFIG,
                    }),
                ]).start()
            }
        }
    }

    // Pinch gesture handler
    const onPinchGestureEvent = Animated.event(
        [{ nativeEvent: { scale: scale } }],
        { useNativeDriver: true }
    )

    const onPinchHandlerStateChange = (event) => {
        if (event.nativeEvent.state === State.END) {
            const currentScale = scale._value
            let newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, currentScale))

            if (__DEV__) {
                console.log('Pinch ended, scale:', newScale)
            }

            if (newScale > MIN_SCALE) {
                setIsZoomed(true)
            } else {
                setIsZoomed(false)
                baseTranslateX.current = 0
                baseTranslateY.current = 0
                // Reset pan when zooming out to minimum
                Animated.parallel([
                    Animated.spring(translateX, {
                        toValue: 0,
                        ...SPRING_CONFIG,
                    }),
                    Animated.spring(translateY, {
                        toValue: 0,
                        ...SPRING_CONFIG,
                    }),
                ]).start()
            }

            Animated.spring(scale, {
                toValue: newScale,
                useNativeDriver: true,
                tension: 100,
                friction: 8,
            }).start()
        }
    }

    return (
        <View
            style={{
                width: containerWidth,
                height: containerHeight,
                overflow: 'hidden',
                backgroundColor: '#000'
            }}
            onLayout={onContainerLayout}
        >
            <TapGestureHandler
                onHandlerStateChange={(event) => {
                    if (event.nativeEvent.state === State.END) {
                        handleDoubleTap()
                    }
                }}
                numberOfTaps={2}
                maxDelayMs={300}
            >
                <Animated.View style={{ flex: 1 }}>
                    <PinchGestureHandler
                        ref={pinchRef}
                        onGestureEvent={onPinchGestureEvent}
                        onHandlerStateChange={onPinchHandlerStateChange}
                        simultaneousHandlers={[panRef]}
                    >
                        <Animated.View style={{ flex: 1 }}>
                            <PanGestureHandler
                                ref={panRef}
                                onGestureEvent={onPanGestureEvent}
                                onHandlerStateChange={onPanHandlerStateChange}
                                minPointers={1}
                                maxPointers={1}
                                simultaneousHandlers={[pinchRef]}
                                shouldCancelWhenOutside={false}
                            >
                                <Animated.View style={{ flex: 1 }}>
                                    <Animated.View
                                        style={{
                                            transform: [
                                                { scale: scale },
                                                { translateX: translateX },
                                                { translateY: translateY },
                                            ],
                                        }}
                                    >
                                        <View
                                            style={{ flex: 1 }}
                                            {...panResponder.panHandlers}
                                        >
                                            <TouchableOpacity
                                                style={{ flex: 1 }}
                                                onPress={() => {
                                                    if (!isDragging) {
                                                        if (__DEV__) {
                                                            console.log('FastImage TouchableOpacity double tap')
                                                        }
                                                        handleDoubleTap()
                                                    }
                                                }}
                                                activeOpacity={1}
                                            >
                                                <FastImage
                                                    source={{ uri }}
                                                    style={{
                                                        width: containerWidth,
                                                        height: containerHeight,
                                                    }}
                                                    onLoad={onImageLoad}
                                                    resizeMode="contain"
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    </Animated.View>
                                </Animated.View>
                            </PanGestureHandler>
                        </Animated.View>
                    </PinchGestureHandler>
                </Animated.View>
            </TapGestureHandler>
        </View>
    )
}