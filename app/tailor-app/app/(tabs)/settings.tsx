import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApiConfig } from "@/context/ApiConfigContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { pingServer } from "@/lib/api";

const isWeb = Platform.OS === "web";
const blurStyle = isWeb ? { backdropFilter: "blur(12px)" as any } : {};

function SectionHeader({ title, colors }: { title: string; colors: ReturnType<typeof useColors> }) {
  return (
    <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 1.4, marginTop: 28, marginBottom: 8, marginLeft: 4, color: colors.purple }}>{title}</Text>
  );
}

interface RowProps {
  icon: string;
  iconBg?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  showChevron?: boolean;
  rightNode?: React.ReactNode;
  destructive?: boolean;
  colors: ReturnType<typeof useColors>;
  isFirst?: boolean;
  isLast?: boolean;
}

function makeRowStyles() {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 13,
      gap: 12,
      minHeight: 52,
    },
    iconWrap: {
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    rowLabel: {
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      flex: 1,
    },
    rowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
      maxWidth: 160,
    },
    rowValue: {
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      flexShrink: 1,
    },
  });
}

function Row({
  icon,
  iconBg,
  label,
  value,
  onPress,
  showChevron = true,
  rightNode,
  destructive,
  colors,
  isFirst,
  isLast,
}: RowProps) {
  const rowStyles = React.useMemo(() => makeRowStyles(), []);
  return (
    <TouchableOpacity
      style={[
        rowStyles.row,
        {
          backgroundColor: colors.card,
          borderTopWidth: isFirst ? 0 : 1,
          borderTopColor: colors.border,
          borderTopLeftRadius: isFirst ? colors.radius : 0,
          borderTopRightRadius: isFirst ? colors.radius : 0,
          borderBottomLeftRadius: isLast ? colors.radius : 0,
          borderBottomRightRadius: isLast ? colors.radius : 0,
        },
      ]}
      onPress={() => {
        if (onPress) {
          Haptics.selectionAsync();
          onPress();
        }
      }}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      {iconBg && (
        <View style={[rowStyles.iconWrap, { backgroundColor: iconBg }]}>
          <Feather
            name={icon as never}
            size={15}
            color={destructive ? colors.destructive : "#fff"}
          />
        </View>
      )}
      {!iconBg && (
        <Feather
          name={icon as never}
          size={18}
          color={destructive ? colors.destructive : colors.mutedForeground}
          style={{ marginRight: 4 }}
        />
      )}
      <Text
        style={[
          rowStyles.rowLabel,
          { color: destructive ? colors.destructive : colors.foreground },
        ]}
      >
        {label}
      </Text>
      <View style={rowStyles.rowRight}>
        {value ? (
          <Text style={[rowStyles.rowValue, { color: colors.mutedForeground }]} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {rightNode ?? null}
        {showChevron && onPress && !rightNode && (
          <Feather name="chevron-right" size={16} color={colors.border} />
        )}
      </View>
    </TouchableOpacity>
  );
}

function RowGroup({ children }: { children: React.ReactNode }) {
  const arr = React.Children.toArray(children).filter(Boolean);
  const colors = useColors();
  return (
    <View style={{ borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}>
      {arr.map((child, i) =>
        React.cloneElement(child as React.ReactElement<RowProps>, {
          isFirst: i === 0,
          isLast: i === arr.length - 1,
        })
      )}
    </View>
  );
}

/* URL Edit Modal */

interface UrlModalProps {
  visible: boolean;
  title: string;
  subtitle: string;
  initialValue: string;
  onClose: () => void;
  onSave: (val: string) => void;
  colors: ReturnType<typeof useColors>;
}

function UrlModal({ visible, title, subtitle, initialValue, onClose, onSave, colors }: UrlModalProps) {
  const [val, setVal] = useState(initialValue);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" }} onPress={onClose}>
        <Pressable
          style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 24, paddingBottom: 36, backgroundColor: colors.card, borderColor: colors.border, ...(isWeb ? { backdropFilter: "blur(12px)" as any } : {}) }}
          onPress={() => {}}
        >
          <View style={{ width: 36, height: 4, backgroundColor: "#444", borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />
          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 17, marginBottom: 4, color: colors.foreground }}>{title}</Text>
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 16, color: colors.mutedForeground }}>{subtitle}</Text>
          <TextInput
            style={{ borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "Inter_400Regular", fontSize: 15, marginBottom: 20, backgroundColor: colors.secondary, borderColor: colors.border, color: colors.foreground }}
            value={val}
            onChangeText={setVal}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            selectTextOnFocus
          />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              style={{ flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: colors.secondary }}
              onPress={onClose}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.mutedForeground }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: colors.purple }}
              onPress={() => { onSave(val.trim()); onClose(); }}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.primaryForeground }}>Save</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* Main Screen */

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const st = React.useMemo(() => makeSettingsStyles(), []);
  const { javaUrl, pythonUrl, setJavaUrl, setPythonUrl } = useApiConfig();
  const { user, logout } = useAuth();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [editingJava, setEditingJava] = useState(false);
  const [editingPython, setEditingPython] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 80;

  const isCounter = user?.role === "counter";
  const isKarigar = user?.role === "karigar";

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    logout().catch(() => {});
    router.replace("/login");
  };

  const truncateUrl = (url: string) => {
    const clean = url.replace(/^https?:\/\//, "");
    return clean.length > 22 ? clean.slice(0, 22) + "…" : clean;
  };

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={[st.content, { paddingTop: topPad + 16, paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={[st.profileCard, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}>
          <View style={[st.avatar, { backgroundColor: colors.purple + "22", borderColor: colors.purple + "50" }]}>
            <Feather
              name={isCounter ? "shopping-bag" : "scissors"}
              size={26}
              color={colors.purple}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[st.profileName, { color: colors.foreground }]}>
              {user?.username ?? "User"}
            </Text>
            <View style={[st.roleBadge, { backgroundColor: colors.purple + "18", borderColor: colors.purple + "30" }]}>
              <Text style={[st.roleBadgeText, { color: colors.purple }]}>
                {isCounter ? "Counter Staff" : "Karigar"}
              </Text>
            </View>
          </View>
          <Feather name="edit-2" size={16} color={colors.mutedForeground} />
        </View>

        {/* Account */}
        <SectionHeader title="ACCOUNT" colors={colors} />
        <RowGroup>
          <Row
            icon="user"
            iconBg="#5856D6"
            label="Profile"
            value={user?.username}
            onPress={() => Alert.alert("Coming soon", "Profile editing will be available when connected to the backend.")}
            colors={colors}
          />
          <Row
            icon="lock"
            iconBg="#FF9500"
            label="Change Password"
            onPress={() => Alert.alert("Coming soon", "Password change will be available when connected to the backend.")}
            colors={colors}
          />
          {isCounter && (
            <Row
              icon="users"
              iconBg="#34C759"
              label="Manage Staff"
              onPress={() => Alert.alert("Coming soon", "Staff management will be available in a future update.")}
              colors={colors}
            />
          )}
        </RowGroup>

        {/* Workspace — Counter-specific */}
        {isCounter && (
          <>
            <SectionHeader title="COUNTER WORKSPACE" colors={colors} />
            <RowGroup>
              <Row
                icon="clipboard"
                iconBg="#007AFF"
                label="Order History"
                onPress={() => Alert.alert("Coming soon", "Order history will be available when connected to the backend.")}
                colors={colors}
              />
              <Row
                icon="tag"
                iconBg="#FF3B30"
                label="Token Format"
                value="4-Digit"
                onPress={() => Alert.alert("Token Format", "Tokens are always 4-digit numbers generated by the server.")}
                colors={colors}
              />
              <Row
                icon="file-text"
                iconBg="#5856D6"
                label="Measurement Units"
                value="Inches"
                onPress={() => Alert.alert("Units", "Measurement unit selection coming soon.")}
                colors={colors}
              />
            </RowGroup>
          </>
        )}

        {/* Workspace — Karigar-specific */}
        {isKarigar && (
          <>
            <SectionHeader title="KARIGAR WORKSPACE" colors={colors} />
            <RowGroup>
              <Row
                icon="upload"
                iconBg="#007AFF"
                label="Upload History"
                onPress={() => Alert.alert("Coming soon", "Upload history will be available when connected to the backend.")}
                colors={colors}
              />
              <Row
                icon="image"
                iconBg="#FF9500"
                label="Photo Quality"
                value="85%"
                onPress={() => Alert.alert("Photo Quality", "Quality setting coming soon.")}
                colors={colors}
              />
              <Row
                icon="alert-circle"
                iconBg="#FF3B30"
                label="Max Upload Size"
                value="5 MB"
                showChevron={false}
                colors={colors}
              />
            </RowGroup>
          </>
        )}

        {/* Preferences */}
        <SectionHeader title="PREFERENCES" colors={colors} />
        <RowGroup>
          <Row
            icon="bell"
            iconBg="#FF9500"
            label="Notifications"
            showChevron={false}
            rightNode={
              <Switch
                value={notificationsEnabled}
                onValueChange={(v) => {
                  setNotificationsEnabled(v);
                  Haptics.selectionAsync();
                }}
                trackColor={{ false: colors.border, true: colors.purple }}
                thumbColor="#fff"
              />
            }
            colors={colors}
          />
          <Row
            icon="zap"
            iconBg="#5856D6"
            label="Haptic Feedback"
            showChevron={false}
            rightNode={
              <Switch
                value={hapticEnabled}
                onValueChange={(v) => {
                  setHapticEnabled(v);
                  Haptics.selectionAsync();
                }}
                trackColor={{ false: colors.border, true: colors.purple }}
                thumbColor="#fff"
              />
            }
            colors={colors}
          />
        </RowGroup>

        {/* Server Config */}
        <SectionHeader title="SERVER CONFIGURATION" colors={colors} />
        <RowGroup>
          {isCounter && (
            <Row
              icon="server"
              iconBg="#34C759"
              label="Order Server (Java)"
              value={truncateUrl(javaUrl)}
              onPress={() => setEditingJava(true)}
              colors={colors}
            />
          )}
          <Row
            icon="database"
            iconBg="#007AFF"
            label="Media Server (Python)"
            value={truncateUrl(pythonUrl)}
            onPress={() => setEditingPython(true)}
            colors={colors}
          />
          <Row
            icon="activity"
            iconBg="#5856D6"
            label="Test Connection"
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              const ok = await pingServer(javaUrl);
              Alert.alert(
                ok ? "Connected" : "Connection Failed",
                ok
                  ? `Successfully connected to ${javaUrl}`
                  : `Could not reach ${javaUrl}. Check the URL and ensure the server is running.`
              );
            }}
            colors={colors}
          />
          <Row
            icon="refresh-cw"
            iconBg="#8E8E93"
            label="Reset to Defaults"
            onPress={() =>
              Alert.alert("Reset URLs", "Restore default server addresses?", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Reset",
                  style: "destructive",
                  onPress: async () => {
                    await setJavaUrl("https://tailor-api-98x4.onrender.com");
                    await setPythonUrl("http://127.0.0.1:8000");
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  },
                },
              ])
            }
            colors={colors}
          />
        </RowGroup>

        {/* Support */}
        <SectionHeader title="SUPPORT" colors={colors} />
        <RowGroup>
          <Row
            icon="help-circle"
            iconBg="#007AFF"
            label="Help & Documentation"
            onPress={() => Alert.alert("Help", "Documentation coming soon.")}
            colors={colors}
          />
          <Row
            icon="message-circle"
            iconBg="#34C759"
            label="Contact Support"
            onPress={() => Alert.alert("Support", "Contact your shop manager for support.")}
            colors={colors}
          />
          <Row
            icon="info"
            iconBg="#8E8E93"
            label="App Version"
            value="1.0.0"
            showChevron={false}
            colors={colors}
          />
        </RowGroup>

        {/* Sign Out */}
        <View style={st.signOutSection}>
          <TouchableOpacity
            style={[st.signOutBtn, { backgroundColor: colors.destructive + "18", borderColor: colors.destructive + "40" }]}
            onPress={handleLogout}
            activeOpacity={0.75}
          >
            <Feather name="log-out" size={18} color={colors.destructive} />
            <Text style={[st.signOutText, { color: colors.destructive }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* URL edit modals */}
      <UrlModal
        visible={editingJava}
        title="Order Server URL"
        subtitle="Spring Boot backend — port 8080"
        initialValue={javaUrl}
        onClose={() => setEditingJava(false)}
        onSave={async (v) => { await setJavaUrl(v); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
        colors={colors}
      />
      <UrlModal
        visible={editingPython}
        title="Media Server URL"
        subtitle="FastAPI backend — port 8000"
        initialValue={pythonUrl}
        onClose={() => setEditingPython(false)}
        onSave={async (v) => { await setPythonUrl(v); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
        colors={colors}
      />
    </>
  );
}

/* Styles */

function makeSettingsStyles() {
  return StyleSheet.create({
    content: {
      paddingHorizontal: 16,
      gap: 0,
    },
    sectionHeader: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 11,
      letterSpacing: 1.4,
      marginTop: 28,
      marginBottom: 8,
      marginLeft: 4,
    },
    group: {
      borderRadius: 14,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: "transparent",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 13,
      gap: 12,
      minHeight: 52,
    },
    iconWrap: {
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    rowLabel: {
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      flex: 1,
    },
    rowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
      maxWidth: 160,
    },
    rowValue: {
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      flexShrink: 1,
    },
    profileCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      marginBottom: 4,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
    },
    profileName: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 17,
      marginBottom: 4,
    },
    roleBadge: {
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 100,
      borderWidth: 1,
    },
    roleBadgeText: {
      fontFamily: "Inter_500Medium",
      fontSize: 12,
    },
    signOutSection: {
      marginTop: 32,
      marginBottom: 8,
    },
    signOutBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      paddingVertical: 15,
      borderRadius: 14,
      borderWidth: 1,
    },
    signOutText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 16,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.65)",
      justifyContent: "flex-end",
    },
    modalCard: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      padding: 24,
      paddingBottom: 36,
    },
    modalHandle: {
      width: 36,
      height: 4,
      backgroundColor: "#444",
      borderRadius: 2,
      alignSelf: "center",
      marginBottom: 20,
    },
    modalTitle: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 17,
      marginBottom: 4,
    },
    modalSub: {
      fontFamily: "Inter_400Regular",
      fontSize: 13,
      marginBottom: 16,
    },
    modalInput: {
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      marginBottom: 20,
    },
    modalButtons: {
      flexDirection: "row",
      gap: 12,
    },
    modalBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
    },
    modalBtnText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 15,
    },
  });
}
