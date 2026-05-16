import axios from 'axios';
import { CHAT_SOCKET_URI } from '../constants';


export const uploadAudioToServer = async (audioUri) => {
    try {
        // Create form data
        const formData = new FormData();

        // Extract filename from URI
        const fileName = audioUri.split('/').pop() || 'audio.mp4';

        // For both Android and iOS, we can create a file object directly
        let fileData = {
            uri: audioUri,
            name: fileName,
            type: 'audio/mp4', // Adjust mime type if needed
        };

        // Append the file to form data
        formData.append('file', fileData);
        formData.append('type', 'audio'); // Set type for server-side processing

        // Send to server
        const response = await axios.post(`${CHAT_SOCKET_URI}/api/chats/upload`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        if (response.data.success) {
            return response.data.data.fileUrl; // Return the CDN URL
        } else {
            throw new Error(response.data.message || 'Upload failed');
        }
    } catch (error) {
        console.error('Error uploading audio:', error);
        throw error;
    }
};