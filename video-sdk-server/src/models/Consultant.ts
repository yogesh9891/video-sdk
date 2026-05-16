import mongoose, { Document } from 'mongoose';

const ConsultantSchema = new mongoose.Schema({}, { strict: false });

export interface IConsultant extends Document {
    _id: string;
    name: string;
    accountName: string;
    isAvailabilityCopyToWeekly: boolean;
    isAvailabilityCopyToMonthly: boolean;
    device: {
        fcmToken: string[];
        lastDevice: string;
    };
    details: {
        email: string;
        phone: string;
        phonePrefix: string;
        address: string;
        city: string;
        state: string;
        country: string;
        zip: string;
    };

    availability: {
        sunday: any[];
        monday: any[];
        tuesday: any[];
        wednesday: any[];
        thursday: any[];
        friday: any[];
        saturday: any[];
    },
    limit: {
        flags: {
            max: 60,   // referesh every month
            current: 12
        },
        liveSessions: {
            max: 5,     // referesh every day
            current: 0
        },  
        missedCallCount: 0  // track missed calls count
    },

    isActive: 'online', // ['online','offline']
    price: {
        default: 20,
        privateCallOnLive: 50,
        platformShare: 30, // 30% of the platform share
    },
    sessionNextAvailableTime: {
        isChatLive: null,
        isVoiceLive: null,
        isVideoLive: null,
    },
    sessionsStatus: {
        canGoOffline: false,   // can take session without going offline
        isChatLive: false,
        isVoiceLive: true,
        isVideoLive: true,
        isGoLive: false,
    },
    created_at: Date,
    updated_at: Date,
};

    export const Consultant = mongoose.model<IConsultant>('consultant', ConsultantSchema);
    export default Consultant;
