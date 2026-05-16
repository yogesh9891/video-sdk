import auth from './auth';
import home from './home';
import common from './common';
import sessions from './sessions';
import community from './community';
import popularConsultant from './popularConsultant';

export default {
    auth: {
        login: auth.login,
        verifyOtp: auth.verifyOtp,
        verifyToken: auth.verifyToken,
        register: auth.register,
        resendOtp: auth.resendOtp,
        SocialLogin: auth.SocialLogin,
        checkConsultationStatusWithThisDevice: auth.checkConsultationStatusWithThisDevice
    },
    home: {
        updateDeviceInfo: home.updateDeviceInfo,
        callStatus: home.callsStatus,
    },
    community: {
        joinCommunity: community.joinCommunity
    },
    commons: {
        consultantList: common.consultantList,
        consultantDetails: common.consultantDetails,
        availableCoupon: common.availableCoupon,
        relationConsAction: common.relationConsAction,
        submitFeedback: common.submitFeedback
    },
    sessions: {
        couponStatus: sessions.couponStatus,
        generateToken: sessions.generateLiveKitToken, // Updated to use LiveKit
        generateAgoraToken: sessions.generateAgoraToken1to1, // Keep for rollback
        book: sessions.book,
        getPreviousForms: sessions.getPreviousForms,
        waitlistStatus: sessions.waitlistStatus,
        history: sessions.history,
        blockChatsToConsultant: sessions.blockChatsToConsultant,
        rechargeStatus: sessions.rechargeStatus
    },
    popularConsultant: {
        getConsultantDetails: popularConsultant.getConsultantDetails,
        leaveAMessage: popularConsultant.leaveAMessage
    },
}
