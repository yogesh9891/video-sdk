import mongoose, { Schema, Document } from 'mongoose';

const userSchema = new mongoose.Schema({}, { strict: false });


export interface IUser extends Document {
    name: string;
    isAvailabilityCopyToWeekly: boolean;
    isAvailabilityCopyToMonthly: boolean;
    device: {
        fcmToken: string[];
        uuid: string[];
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
    };
    

}

  

export const User = mongoose.model<IUser>('user', userSchema);
export default User;