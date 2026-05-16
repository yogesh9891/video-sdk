import axiosInstance from "../axios";

export const support_queries = async (query) => {
    try {
        return await axiosInstance.get('/v1/support/consultant/support_queries?' + query);
    } catch (error) {
        console.log("error : ", error)
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}


export const leaveAMessage = async (userId,isNotification=false) => {
    try {
        return await axiosInstance.get(`/cons/support/consultant_leave_a_message?userId=${userId}&isNotification=${isNotification}`);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

// Get all quick notes
export const getQuickNotes = async () => {
    try {
        return await axiosInstance.get('/cons/support/consultant_quick_notes');
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: []
        };
    }
}

// Create new quick note
export const createQuickNote = async (note) => {
    try {
        return await axiosInstance.post('/cons/support/consultant_quick_notes', { note });
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

// Update quick note
export const updateQuickNote = async (id, note) => {
    try {
        return await axiosInstance.put(`/cons/support/consultant_quick_notes/${id}`, { note });
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

// Delete quick note
export const deleteQuickNote = async (id) => {
    try {
        return await axiosInstance.delete(`/cons/support/consultant_quick_notes/${id}`);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export default {
    support_queries: support_queries,
    leaveAMessage: leaveAMessage,
    getQuickNotes: getQuickNotes,
    createQuickNote: createQuickNote,
    updateQuickNote: updateQuickNote,
    deleteQuickNote: deleteQuickNote
}
