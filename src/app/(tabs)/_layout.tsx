import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect, Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ACTIVE = "#208AEF";
const INACTIVE = "gray";

export default function TabsLayout() {
  // null = still checking, true = has a token, false = not logged in
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  // Guard: every tab in this folder needs a saved login token
  useEffect(() => {
    AsyncStorage.getItem("token").then((token) => {
      setLoggedIn(token !== null);
    });
  }, []);

  if (loggedIn === null) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!loggedIn) {
    return <Redirect href="/" />; // back to the login screen
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: ACTIVE,
        tabBarInactiveTintColor: INACTIVE,
      }}>
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="person" size={size} color={focused ? ACTIVE : INACTIVE} />
          ),
        }}
      />
      <Tabs.Screen
        name="tab-one"
        options={{
          title: "Tab One",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="grid" size={size} color={focused ? ACTIVE : INACTIVE} />
          ),
        }}
      />
      <Tabs.Screen
        name="tab-two"
        options={{
          title: "Tab Two",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="settings" size={size} color={focused ? ACTIVE : INACTIVE} />
          ),
        }}
      />
    </Tabs>
  );
}
