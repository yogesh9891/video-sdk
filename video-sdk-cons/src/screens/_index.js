import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createNavigationContainerRef, DrawerActions, NavigationContainer, CommonActions } from '@react-navigation/native';

// screens   
import { _appScreens, _drawerScreens, _stackScreens } from './_names';
import CustomDrawerContent from '../components/layouts/custom-drawer';

// --- Navigators ---
const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Create a navigation reference that can be used across the app
export const navigationRef = createNavigationContainerRef();

// Helper functions to use navigation from any screen/component
export function navigate(name, params) {
    if (navigationRef.isReady()) {
        navigationRef.navigate(name, params);
    }
}

export function push(name, params) {
    if (navigationRef.isReady()) {
        navigationRef.push(name, params);
    }
}



export function goBack() {
    if (navigationRef.isReady()) {
        navigationRef.goBack();
    }
}

export function reset(state, params = null) {
    if (navigationRef.isReady()) {
        const routeConfig = { name: state };
        if (params) {
            routeConfig.params = params;
        }
        
        navigationRef.dispatch(
            CommonActions.reset({
                index: 0,
                routes: [routeConfig],
            })
        );
    }
}

export function openDrawer() {
    if (navigationRef.isReady()) {
        navigationRef.dispatch(DrawerActions.openDrawer());
    }
}


const linking = {
    prefixes: ['vedicmeetconsultant://'],
    config: {
        screens: {
            login: 'open/app/ticket_support',
            app: {
                path: 'app',
                screens: {
                    // Your drawer screens
                    home: 'home',
                    chat: 'chat', 
                    settings: 'settings',
                    // If you have nested stack navigation inside drawer
                    // Chat: {
                    //     path: 'chat',
                    //     screens: {
                    //         ChatList: 'list',
                    //         ChatDetails: 'details/:id',
                    //     }
                    // }
                }
            }
        },
    },
};

function DrawerNavigator() {
    return (
        <Drawer.Navigator
            drawerContent={(props) => <CustomDrawerContent {...props} />}
        >
            {_drawerScreens?.map((screen) => (
                <Drawer.Screen
                    key={screen.name}
                    name={screen.name}
                    component={screen.component}
                    options={{
                        ...(screen?.options || {}),
                        swipeEnabled: screen.name !== _appScreens.session
                    }}
                />
            ))}
        </Drawer.Navigator>
    );
}

// --- Root Navigator ---
export default function App() {
    return (
        <>
            <NavigationContainer linking={linking} ref={navigationRef}>
                <Stack.Navigator initialRouteName="splash">
                    {/* Independent Screens */}
                    {_stackScreens?.map((Screen) => (
                        <Stack.Screen
                            key={Screen.name}
                            name={Screen.name}
                            component={Screen.component}
                            {...(Screen?.options ? { options: Screen.options } : {})}
                        />
                    ))}

                    {/* Drawer Navigator */}
                    <Stack.Screen
                        name="app"
                        component={DrawerNavigator}
                        options={{ headerShown: false }}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        </>
    )
} 