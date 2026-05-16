import axiosInstance from "../utils/axios";
import { Platform } from "react-native";
const ENDPOINTS = {
    authStack: {
      signUp: "v1/cons/signup",
      checkUniqueFields: "v1/cons/check_mobile_email",
      triggerOTP: "/auth/send-otp",
      resendOTP: "v1/resend_otp",
      verifyOTP: "auth/cons/verify-otp",
      login: "auth/login",
      checkUpdates: `v1/version?userType=cons&deviceType=${Platform.OS}`
    },
    mainStack: {
      getUserInfo: "/v1/cons/user-details",
      getKundaliIdFromRequestForm: "/v1/cons/kundali-id-from-request-form",
      sendSlip: "/v1/cons/pay_slip",
      fetchBanners: "/v1/banner",
      logout: "/auth/log_out",
      deleteAccount: "/v1/delete",
      fetchDetails: "/auth/details?userType=cons",
      update: "/v1/cons/update",
      updateEducation: "/v1/cons/education",
      growthCategories: "/v1/growth/category",
      checkConsultantFixedSessionAvailability: "/v1/cons/check_consultant_fixed_session",
      growthHistory: "/v1/growth/media?listType=recent",
      fetchFlagCount: "/v1/cons/flag_count",
      growthFlag: "/v1/growth/video_play",
      sendReviewReply: "/v1/cons/review/reply",
      gallery: "/v1/gallery",
      addImage: "/v1/gallery/add",
      cms: "/v1/cms/details",
      fetchTasks: "/v1/task/cons_list?type=all",
      addTask: "/v1/task/cons_add",
      updateTask: "/v1/task/cons_update",
      deleteTask: "/v1/task/cons_delete?taskId=",
      fetchNotice: "/v1/cons/notice_board?limit=10&page=",
      fetchNoticeDetails: "/v1/cons/notice_board/details?noticeBoardId=",
      growthCheck: "/v1/growth/check",
      toggle: "/v1/cons/toggle",
      fetchWarning: "/v1/cons/warning_list",
      fetchWarningDetails: "/v1/cons/warning_details?warningId=",
      acknowledgeWarning: "/v1/cons/warning_acknowledge",
      addLiveEvent: "/v1/cons/event_add",
      fetchLiveEvents: "/v1/cons/event_list",
      flushLiveInstances: "/v1/cons/complete_event",
      requestManagement: "/v1/cons/request",
      fetchTransactionList: "/v1/payment/transaction_list",
      fetchPanDetails: "/v1/cons/pan_bank_details?documentType=PANCARD",
      fetchBankDetails: "/v1/cons/pan_bank_details?documentType=BANK",
      fetchMobileRequestDetaila: "/v1/cons/pan_bank_details?documentType=PHONE",
      uploadImage: "/v1/user/upload_media",
      addFeedback: "/v1/feedback/add",
      fetchNotifications: "/v1/notification",
      fetchNotificationCount: "/v1/notification/count",
      fetchWaitlist: "/v1/cons/consultant/waitlist",
      fetchRanking: "/v1/cons/ranking",
      fetchFollowerList: "/v1/user/follow",
      fetchForm16: "/v1/cons/form16",
      fetchPriceRequestList: "/v1/cons/price_request_list",
      fetchOffers: "/v1/user/coupon",
      activateOffer: "/v1/cons/active/offer",
      setAvailability: "/v1/cons/set_availability",
      setAvailabilityStatus: "/v1/cons/set_availability_status",
      fetchOrderHistory: "/v1/cons/order/history?listFor=cons",
      fetchOrderMessages: "/v1/cons/order/messsage_history?listFor=cons",
      fetchOrderLiveHistory: "/v1/cons/order/live/history?",
      refund: "/v1/support/refund/amount",
      fetchNotes: "/v1/task/order_task_remedy",
      addNotes: "/v1/task/add_order_task_remedy",
      fetchSupportQnA: "/v1/support",
      fetchAdminMessages: "/v1/cons/broadcast_admin_message?broadcastId=",
      fetchReviews: "/v1/cons/review",
      fetchReviewDetails: "/v1/cons/review/average",
      reviewOperations: "/v1/cons/flag_pin",
      autoBoost: "/v1/cons/boost",
      readNotification: "/v1/notification/mark_read?notificationId=",
      fetchRemedyData: "/v1/task/area_of_concern",
      fetchAvailability: "/v1/cons/availability?consultantId=",
      fetchWalletDetails: "/v1/cons/wallet?filterBy=",
      // fetchWalletDetails: "/v1/cons/wallet/static?filterBy=",
      fetchCustomerQueryList: "/v1/support/costomer_query?consultantId=",
      triggerQueryReadFlag: "/v1/support/consultant/read_list",
      fetchPriceChangeData: "/v1/cons/dashboard/performance/second",
      fetchPerformanceReport: "/cons/analytics/performance-report",
      fetchPriceChangeDetails: "/v1/cons/dashboard/performance/first",
      fetchOtherPerformance: "/v1/cons/dashboard/other/performance?consultantId=",
      fetchAvailabilityDashboard: "/v1/cons/availability/dashboard?consultantId=",
      fetchCurrentTag: "/v1/cons/dashboard/performance/tag"
    },
    masterData: "master",
    callDeclined: "/v1/user/decline_call"
  };
  
  
  const _get = async (url: string) => {
    const response = await axiosInstance.get(url);
    return response;
  };
  
  const _post = async (url: string, _payload: {}, headers?: {}) => {
    const response = await axiosInstance.post(url, _payload, {
      headers: { ...headers },
    });
    return response;
  };
  
  const _put = async (url: string, _payload: {}, headers?: {}) => {
    const response = await axiosInstance.put(url, _payload, {
      headers: { ...headers },
    });
    return response;
  };
  
  const _delete = async (url: string, _payload?: {}) => {
    const response = await axiosInstance.delete(url, _payload);
    return response;
  };
  
  const _patch = async (url: string, _payload?: {}, headers?: {}) => {
    const response = await axiosInstance.patch(url, _payload, {
      headers: { ...headers },
    });
    return response;
  };
  
  const _publicGet = async (url: string) => {
    const response = await axiosInstance.get(url);
    return response;
  };
  
  const _publicPost = async (url: string, _payload: {}, headers?: {}) => {
    const response = await axiosInstance.post(url, _payload, { headers: { ...headers } });
    return response;
  };
  
  const _publicPut = async (url: string, _payload: {}) => {
    const response = await axiosInstance.put(url, _payload);
    return response;
  };
  
  export {
    ENDPOINTS,
    _get,
    _post,
    _put,
    _delete,
    _patch,
    _publicGet,
    _publicPost,
    _publicPut,
  };
  