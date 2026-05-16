import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Dimensions, Animated } from 'react-native'
import React, { useEffect, useState, useRef } from 'react'
import SimpleWrapper from '../components/layouts/simple-wrapper';
import { CopyIcon, ShareIcon, TickIcon } from '../utils/icons';

const { width } = Dimensions.get('window');

export default function Screen() {
    return (
        <SimpleWrapper title='Refer'>
            <ScrollView
                style={{ flex: 1, backgroundColor: '#fff' }}
                contentContainerStyle={{ alignItems: 'center', padding: 20 }}
            >
                {/* Illustration */}
                <Image
                    source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2Frefer.png?alt=media' }}
                    style={{
                        width: width - 40,
                        height: (width - 40) * 0.8,
                        resizeMode: 'contain',
                        marginBottom: 24
                    }}
                />

                {/* Title and Description */}
                <Text style={{
                    fontSize: 24,
                    color: '#000',
                    fontWeight: '600',
                    marginBottom: 12,
                    textAlign: 'center'
                }}>Refer an Astrologer</Text>

                <Text style={{
                    fontSize: 14,
                    color: '#666',
                    textAlign: 'center',
                    marginBottom: 24,
                    lineHeight: 20,
                    paddingHorizontal: 20
                }}>Lorem ipsum dolor sit amet consectetur. Augue mattis facilisi aliqu am sit sem odio morbi purus ante.</Text>

                {/* Referral Code Section */}
                <View style={{
                    width: '100%',
                    backgroundColor: '#eee',
                    borderRadius: 12,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <CopyIcon width={20} height={20} color="#666" />
                        <Text style={{
                            fontSize: 16,
                            color: '#000',
                            fontWeight: '500'
                        }}>UAHI028</Text>
                    </View>
                    <TouchableOpacity>
                        <Text style={{
                            fontSize: 14,
                            color: '#DC3545',
                            fontWeight: '500'
                        }}>share</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SimpleWrapper>
    );
}

const styles = StyleSheet.create({

}); 