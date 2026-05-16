import Splash from './splash';
import Login from './login';
import SessionScreen from './sessions';
import ConsultantDirectCallScreen from './consultant-direct-call';
import RequestFormScreen from './request-form';
import MusicWelcomePage from './MusicScreen/MusicWelcomePage';
import MusicScreen from './MusicScreen';
import MeditationWelcomePage from './Meditation/MeditationWelcomePage';
import OrderHistoryScreen from './order-history';
import RemedyScreen from './RemedyScreen';
import GeneralRemedies from './RemedyScreen/GeneralRemedies';
import AddTask from './RemedyScreen/AddTask';
import MyWallet from './MyWallet/MyWallet';
import TopUps from './MyWallet/TopUp';
import CouponsScreen from './MyWallet/CouponsScreen';
import Savings from './MyWallet/Savings';
import PaymentScreen from './MyWallet/PaymentScreen';
import Feedback from './Feedback/Feedback';
import MusicPlayerScreen from './MusicScreen/MusicPlayerScreen';
import MeditationHomePage from './Meditation/MeditationHomePage';
import MeditationVedicPranayamPage from './Meditation/MeditationVedicPranayamPage';
import MeditationDashboard from './Meditation/MeditationDashboard';
import VastuMainScreen from './VastuScreen';
import CompassMainScreen from './VastuScreen/CompassMainScreen';
import InfoScreen from './VastuScreen/InfoScreen';
import CompassScreen1 from './VastuScreen/CompassScreen1';
import CompassScreen2 from './VastuScreen/CompassScreen2';
import MyReport from './VastuScreen/MyReport';
import NotificationScreen from './NotificationScreens/NotificationScreen';
import SettingScreen from './SettingScreen';
import PrivacyPolicyScreen from './SettingScreen/PrivacyPolicyScreen';
import TermsAndConditionsScreen from './SettingScreen/TermsAndConditionsScreen';
import RefundPolicyScreen from './SettingScreen/RefundPolicy';
import ProfileScreen from './ProfileScreen';
import Explore from './ExploreScreen';
import Community from './CommunityScreen';
import ConsultationHistory from './DrawerScreens/ConsultationHistory/ConsultationHistory';
import MyReportsHistory from './VastuScreen/MyReportsHistory';
import MyFollowing from './DrawerScreens/MyFollowing';
import BottomNavigator from '../navigation/BottomNavigator';
import PopularConsultant from './PopularConsultant';
import ConsultantDetailPage from './PopularConsultant/ConsultantDetailPage';
import CustomerQueryChat from './PopularConsultant/CustomerQueryChat';
import FilterScreen from './PopularConsultant/FilterScreen';
import GlobalSearchScreen from './GlobalSearchScreen';
import generalRemedyDescription from './RemedyScreen/generalRemedyDescription';
import MeditationMusicPage from './Meditation/MeditationMusicPage';
import TicketHistoryScreen from './CustomerSupport/TicketHistoryScreen';
import ConsultancyScreen from './ConsultancyScreen';
import AvailabilityStatus from './PopularConsultant/AvailabilityStatus';
import Remedies from './RemedyScreen/Remedies';
import LeaveAMessageChatScreen from './PopularConsultant/leave-a-message-chat-screen';
import OnCallEndScreen from './on-call-end';
import AboutUs from './SettingScreen/AboutUs';

// import { joinCommunity } from '../utils/controller/community';
// import CommunityProfileScreen from './CommunityScreen/CommunityProfileScreen';

export const _stackScreens = [{
    name: 'splash',
    component: Splash,
    options: { headerShown: false }
}, {
    name: 'login',
    component: Login,
    options: { headerShown: false }
},];

// name:app
export const _appScreens = {
    home: 'home',
    chat: 'chat',
    consultantDirectCall: 'consultantDirectCall',
    BottomTabBar: "BottomTabBar",
    temporaryScreen: 'temporary-screen',
    sessions: 'sessions',
    orderHistory: 'order-history',
    requestForm: 'requestForm',
    musicWelcomePage: 'MusicWelcomePage',
    musicScreen: 'MusicScreen',
    meditationWelcomePage: 'MeditationWelcomePage',
    remedyScreen: 'RemedyScreen',
    generalRemedies: 'generalRemedies',
    addTask: 'AddTask',
    dobCalculator: 'DOBCalculator',
    dobResult: 'DOBResult',
    nameNumerology: 'NameNumerology',
    nameNumerologyResult: 'NameNumerologyResult',
    matchMakingSplashScreen: 'MatchMakingSplashScreen',
    matchMakingNewMainScreen: 'MatchMakingNewMainScreen',
    personalDetail: 'PersonalDetail',
    partnerDetail: 'PartnerDetail',
    matchMakingSplashScreen2: 'MatchMakingSplashScreen2',
    matchMakingResultScreen: 'MatchMakingResultScreen',
    mywallet: 'MyWallet',
    topUp: 'TopUps',
    couponsScreen: 'CouponsScreen',
    savings: 'Savings',
    paymentScreen: 'PaymentScreen',
    feedback: 'Feedback',
    musicPlayerScreen: 'MusicPlayerScreen',
    meditationHomePage: 'MeditationHomePage',
    meditationVedicPranayamPage: 'MeditationVedicPranayamPage',
    meditationDashboard: 'MeditationDashboard',
    vastuMainScreen: 'VastuMainScreen',
    compassMainScreen: 'CompassMainScreen',
    infoScreen: 'InfoScreen',
    compassScreen1: 'CompassScreen1',
    compassScreen2: 'CompassScreen2',
    myReport: 'MyReport',
    explore: 'Explore',
    notificationScreen: 'NotificationScreen',
    settingScreen: 'SettingScreen',
    privacyPolicyScreen: 'PrivacyPolicyScreen',
    termsAndConditionsScreen: 'TermsAndConditionsScreen',
    refundPolicyScreen: 'RefundPolicyScreen',
    profileScreen: 'ProfileScreen',
    community: 'CommunityChatScreen',
    consultationHistory: 'ConsultationHistory',
    myReportsHistory: 'MyReportsHistory',
    myFollowing: 'MyFollowing',
    PopularConsultant: 'PopularConsultant',
    consultantDetailPage: 'ConsultantDetailPage',
    customerQueryChat: 'CustomerQueryChat',
    StreakScreen: 'StreakScreen',
    generalRemedyDescription: 'generalRemedyDescription',
    meditationMusicPage: 'MeditationMusicPage',
    InviteMemberScreen: 'InviteMemberScreen',
    TicketHistoryScreen: 'TicketHistoryScreen',
    CustomerSupport: 'CustomerSupport',
    CreateTicketScreen: 'CreateTicketScreen',
    TechnicalSupportScreen: 'TechnicalSupportScreen',
    ConsultancyScreen: 'ConsultancyScreen',
    AvailabilityStatus: 'AvailabilityStatus',
    InviteMember: 'InviteMember',
    Remedies: 'Remedies',
    LeaveAMessageChatScreen: 'LeaveAMessageChatScreen',
    CommunityFrontScreen: 'CommunityFrontScreen',
    OnCallEndScreen: "OnCallEndScreen",
    AboutUs: "AboutUs"
}


export const _drawerScreens = [{
    name: _appScreens.home,
    component: BottomNavigator,
    options: { headerShown: false }
}, {
    name: _appScreens.sessions,
    component: SessionScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.consultantDirectCall,
    component: ConsultantDirectCallScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.requestForm,
    component: RequestFormScreen,
    options: { headerShown: false }
},   {
    name: _appScreens.musicWelcomePage,
    component: MusicWelcomePage,
    options: { headerShown: false }
}, {
    name: _appScreens.musicScreen,
    component: MusicScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.meditationWelcomePage,
    component: MeditationWelcomePage,
    options: { headerShown: false }
}, {
    name: _appScreens.remedyScreen,
    component: RemedyScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.generalRemedies,
    component: GeneralRemedies,
    options: { headerShown: false }
}, {
    name: _appScreens.addTask,
    component: AddTask,
    options: { headerShown: false }
}, {
    name: _appScreens.mywallet,
    component: MyWallet,
    options: { headerShown: false }
}, {
    name: _appScreens.topUp,
    component: TopUps,
    options: { headerShown: false }
}, {
    name: _appScreens.couponsScreen,
    component: CouponsScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.savings,
    component: Savings,
    options: { headerShown: false }
}, {
    name: _appScreens.paymentScreen,
    component: PaymentScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.orderHistory,
    component: OrderHistoryScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.feedback,
    component: Feedback,
    options: { headerShown: false }
},
{
    name: _appScreens.musicPlayerScreen,
    component: MusicPlayerScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.meditationHomePage,
    component: MeditationHomePage,
    options: { headerShown: false }
},
{
    name: _appScreens.meditationVedicPranayamPage,
    component: MeditationVedicPranayamPage,
    options: { headerShown: false }
},
{
    name: _appScreens.meditationDashboard,
    component: MeditationDashboard,
    options: { headerShown: false }
},
{
    name: _appScreens.vastuMainScreen,
    component: VastuMainScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.compassMainScreen,
    component: CompassMainScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.infoScreen,
    component: InfoScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.compassScreen1,
    component: CompassScreen1,
    options: { headerShown: false }
},
{
    name: _appScreens.compassScreen2,
    component: CompassScreen2,
    options: { headerShown: false }
},
{
    name: _appScreens.myReport,
    component: MyReport,
    options: { headerShown: false }
},
{
    name: _appScreens.explore,
    component: Explore,
    options: { headerShown: false }
},
{
    name: _appScreens.notificationScreen,
    component: NotificationScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.settingScreen,
    component: SettingScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.privacyPolicyScreen,
    component: PrivacyPolicyScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.termsAndConditionsScreen,
    component: TermsAndConditionsScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.refundPolicyScreen,
    component: RefundPolicyScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.profileScreen,
    component: ProfileScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.community,
    component: Community,
    options: { headerShown: false }
},
{
    name: _appScreens.consultationHistory,
    component: ConsultationHistory,
    options: { headerShown: false }
},
{
    name: _appScreens.myReportsHistory,
    component: MyReportsHistory,
    options: { headerShown: false }
},
{
    name: _appScreens.myFollowing,
    component: MyFollowing,
    options: { headerShown: false }
},
{
    name: _appScreens.BottomTabBar,
    component: BottomNavigator,
    options: { headerShown: false }
}, {
    name: _appScreens.PopularConsultant,
    component: PopularConsultant,
    options: { headerShown: false }
},
{
    name: _appScreens.consultantDetailPage,
    component: ConsultantDetailPage,
    options: { headerShown: false }
},
{
    name: _appScreens.customerQueryChat,
    component: CustomerQueryChat,
    options: { headerShown: false }
},
{
    name: 'GlobalSearchScreen',
    component: GlobalSearchScreen,
    options: { headerShown: false }
}, {
    name: 'PopularConsultantFilterScreen',
    component: FilterScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.generalRemedyDescription,
    component: generalRemedyDescription,
    options: { headerShown: false }
},
{
    name: _appScreens.meditationMusicPage,
    component: MeditationMusicPage,
    options: { headerShown: false }
},

{
    name: _appScreens.TicketHistoryScreen,
    component: TicketHistoryScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.ConsultancyScreen,
    component: ConsultancyScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.AvailabilityStatus,
    component: AvailabilityStatus,
    options: { headerShown: false }
},

{
    name: _appScreens.Remedies,
    component: Remedies,
    options: { headerShown: false }
},
{
    name: _appScreens.LeaveAMessageChatScreen,
    component: LeaveAMessageChatScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.OnCallEndScreen,
    component: OnCallEndScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.AboutUs,
    component: AboutUs,
    options: { headerShown: false }
}
]