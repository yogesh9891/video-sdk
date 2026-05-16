import auth from './auth';
import home from './home';
import sessions from './sessions';
import waitlist from './waitlist';
import feedback from './feedback';
import support from './support';

export default {
    auth: {
        login: auth.login,
        socialLogin: auth.socialLogin,
        resendOtp: auth.resendOtp,
        verifyOtp: auth.verifyOtp,
        getUser: auth.getUser,
        verifyToken: auth.verifyToken,
    },
    home: {
        updateSessionStatus: home.updateSessionStatus,
        updateBoostStatus: home.updateBoostStatus,
        updateAvailabilityTimeSlots: home.updateAvailabilityTimeSlots,
        updateDeviceInfo: home.updateDeviceInfo,
        callsStatus: home.callsStatus,
        consultantInit: home.consultantInit,
        testNotification: home.testNotification
    },
    sessions: {
        generateToken: sessions.generateLiveKitToken, // Updated to use LiveKit
        generateAgoraToken: sessions.generateAgoraToken1to1, // Keep for rollback
        createLiveEvent: sessions.createLiveEvent,
        getLiveEvent: sessions.getLiveEvent,
        closeLiveEvent: sessions.closeLiveEvent
    },
    waitlist: {
        activeWaitlist: waitlist.activeWaitlist,
        history: waitlist.history,
        block: waitlist.block,
        refund: waitlist.refund,
        refundImmediate: waitlist.refundImmediate,
        takeOfflineSession: waitlist.takeOfflineSession,
        notifyUserToConnect: waitlist.notifyUserToConnect
    },
    feedback: {
        all: feedback.all,
        submitFlag: feedback.submitFlag,
        submitReply: feedback.submitReply
    },
    support: {
        support_queries: support.support_queries,
        leaveAMessage: support.leaveAMessage
    }
}
