import Splash from './splash';
import Login from './login';
import HomeScreen from './HomeScreen';
import SessionScreen from '../screens/sessions';
import WaitlistScreen from './BottomTab/ConsultationHistory/waitlist';
import WaitlistHistoryScreen from './BottomTab/ConsultationHistory/consultation-history';
import SupportScreen from '../screens/support';
import NotificationScreen from './HomeScreen/notificationContainer';
import NotificationContainer from './HomeScreen/notificationContainer';
import WalletScreen from './HomeScreen/wallet';
import ReferScreen from '../screens/refer';
import PerformanceScreen from './BottomTab/Performanc/performance';
import PerformanceDashboardScreen from './BottomTab/Performanc/performance_dashboard';
import CategoryContainer from './HomeScreen/Availability/CategoryContainer';
import CategoryListContainer from './HomeScreen/Availability/CategoryListContainer';
import GalleryPage from './SideDrawer/GalleryPage';
import AboutUs from './SideDrawer/Bio';
import BankDetailsPage from './SideDrawer/BankDetailsPage';
import PaySlip from './SideDrawer/PaySlip';
import UploadPanCard from './SideDrawer/UploadPanCard';
import UpdatePhoneNumber from './SideDrawer/UpdatePhoneNumber';
import EditProfile from './SideDrawer/EditProfile';
import SignUp_1 from './SignUp/SignUp_1';
import SignUp_4 from './SignUp/SignUp_4';
import SignUp_3 from './SignUp/SignUp_3';
import SignUp_2 from './SignUp/SignUp_2';
import GrowthAndTraining from './HomeScreen/GrowthAndTraining/GrowthAndTraining';
import GrowthAndTrainingHistory from './HomeScreen/GrowthAndTraining/GrowthAndTrainingHistory';
import NoticeBoardContainer from './HomeScreen/NoticeBoard/NoticeBoardContainer';
import BoostProfileContainer from './HomeScreen/Boost-order/BoostProfile';
import BoostOrderContainer from './HomeScreen/Boost-order/BoostOrderContainer';
import UserSupportList from './HomeScreen/useSupportList';
import RemedyContainerScreen from './BottomTab/ConsultationHistory/Remedy/remedyContainer'
import AddRemedyContainerScreen from './BottomTab/ConsultationHistory/Remedy/AddRemedyContainer'
import WarningContainer from './SideDrawer/Warning/WarningContainer';
import FollowerContainer from './SideDrawer/FollowerContainer';
import OfferContainer from './SideDrawer/OfferContainer';
import ReviewContainer from './SideDrawer/Review/ReviewContainer';
import PinnedReviewContainer from './SideDrawer/Review/PinnedReviewContainer';
import TnCContainer from './SideDrawer/TermsAndConditions';
import PerformanceDetailContainer from './BottomTab/Performanc/PerformanceDetailContainer';
import WarningDetailContainer from './SideDrawer/Warning/WarningDetailContainer';
import NoticeDetailContainer from './HomeScreen/NoticeBoard/NoticeDetailContainer';
import AddExplore from './SideDrawer/Explore/addExplore';
import ExploreList from './SideDrawer/Explore/exploreList';
import QuickNotesScreen from './HomeScreen/Quick-Notes';
import TicketHistoryScreen from './SideDrawer/CustomerSupport';
import LeaveAMessageChatScreen from './HomeScreen/CustomerQuery';

export const _stackScreens = [{
    name: 'splash',
    component: Splash,
    // options: { headerLeft: () => <Text>Custom Menu</Text>, title: 'Splash' }
    options: { headerShown: false }
},
{
    name: 'login',
    component: Login,
    options: { headerShown: false }
},
{
    name: 'SignUp_1',
    component: SignUp_1,
    options: { headerShown: false }
},
{
    name: 'SignUp_2',
    component: SignUp_2,
    options: { headerShown: false }
},
{
    name: 'SignUp_3',
    component: SignUp_3,
    options: { headerShown: false }
},
{
    name: 'SignUp_4',
    component: SignUp_4,
    options: { headerShown: false }
},
{
    name: 'TnCContainer',
    component: TnCContainer,
    options: { headerShown: false }
}
]

// name:app
export const _appScreens = {
    home: 'home',
    session: 'session',
    screenShare: 'screen-share',
    liveEvents: 'live-events',
    waitlistHistory: 'waitlist-history',
    waitlist: 'waitlist',
    liveEventsView: 'live-events-view',
    feedbacks: 'feedbacks',
    support: 'support',
    notification: 'notification',
    wallet: 'wallet',
    reviews: 'reviews',
    warnings: 'warnings',
    specialOffer: 'special-offer',
    settings: 'settings',
    refer: 'refer',
    performance: 'performance',
    performanceDashboard: 'performance-dashboard',
    categoryContainer: "categoryContainer",
    CategoryListContainer: 'categoryListContainer',
    GalleryPage: 'GalleryPage',
    AboutUs: 'AboutUs',
    BankDetailsPage: 'BankDetailsPage',
    PaySlip: 'PaySlip',
    UploadPanCard: 'UploadPanCard',
    UpdatePhoneNumber: 'UpdatePhoneNumber',
    EditProfile: 'EditProfile',
    GrowthAndTraining: 'GrowthAndTraining',
    GrowthAndTrainingHistory: 'GrowthAndTrainingHistory',
    NoticeBoardContainer: 'NoticeBoardContainer',
    BoostProfile: 'BoostProfile',
    BoostOrderContainer: 'BoostOrderContainer',
    useSupportList: 'useSupportList',
    useSupportChatUser: 'useSupportChatUser',
    notificationContainer: 'notificationContainer',
    remedyContainer: 'remedyContainer',
    addRemedyContainer: 'addRemedyContainer',
    TicketHistoryScreen: 'TicketHistoryScreen',
    CreateTicketScreen: 'CreateTicketScreen',
    WarningContainer: 'WarningContainer',
    FollowerContainer: 'FollowerContainer',
    OfferContainer: 'OfferContainer',
    ReviewContainer: 'ReviewContainer',
    PinnedReviewContainer: 'PinnedReviewContainer',
    LeaveAMessageChatScreen: 'LeaveAMessageChatScreen',
    TnCContainer: 'TnCContainer',
    PerformanceDetailContainer: 'PerformanceDetailContainer',
    WarningDetailContainer: 'WarningDetailContainer',
    noticeDetailContainer: 'noticeDetailContainer',
    AddExplore: 'AddExplore',
    ExploreList: 'ExploreList',
    QuickNotesScreen: 'QuickNotesScreen'
}


export const _drawerScreens = [{
    name: _appScreens.home,
    component: HomeScreen,
    options: { headerShown: false }
},   {
    name: _appScreens.session,
    component: SessionScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.waitlistHistory,
    component: WaitlistHistoryScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.waitlist,
    component: WaitlistScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.support,
    component: SupportScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.notification,
    component: NotificationScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.wallet,
    component: WalletScreen,
    options: { headerShown: false }
},  {
    name: _appScreens.refer,
    component: ReferScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.performance,
    component: PerformanceScreen,
    options: { headerShown: false }
}, {
    name: _appScreens.performanceDashboard,
    component: PerformanceDashboardScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.categoryContainer,
    component: CategoryContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.CategoryListContainer,
    component: CategoryListContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.GalleryPage,
    component: GalleryPage,
    options: { headerShown: false }
},
{
    name: _appScreens.AboutUs,
    component: AboutUs,
    options: { headerShown: false }
},
{
    name: _appScreens.BankDetailsPage,
    component: BankDetailsPage,
    options: { headerShown: false }
},
{
    name: _appScreens.PaySlip,
    component: PaySlip,
    options: { headerShown: false }
},
{
    name: _appScreens.UploadPanCard,
    component: UploadPanCard,
    options: { headerShown: false }
},
{
    name: _appScreens.UpdatePhoneNumber,
    component: UpdatePhoneNumber,
    options: { headerShown: false }
},
{
    name: _appScreens.EditProfile,
    component: EditProfile,
    options: { headerShown: false }
},
{
    name: _appScreens.GrowthAndTraining,
    component: GrowthAndTraining,
    options: { headerShown: false }
},
{
    name: _appScreens.GrowthAndTrainingHistory,
    component: GrowthAndTrainingHistory,
    options: { headerShown: false }
},
{
    name: _appScreens.NoticeBoardContainer,
    component: NoticeBoardContainer,
    options: { headerShown: false }
}, {
    name: _appScreens.BoostProfile,
    component: BoostProfileContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.BoostOrderContainer,
    component: BoostOrderContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.useSupportList,
    component: UserSupportList,
    options: { headerShown: false }
},
{
    name: _appScreens.notificationContainer,
    component: NotificationContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.remedyContainer,
    component: RemedyContainerScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.addRemedyContainer,
    component: AddRemedyContainerScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.TicketHistoryScreen,
    component: TicketHistoryScreen,
    options: { headerShown: false }
},

{
    name: _appScreens.WarningContainer,
    component: WarningContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.FollowerContainer,
    component: FollowerContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.OfferContainer,
    component: OfferContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.ReviewContainer,
    component: ReviewContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.PinnedReviewContainer,
    component: PinnedReviewContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.LeaveAMessageChatScreen,
    component: LeaveAMessageChatScreen,
    options: { headerShown: false }
},
{
    name: _appScreens.PerformanceDetailContainer,
    component: PerformanceDetailContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.WarningDetailContainer,
    component: WarningDetailContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.noticeDetailContainer,
    component: NoticeDetailContainer,
    options: { headerShown: false }
},
{
    name: _appScreens.AddExplore,
    component: AddExplore,
    options: { headerShown: false }
},
{
    name: _appScreens.ExploreList,
    component: ExploreList,
    options: { headerShown: false }
},
{
    name: _appScreens.QuickNotesScreen,
    component: QuickNotesScreen,
    options: { headerShown: false }
}
]