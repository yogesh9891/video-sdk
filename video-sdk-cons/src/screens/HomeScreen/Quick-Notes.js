import { View, Text, TextInput, KeyboardAvoidingView, ScrollView, StyleSheet, TouchableOpacity, FlatList, Modal, Alert, Platform, ActivityIndicator } from 'react-native';
import React, { useState, useEffect, useCallback } from 'react';
import COLORS from '../../constants/Colors';
import Header from '../../components/Header';
import { MainButton } from '../../components/Button';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Clipboard from '@react-native-clipboard/clipboard';
import Toast from 'react-native-toast-message';
import { getQuickNotes, createQuickNote, updateQuickNote, deleteQuickNote } from '../../utils/controller/support';
import { useIsFocused } from '@react-navigation/native';
import { responsiveFontSize, responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';

const QuickNotesScreen = ({ navigation }) => {
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [noteText, setNoteText] = useState('');
    const [editingNote, setEditingNote] = useState(null);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editText, setEditText] = useState('');
    const isFocused = useIsFocused();

    // Fetch notes
    const fetchNotes = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getQuickNotes();
            if (response.success) {
                setNotes(response.data || []);
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: response.message || 'Failed to load notes'
                });
            }
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to load notes'
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isFocused) {
            fetchNotes();
        }
    }, [isFocused, fetchNotes]);

    // Save new note
    const handleSave = async () => {
        if (!noteText.trim()) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please enter a note'
            });
            return;
        }

        setSaving(true);
        try {
            const response = await createQuickNote(noteText.trim());
            if (response.success) {
                setNoteText('');
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'Note saved successfully'
                });
                fetchNotes();
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: response.message || 'Failed to save note'
                });
            }
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to save note'
            });
        } finally {
            setSaving(false);
        }
    };

    // Edit note
    const handleEdit = (note) => {
        setEditingNote(note);
        setEditText(note.note || '');
        setEditModalVisible(true);
    };

    // Update note
    const handleUpdate = async () => {
        if (!editText.trim()) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please enter a note'
            });
            return;
        }

        setSaving(true);
        try {
            const response = await updateQuickNote(editingNote._id, editText.trim());
            if (response.success) {
                setEditModalVisible(false);
                setEditingNote(null);
                setEditText('');
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'Note updated successfully'
                });
                fetchNotes();
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: response.message || 'Failed to update note'
                });
            }
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to update note'
            });
        } finally {
            setSaving(false);
        }
    };

    // Delete note
    const handleDelete = (note) => {
        Alert.alert(
            'Delete Note',
            'Are you sure you want to delete this note?',
            [
                {
                    text: 'Cancel',
                    style: 'cancel'
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await deleteQuickNote(note._id);
                            if (response.success) {
                                Toast.show({
                                    type: 'success',
                                    text1: 'Success',
                                    text2: 'Note deleted successfully'
                                });
                                fetchNotes();
                            } else {
                                Toast.show({
                                    type: 'error',
                                    text1: 'Error',
                                    text2: response.message || 'Failed to delete note'
                                });
                            }
                        } catch (error) {
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: 'Failed to delete note'
                            });
                        }
                    }
                }
            ]
        );
    };

    // Copy to clipboard
    const handleCopy = (note) => {
        Clipboard.setString(note.note || '');
        Toast.show({
            type: 'success',
            text1: 'Copied',
            text2: 'Note copied to clipboard'
        });
    };

    // Render note item
    const renderNoteItem = ({ item }) => (
        <View style={styles.noteCard}>
            <View style={styles.noteContent}>
                <Text style={styles.noteText}>{item.note}</Text>
                {item.createdAt && (
                    <Text style={styles.noteDate}>
                        {new Date(item.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                    </Text>
                )}
            </View>
            <View style={styles.noteActions}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleCopy(item)}
                    activeOpacity={0.7}
                >
                    <MaterialCommunityIcons name="content-copy" size={20} color={COLORS.PRIMARY_COLOR} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleEdit(item)}
                    activeOpacity={0.7}
                >
                    <MaterialCommunityIcons name="pencil" size={20} color={COLORS.PRIMARY_COLOR} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDelete(item)}
                    activeOpacity={0.7}
                >
                    <MaterialCommunityIcons name="delete" size={20} color="#C92F38" />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <Header
            heading={'Quick Notes'}
            navigation={navigation}
            backType="auto"
            style={{ backgroundColor: COLORS.WHITE }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.container}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Input Section */}
                    <View style={styles.inputSection}>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter your note here..."
                            placeholderTextColor={COLORS.GRAY_29}
                            value={noteText}
                            onChangeText={setNoteText}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                        <MainButton
                            onPress={handleSave}
                            title={saving ? 'Saving...' : 'Save'}
                            disable={saving || !noteText.trim()}
                            containerStyle={styles.saveButton}
                            textStyle={styles.saveButtonText}
                        />
                    </View>

                    {/* Notes List */}
                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={COLORS.PRIMARY_COLOR} />
                            <Text style={styles.loadingText}>Loading notes...</Text>
                        </View>
                    ) : notes.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons name="note-text-outline" size={64} color={COLORS.GRAY_29} />
                            <Text style={styles.emptyText}>No notes yet</Text>
                            <Text style={styles.emptySubText}>Create your first quick note above</Text>
                        </View>
                    ) : (
                        <View style={styles.notesList}>
                            <Text style={styles.notesTitle}>Your Notes ({notes.length})</Text>
                            <FlatList
                                data={notes}
                                renderItem={renderNoteItem}
                                keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
                                scrollEnabled={false}
                                ItemSeparatorComponent={() => <View style={styles.separator} />}
                            />
                        </View>
                    )}
                </ScrollView>

                {/* Edit Modal */}
                <Modal
                    visible={editModalVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => {
                        setEditModalVisible(false);
                        setEditingNote(null);
                        setEditText('');
                    }}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Edit Note</Text>
                                <TouchableOpacity
                                    onPress={() => {
                                        setEditModalVisible(false);
                                        setEditingNote(null);
                                        setEditText('');
                                    }}
                                    style={styles.closeButton}
                                >
                                    <MaterialCommunityIcons name="close" size={24} color={COLORS.BLACK} />
                                </TouchableOpacity>
                            </View>
                            <TextInput
                                style={styles.modalTextInput}
                                placeholder="Enter your note here..."
                                placeholderTextColor={COLORS.GRAY_29}
                                value={editText}
                                onChangeText={setEditText}
                                multiline
                                numberOfLines={6}
                                textAlignVertical="top"
                            />
                            <View style={styles.modalActions}>
                                <TouchableOpacity
                                    style={[styles.modalButton, styles.cancelButton]}
                                    onPress={() => {
                                        setEditModalVisible(false);
                                        setEditingNote(null);
                                        setEditText('');
                                    }}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modalButton, styles.updateButton]}
                                    onPress={handleUpdate}
                                    disabled={saving || !editText.trim()}
                                >
                                    {saving ? (
                                        <ActivityIndicator size="small" color={COLORS.WHITE} />
                                    ) : (
                                        <Text style={styles.updateButtonText}>Update</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            </KeyboardAvoidingView>
        </Header>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.BACKGROUND_COLOR,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: responsiveWidth(5),
        paddingBottom: responsiveHeight(5),
    },
    inputSection: {
        backgroundColor: COLORS.WHITE,
        borderRadius: 12,
        padding: responsiveWidth(4),
        marginBottom: responsiveHeight(2),
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    textInput: {
        minHeight: responsiveHeight(12),
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        padding: responsiveWidth(3),
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        backgroundColor: COLORS.WHITE,
        marginBottom: responsiveHeight(1.5),
    },
    saveButton: {
        marginVertical: 0,
        marginHorizontal: 0,
        borderRadius: 25,
        backgroundColor: COLORS.PRIMARY_COLOR,
        paddingVertical: responsiveHeight(1.5),
    },
    saveButtonText: {
        color: COLORS.WHITE,
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: responsiveFontSize(1.9),
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: responsiveHeight(10),
    },
    loadingText: {
        marginTop: responsiveHeight(2),
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: responsiveHeight(15),
    },
    emptyText: {
        marginTop: responsiveHeight(2),
        fontSize: responsiveFontSize(2.2),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
        fontWeight: '600',
    },
    emptySubText: {
        marginTop: responsiveHeight(1),
        fontSize: responsiveFontSize(1.6),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
    },
    notesList: {
        marginTop: responsiveHeight(1),
    },
    notesTitle: {
        fontSize: responsiveFontSize(2),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        fontWeight: '600',
        marginBottom: responsiveHeight(2),
        paddingLeft: responsiveWidth(1),
    },
    noteCard: {
        backgroundColor: COLORS.WHITE,
        borderRadius: 12,
        padding: responsiveWidth(4),
        marginBottom: responsiveHeight(1),
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    noteContent: {
        flex: 1,
        marginRight: responsiveWidth(2),
    },
    noteText: {
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        lineHeight: responsiveHeight(2.5),
        marginBottom: responsiveHeight(0.5),
    },
    noteDate: {
        fontSize: responsiveFontSize(1.4),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
        marginTop: responsiveHeight(0.5),
    },
    noteActions: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingTop: responsiveHeight(0.5),
    },
    actionButton: {
        padding: responsiveWidth(2),
        marginLeft: responsiveWidth(2),
        borderRadius: 8,
        backgroundColor: '#F5F5F5',
    },
    separator: {
        height: responsiveHeight(1),
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: responsiveWidth(5),
    },
    modalContent: {
        backgroundColor: COLORS.WHITE,
        borderRadius: 16,
        padding: responsiveWidth(5),
        width: '100%',
        maxHeight: responsiveHeight(70),
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: responsiveHeight(2),
    },
    modalTitle: {
        fontSize: responsiveFontSize(2.2),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        fontWeight: '600',
    },
    closeButton: {
        padding: responsiveWidth(1),
    },
    modalTextInput: {
        minHeight: responsiveHeight(20),
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        padding: responsiveWidth(3),
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        backgroundColor: COLORS.WHITE,
        marginBottom: responsiveHeight(2),
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: responsiveWidth(3),
    },
    modalButton: {
        paddingVertical: responsiveHeight(1.2),
        paddingHorizontal: responsiveWidth(6),
        borderRadius: 8,
        minWidth: responsiveWidth(20),
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: '#F5F5F5',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    cancelButtonText: {
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
    },
    updateButton: {
        backgroundColor: COLORS.PRIMARY_COLOR,
    },
    updateButtonText: {
        fontSize: responsiveFontSize(1.8),
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.WHITE,
        fontWeight: '600',
    },
});

export default QuickNotesScreen;
