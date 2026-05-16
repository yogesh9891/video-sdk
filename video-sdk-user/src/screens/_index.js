import React from 'react';
import { StackActions } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator, } from '@react-navigation/native-stack';
import { createNavigationContainerRef, DrawerActions, NavigationContainer } from '@react-navigation/native';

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

export function goBack() {
    if (navigationRef.isReady()) {
        navigationRef.goBack();
    }
}

export function reset(state) {
    if (navigationRef.isReady()) {
        navigationRef.reset(state);
    }
}

// Add a replace route function
export function replace(name, params) {
    if (navigationRef.isReady()) {
        const replaceAction = StackActions.replace(name, params);
        navigationRef.dispatch(replaceAction);
    }
}

export function openDrawer() {
    if (navigationRef.isReady()) {
        navigationRef.dispatch(DrawerActions.openDrawer());
    }
}

export function getCurrentRouteParams() {
    if (navigationRef.isReady()) {
        const route = navigationRef.getCurrentRoute();
        return route?.params;
    }
    return null;
}

export function getCurrentRouteName() {
    if (navigationRef.isReady()) {
        const route = navigationRef.getCurrentRoute();
        return route?.name;
    }
    return null;
}

// Function to add a listener for screen changes
export function addNavigationListener(event, callback) {
    if (navigationRef.isReady()) {
        return navigationRef.addListener(event, callback);
    }
    return () => { }; // Return empty cleanup function if nav not ready
}

const linking = {
    prefixes: ['vedicmeet://'],
    config: {
        screens: {
            login: 'open/app',
            app: {
                path: 'app',
                screens: {
                    home: 'home',
                }
            }
        },
    },
};

function DrawerNavigator() {
    return (
        <Drawer.Navigator
            initialRouteName={_appScreens.availabilitySetup}
            drawerContent={(props) => <CustomDrawerContent {...props} />}
            screenOptions={{
                swipeEnabled: false,
                headerStyle: {
                    backgroundColor: '#C92F38', // Red background for all headers
                },
                headerTintColor: '#FFFFFF', // White text/icon color
                headerTitleStyle: {
                    fontWeight: '400',
                },
            }}
        >
            {_drawerScreens?.map((screen) => (
                <Drawer.Screen
                    key={screen.name}
                    name={screen.name}
                    component={screen.component}
                    {...(screen?.options ? { options: screen.options } : {})}
                />
            ))}
        </Drawer.Navigator>
    );
}

// --- Root Navigator ---
export default function App() {
    return <NavigationContainer linking={linking} ref={navigationRef}>
        <Stack.Navigator 
            initialRouteName="splash"
            screenOptions={{
                headerStyle: {
                    backgroundColor: '#C92F38', // Red background for all headers
                },
                headerTintColor: '#FFFFFF', // White text/icon color
                headerTitleStyle: {
                    fontWeight: '400',
                },
            }}
        >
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
                options={{ headerShown: false }} // Hide the header for Drawer Navigator
            />
        </Stack.Navigator>
    </NavigationContainer>
} 