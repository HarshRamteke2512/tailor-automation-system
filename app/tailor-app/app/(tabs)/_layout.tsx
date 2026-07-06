import { BlurView } from "expo-blur";
import { router, Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function ClassicTabLayout({ role }: { role: "counter" | "karigar" }) {
  const colors = useColors();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  const accent = role === "counter" ? colors.primary : colors.amber;

  const hidden = { tabBarItemStyle: { display: "none" as const }, href: null as null };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          elevation: 0,
          height: isWeb ? 84 : 60,
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]}
            />
          ),
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 11,
          marginBottom: isWeb ? 8 : 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={
          role === "counter"
            ? {
                title: "Counter",
                tabBarIcon: ({ color }) =>
                  isIOS ? (
                    <SymbolView name="storefront" tintColor={color} size={22} />
                  ) : (
                    <Feather name="shopping-bag" size={22} color={color} />
                  ),
              }
            : hidden
        }
      />
      <Tabs.Screen
        name="karigar"
        options={
          role === "karigar"
            ? {
                title: "Karigar",
                tabBarIcon: ({ color }) =>
                  isIOS ? (
                    <SymbolView name="scissors" tintColor={color} size={22} />
                  ) : (
                    <Feather name="scissors" size={22} color={color} />
                  ),
              }
            : hidden
        }
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="gearshape" tintColor={color} size={22} />
            ) : (
              <Feather name="settings" size={22} color={color} />
            ),
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  const { user, isLoading } = useAuth();
  const colors = useColors();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!user) {
    return null;
  }

  return <ClassicTabLayout role={user.role} />;
}
