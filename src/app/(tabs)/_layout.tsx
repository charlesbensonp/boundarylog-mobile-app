import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

const ACTIVE = "#208AEF";
const INACTIVE = "gray";

export default function TabsLayout() {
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
