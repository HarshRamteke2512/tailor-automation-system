import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

const isWeb = Platform.OS === "web";
const blurStyle = isWeb ? { backdropFilter: "blur(12px)" as any } : {};

interface Measurements {
  chest?: number | null;
  waist?: number | null;
  hip?: number | null;
  shoulder?: number | null;
  sleeve?: number | null;
  shirt_length?: number | null;
  trouser_length?: number | null;
  neck?: number | null;
  notes?: string | null;
}

interface OrderData {
  token: number;
  customer_name: string;
  phone_number?: string;
  garment_type: string;
  garment_style?: string;
  status: string;
  created_at?: string;
  measurements?: Measurements;
}

const SIDEBAR_W = 280;

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  pending:     { label: "Pending",     color: "#F59E0B", bg: "#F59E0B20" },
  in_progress: { label: "In Progress", color: "#4A82B8", bg: "#4A82B820" },
  completed:   { label: "Completed",   color: "#10B981", bg: "#10B98120" },
  delivered:   { label: "Delivered",   color: "#8A8A8E", bg: "#8A8A8E20" },
};

const MEASUREMENT_META: { key: keyof Measurements; label: string; suffix: string }[] = [
  { key: "chest",         label: "Chest",        suffix: '"' },
  { key: "waist",         label: "Waist",        suffix: '"' },
  { key: "hip",           label: "Hip",          suffix: '"' },
  { key: "shoulder",      label: "Shoulder",     suffix: '"' },
  { key: "sleeve",        label: "Sleeve",       suffix: '"' },
  { key: "neck",          label: "Neck",         suffix: '"' },
  { key: "shirt_length",  label: "Shirt Length", suffix: '"' },
  { key: "trouser_length",label: "Trouser Lenth",suffix: '"' },
];

const DEMO_ORDER: OrderData = {
  token: 1042,
  customer_name: "Arjun Sharma",
  phone_number: "+91 98765 43210",
  garment_type: "Suit",
  garment_style: "Double-breasted, peak lapel, navy fabric",
  status: "pending",
  created_at: new Date().toISOString(),
  measurements: {
    chest: 42, waist: 36, hip: 40,
    shoulder: 18, sleeve: 25, shirt_length: 30,
    trouser_length: 42, neck: 16,
    notes: "Slight chest alteration needed. Customer prefers slim cut. Extra buttons requested for backup.",
  },
};

function statusMeta(status?: string) {
  return STATUS_META[status ?? "pending"] ?? STATUS_META.pending;
}

function formatPhone(phone?: string) {
  if (!phone) return "";
  return phone;
}

function OrderHeader({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  const meta = statusMeta(order.status);
  return (
    <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }, blurStyle]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Feather name="arrow-left" size={18} color={colors.mutedForeground} />
        <Text style={[styles.backText, { color: colors.mutedForeground }]}>Back</Text>
      </TouchableOpacity>

      <View style={styles.headerCenter}>
        <Text style={[styles.headerToken, { color: colors.foreground }]}>
          Token #{order.token}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: meta.bg, borderColor: meta.color }]}>
          <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
          <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
        </View>
      </View>

      <Text style={[styles.headerName, { color: colors.foreground }]}>{order.customer_name}</Text>
    </View>
  );
}

function CustomerCard({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  const initials = order.customer_name.split(" ").map(n => n[0]).join("").toUpperCase();
  const meta = statusMeta(order.status);
  return (
    <View style={[styles.customerCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }, blurStyle]}>
      <View style={[styles.avatarCircle, { backgroundColor: colors.amber + "25", borderColor: colors.amber + "50" }]}>
        <Text style={[styles.avatarText, { color: colors.amber }]}>{initials}</Text>
      </View>
      <Text style={[styles.customerName, { color: colors.foreground }]}>{order.customer_name}</Text>
      {order.phone_number ? (
        <Text style={[styles.customerPhone, { color: colors.mutedForeground }]}>
          <Feather name="phone" size={12} color={colors.mutedForeground} /> {formatPhone(order.phone_number)}
        </Text>
      ) : null}
      <View style={styles.tokenRow}>
        <Text style={[styles.tokenLabel, { color: colors.mutedForeground }]}>Token</Text>
        <Text style={[styles.tokenValue, { color: colors.amber }]}>#{order.token}</Text>
      </View>
      <View style={[styles.statusRow, { backgroundColor: meta.bg, borderColor: meta.color + "40" }]}>
        <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
        <Text style={[styles.statusLabel, { color: meta.color }]}>{meta.label}</Text>
      </View>
    </View>
  );
}

function GarmentSpecs({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.garmentCard, { borderColor: colors.border }]}>
      <Text style={[styles.sectionTitleSmall, { color: colors.amber }]}>Garment Specifications</Text>
      <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>Type</Text>
        <Text style={[styles.specValue, { color: colors.foreground }]}>{order.garment_type}</Text>
      </View>
      <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>Style</Text>
        <Text style={[styles.specValue, { color: colors.foreground }]}>{order.garment_style || "—"}</Text>
      </View>
      <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>Created</Text>
        <Text style={[styles.specValue, { color: colors.foreground }]}>
          {order.created_at ? new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
        </Text>
      </View>
    </View>
  );
}

function MeasurementGrid({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.measCard, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}>
      <Text style={[styles.sectionTitle, { color: colors.amber }]}>
        <Feather name="maximize" size={16} color={colors.amber} />{"  "}
        Measurements
      </Text>
      <View style={styles.measGrid}>
        {MEASUREMENT_META.map(({ key, label, suffix }) => {
          const val = order.measurements?.[key];
          return (
            <View key={key} style={[styles.measCell, { borderColor: colors.borderLight }]}>
              <Text style={[styles.measLabel, { color: colors.mutedForeground }]}>{label}</Text>
              <Text style={[styles.measValue, { color: colors.foreground }]}>
                {val != null ? `${val}${suffix}` : "—"}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function NotesAndFabric({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  const [fabricError, setFabricError] = useState(false);
  return (
    <View style={styles.notesFabricRow}>
      <View style={[styles.notesCard, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}>
        <Text style={[styles.sectionTitle, { color: colors.amber }]}>
          <Feather name="file-text" size={16} color={colors.amber} />{"  "}
          Customer Notes
        </Text>
        <Text style={[styles.notesText, { color: colors.foreground }]}>
          {order.measurements?.notes || "No notes provided."}
        </Text>
      </View>

      <View style={[styles.fabricCard, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}>
        <Text style={[styles.sectionTitle, { color: colors.amber }]}>
          <Feather name="image" size={16} color={colors.amber} />{"  "}
          Fabric Photo
        </Text>
        <View style={[styles.fabricPreview, { backgroundColor: colors.cardElevated, borderColor: colors.borderLight }]}>
          {fabricError ? (
            <View style={styles.fabricPlaceholder}>
              <Feather name="camera-off" size={24} color={colors.mutedForeground} />
              <Text style={[styles.fabricPlaceholderText, { color: colors.mutedForeground }]}>No photo</Text>
            </View>
          ) : (
            <Image
              source={{ uri: "https://placehold.co/400x400/1A2235/C9A84C?text=Fabric" }}
              style={styles.fabricImage}
              resizeMode="cover"
              onError={() => setFabricError(true)}
            />
          )}
        </View>
      </View>
    </View>
  );
}

function ActionDock({ order, colors }: { order: OrderData; colors: ReturnType<typeof useColors> }) {
  const startDisabled = order.status === "in_progress" || order.status === "completed" || order.status === "delivered";
  const completeDisabled = order.status === "completed" || order.status === "delivered" || order.status === "pending";
  return (
    <View style={[styles.dock, { backgroundColor: colors.cardElevated, borderTopColor: colors.border }, blurStyle]}>
      <View style={styles.dockInner}>
        <TouchableOpacity
          style={[
            styles.dockBtn,
            styles.dockBtnPrimary,
            { backgroundColor: colors.amber },
            startDisabled && { backgroundColor: colors.border, opacity: 0.5 },
          ]}
          disabled={startDisabled}
          activeOpacity={0.85}
        >
          <Feather name="play" size={16} color={colors.primaryForeground} />
          <Text style={[styles.dockBtnText, { color: colors.primaryForeground }]}>Start Working</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dockBtn,
            styles.dockBtnSecondary,
            { borderColor: colors.amber },
            completeDisabled && { borderColor: colors.border, opacity: 0.5 },
          ]}
          disabled={completeDisabled}
          activeOpacity={0.85}
        >
          <Feather name="check-circle" size={16} color={completeDisabled ? colors.mutedForeground : colors.amber} />
          <Text style={[styles.dockBtnText, { color: completeDisabled ? colors.mutedForeground : colors.amber }]}>
            Mark Complete
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function OrderDetailScreen() {
  const colors = useColors();
  const order = DEMO_ORDER;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <OrderHeader order={order} colors={colors} />

      <View style={styles.body}>
        <View style={[styles.sidebar, { backgroundColor: colors.card, borderRightColor: colors.border }, blurStyle]}>
          <ScrollView contentContainerStyle={styles.sidebarScroll} showsVerticalScrollIndicator={false}>
            <CustomerCard order={order} colors={colors} />
            <GarmentSpecs order={order} colors={colors} />
          </ScrollView>
        </View>

        <View style={styles.main}>
          <ScrollView contentContainerStyle={styles.mainScroll} showsVerticalScrollIndicator={false}>
            <MeasurementGrid order={order} colors={colors} />
            <NotesAndFabric order={order} colors={colors} />
          </ScrollView>
        </View>
      </View>

      <ActionDock order={order} colors={colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingTop: Platform.OS === "web" ? 0 : 0,
  },

  /* ── Header ── */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    height: 64,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  backText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  headerToken: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    letterSpacing: -0.3,
  },
  headerName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    letterSpacing: 0.2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },

  /* ── Body ── */
  body: {
    flex: 1,
    flexDirection: "row",
  },

  /* ── Sidebar ── */
  sidebar: {
    width: SIDEBAR_W,
    borderRightWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  sidebarScroll: {
    gap: 20,
  },

  /* ── Main ── */
  main: {
    flex: 1,
    minWidth: 0,
  },
  mainScroll: {
    padding: 24,
    gap: 24,
    maxWidth: 960,
  },

  /* ── Customer Card ── */
  customerCard: {
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  avatarText: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  customerName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    textAlign: "center",
  },
  customerPhone: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
  },
  tokenRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tokenLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  tokenValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  /* ── Garment Specs ── */
  garmentCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 0,
  },
  sectionTitleSmall: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  specLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  specValue: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    textAlign: "right",
    flex: 1,
    marginLeft: 16,
  },

  /* ── Section Title ── */
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    letterSpacing: 0.3,
    marginBottom: 16,
  },

  /* ── Measurement Grid ── */
  measCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
  },
  measGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 0,
    marginHorizontal: -1,
  },
  measCell: {
    width: "33.333%",
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  measLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  measValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    letterSpacing: -0.3,
  },

  /* ── Notes + Fabric ── */
  notesFabricRow: {
    flexDirection: "row",
    gap: 24,
  },
  notesCard: {
    flex: 1,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 200,
  },
  notesText: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 24,
  },
  fabricCard: {
    width: 220,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  fabricPreview: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  fabricImage: {
    width: "100%",
    height: "100%",
  },
  fabricPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  fabricPlaceholderText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },

  /* ── Action Dock ── */
  dock: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  dockInner: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 16,
    maxWidth: 960,
    alignSelf: "flex-end",
  },
  dockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  dockBtnPrimary: {},
  dockBtnSecondary: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
  },
  dockBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
