import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useOrdersQuery, useUpdateStatusMutation, type OrderItem } from "@/context/OrderContext";

const isWeb = Platform.OS === "web";
const blurStyle = isWeb ? { backdropFilter: "blur(12px)" as any } : {};

/* Demo Data */

const DEMO_TOKENS: OrderItem[] = [
  {
    id: 1, token: 1042,
    customer_name: "Arjun Sharma", phone_number: "+91 98765 43210",
    garment_type: "Suit", garments: [{ type: "Suit", quantity: 1 }], garment_style: "Double-breasted, peak lapel, navy fabric",
    status: "pending", created_at: new Date().toISOString(),
    measurements: { chest: 42, waist: 36, hip: 40, shoulder: 18, sleeve: 25, shirt_length: 30, trouser_length: 42, neck: 16, notes: "Slight chest alteration needed. Customer prefers slim cut." },
  },
  {
    id: 2, token: 1043,
    customer_name: "Rajesh Gupta", phone_number: "+91 91234 56789",
    garment_type: "Sherwani", garments: [{ type: "Sherwani", quantity: 1 }], garment_style: "Off-white, embroidered collar",
    status: "in_progress", created_at: new Date(Date.now() - 3600000).toISOString(),
    measurements: { chest: 44, waist: 38, hip: 42, shoulder: 19, sleeve: 26, shirt_length: 48, neck: 17, notes: "Embroidery on collar and cuffs. Rush order — deliver by Thursday." },
  },
  {
    id: 3, token: 1044,
    customer_name: "Meena Iyer", phone_number: "+91 99887 76655",
    garment_type: "Kurta", garments: [{ type: "Kurta", quantity: 1 }], garment_style: "Cotton, sky blue",
    status: "pending", created_at: new Date(Date.now() - 7200000).toISOString(),
    measurements: { chest: 38, waist: 32, hip: 38, shoulder: 16, sleeve: 22, shirt_length: 44, neck: 14 },
  },
  {
    id: 4, token: 1045,
    customer_name: "Vikram Nair", phone_number: "+91 97654 32109",
    garment_type: "Trouser", garments: [{ type: "Trouser", quantity: 1 }], garment_style: "Charcoal grey, pleated front",
    status: "completed", created_at: new Date(Date.now() - 86400000).toISOString(),
    measurements: { waist: 34, hip: 40, trouser_length: 40, notes: "1 inch hem allowance." },
  },
];

/* Constants */

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  pending:     { label: "Pending",     color: "#D4A047", bg: "#D4A04720" },
  in_progress: { label: "In Progress", color: "#4A82B8", bg: "#4A82B820" },
  completed:   { label: "Completed",   color: "#3CB371", bg: "#3CB37120" },
  delivered:   { label: "Delivered",   color: "#8A8A8E", bg: "#8A8A8E20" },
};

function statusMeta(status?: string) {
  return STATUS_META[status ?? "pending"] ?? STATUS_META.pending;
}

function formatTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diffH = Math.round((now.getTime() - d.getTime()) / 3600000);
  if (diffH < 1) return "Just now";
  if (diffH < 24) return `${diffH}h ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function MeasurementRow({ label, value, colors }: { label: string; value?: number | null; colors: ReturnType<typeof useColors> }) {
  if (value == null) return null;
  const mrs = makeMrStyles();
  return (
    <View style={[mrs.row, { borderBottomColor: colors.border }]}>
      <Text style={[mrs.label, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[mrs.value, { color: colors.foreground }]}>{value}"</Text>
    </View>
  );
}

function makeMrStyles() {
  return StyleSheet.create({
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1 },
    label: { fontFamily: "Inter_400Regular", fontSize: 14 },
    value: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  });
}

interface OrderDetailModalProps {
  order: OrderItem;
  onClose: () => void;
  onStatusUpdated: (id: number, status: string) => void;
  colors: ReturnType<typeof useColors>;
}

function OrderDetailModal({ order: initialOrder, onClose, onStatusUpdated, colors }: OrderDetailModalProps) {
  const [order, setOrder] = useState(initialOrder);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ newStatus: string; label: string; message: string } | null>(null);

  React.useEffect(() => { setPhotoError(false); }, [order.token]);
  const insets = useSafeAreaInsets();
  const dms = React.useMemo(() => makeDmStyles(), []);

  const s = statusMeta(order.status);
  const m = order.measurements;

  const updateStatus = (newStatus: string) => {
    setUpdatingStatus(newStatus);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOrder((prev) => ({ ...prev, status: newStatus }));
    onStatusUpdated(order.id, newStatus);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setUpdatingStatus(null);
  };

  const confirmStatusChange = (newStatus: string, label: string, message: string) => {
    setConfirmAction({ newStatus, label, message });
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={dms.overlay} onPress={onClose} />
      <View
        style={[
          dms.sheet,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
            paddingBottom: insets.bottom + 24,
          },
        ]}
      >
        {/* Handle + close */}
        <View style={dms.topRow}>
          <View style={[dms.handle, { backgroundColor: colors.border }]} />
          <TouchableOpacity onPress={onClose} style={[dms.closeBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 0 }}>

          {/* Token Hero */}
          <View style={[dms.hero, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <View style={dms.heroLeft}>
              <View style={[dms.tokenBig, { backgroundColor: colors.amber + "18", borderColor: colors.amber + "40" }]}>
                <Text style={[dms.tokenNum, { color: colors.amber }]}>{order.token}</Text>
                <Text style={[dms.tokenWord, { color: colors.amberDim }]}>TOKEN</Text>
              </View>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={[dms.statusBadge, { backgroundColor: s.bg }]}>
                <View style={[dms.statusDot, { backgroundColor: s.color }]} />
                <Text style={[dms.statusText, { color: s.color }]}>{s.label}</Text>
              </View>
              <Text style={[dms.heroName, { color: colors.foreground }]}>{order.customer_name}</Text>
              {order.phone_number && (
                <View style={dms.phoneRow}>
                  <Feather name="phone" size={12} color={colors.mutedForeground} />
                  <Text style={[dms.phoneText, { color: colors.mutedForeground }]}>{order.phone_number}</Text>
                </View>
              )}
              <Text style={[dms.heroTime, { color: colors.mutedForeground }]}>
                Created {formatTime(order.created_at)}
              </Text>
            </View>
          </View>

          {/* Clothes */}
          <View style={[dms.section, { borderBottomColor: colors.border }]}>
            <Text style={[dms.sectionTitle, { color: colors.amber }]}>CLOTHES</Text>
            {(order.garments ?? []).length > 0 ? order.garments.map((g, i) => (
              <View key={i} style={[dms.garmentRow, { marginBottom: i < order.garments.length - 1 ? 8 : 0 }]}>
                <View style={[dms.garmentIcon, { backgroundColor: colors.amber + "18" }]}>
                  <Feather name="scissors" size={16} color={colors.amber} />
                </View>
                <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={[dms.garmentType, { color: colors.foreground }]}>{g.type}</Text>
                  <Text style={[dms.garmentStyle, { color: colors.mutedForeground }]}>×{g.quantity}</Text>
                </View>
              </View>
            )) : (
              <View style={dms.garmentRow}>
                <View style={[dms.garmentIcon, { backgroundColor: colors.amber + "18" }]}>
                  <Feather name="scissors" size={16} color={colors.amber} />
                </View>
                <Text style={[dms.garmentType, { color: colors.foreground }]}>{order.garment_type}</Text>
              </View>
            )}
            {order.garment_style && (
              <Text style={[dms.garmentStyle, { color: colors.mutedForeground, marginTop: 8 }]}>{order.garment_style}</Text>
            )}
          </View>

          {/* Measurements */}
          {m && Object.values(m).some((v) => v != null && v !== "") && (
            <View style={[dms.section, { borderBottomColor: colors.border }]}>
              <Text style={[dms.sectionTitle, { color: colors.amber }]}>MEASUREMENTS (inches)</Text>
              <MeasurementRow label="Chest" value={m.chest} colors={colors} />
              <MeasurementRow label="Waist" value={m.waist} colors={colors} />
              <MeasurementRow label="Hip" value={m.hip} colors={colors} />
              <MeasurementRow label="Shoulder" value={m.shoulder} colors={colors} />
              <MeasurementRow label="Sleeve Length" value={m.sleeve} colors={colors} />
              <MeasurementRow label="Shirt / Kurta Length" value={m.shirt_length} colors={colors} />
              <MeasurementRow label="Trouser Length" value={m.trouser_length} colors={colors} />
              <MeasurementRow label="Neck" value={m.neck} colors={colors} />
              {m.notes && (
                <View style={[dms.notesBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Feather name="file-text" size={14} color={colors.amber} />
                  <Text style={[dms.notesText, { color: colors.foreground }]}>{m.notes}</Text>
                </View>
              )}
            </View>
          )}

          {/* Fabric Photo */}
          <View style={[dms.section, { borderBottomColor: colors.border }]}>
            <Text style={[dms.sectionTitle, { color: colors.amber }]}>FABRIC PHOTO</Text>
            {order.fabricPhoto && !photoError ? (
              <Image
                source={{ uri: order.fabricPhoto }}
                style={dms.fabricPhoto}
                resizeMode="cover"
                onError={() => setPhotoError(true)}
              />
            ) : (
              <View style={dms.photoPlaceholder}>
                <Feather name="camera-off" size={24} color={colors.mutedForeground} />
                <Text style={[dms.photoPlaceholderText, { color: colors.mutedForeground }]}>No photo uploaded</Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={[dms.section, { borderBottomColor: "transparent" }]}>
            <Text style={[dms.sectionTitle, { color: colors.amber }]}>ACTIONS</Text>
            <View style={dms.actionGrid}>

              {/* Mark Complete */}
              {order.status !== "completed" && order.status !== "delivered" && (
                <TouchableOpacity
                  style={[
                    dms.actionBtn,
                    { backgroundColor: "#10B98118", borderColor: "#10B98140" },
                    updatingStatus === "completed" && { opacity: 0.6 },
                  ]}
                  onPress={() =>
                    confirmStatusChange(
                      "completed",
                      "Mark as Completed",
                      `Mark token ${order.token} (${order.customer_name}) as completed?`
                    )
                  }
                  disabled={updatingStatus !== null}
                  activeOpacity={0.8}
                >
                  {updatingStatus === "completed"
                    ? <ActivityIndicator color="#10B981" size="small" />
                    : <Feather name="check-circle" size={22} color="#10B981" />
                  }
                  <Text style={[dms.actionBtnLabel, { color: "#10B981" }]}>Mark Complete</Text>
                  <Text style={[dms.actionBtnSub, { color: "#10B98199" }]}>Stitching done</Text>
                </TouchableOpacity>
              )}

              {/* Mark Delivered */}
              {order.status !== "delivered" && (
                <TouchableOpacity
                  style={[
                    dms.actionBtn,
                    { backgroundColor: "#4A82B818", borderColor: "#4A82B840" },
                    updatingStatus === "delivered" && { opacity: 0.6 },
                  ]}
                  onPress={() =>
                    confirmStatusChange(
                      "delivered",
                      "Mark as Delivered",
                      `Mark token ${order.token} (${order.customer_name}) as delivered to the customer?`
                    )
                  }
                  disabled={updatingStatus !== null}
                  activeOpacity={0.8}
                >
                  {updatingStatus === "delivered"
                    ? <ActivityIndicator color="#4A82B8" size="small" />
                    : <Feather name="package" size={22} color="#4A82B8" />
                  }
                  <Text style={[dms.actionBtnLabel, { color: "#4A82B8" }]}>Mark Delivered</Text>
                  <Text style={[dms.actionBtnSub, { color: "#4A82B899" }]}>Given to customer</Text>
                </TouchableOpacity>
              )}

              {/* Mark In Progress (if still pending) */}
              {order.status === "pending" && (
                <TouchableOpacity
                  style={[
                    dms.actionBtn,
                    { backgroundColor: "#D4A04718", borderColor: "#D4A04740" },
                    updatingStatus === "in_progress" && { opacity: 0.6 },
                  ]}
                  onPress={() =>
                    confirmStatusChange(
                      "in_progress",
                      "Start Working",
                      `Mark token ${order.token} as in progress?`
                    )
                  }
                  disabled={updatingStatus !== null}
                  activeOpacity={0.8}
                >
                  {updatingStatus === "in_progress"
                    ? <ActivityIndicator color="#D4A047" size="small" />
                    : <Feather name="scissors" size={22} color="#D4A047" />
                  }
                  <Text style={[dms.actionBtnLabel, { color: "#D4A047" }]}>Start Working</Text>
                  <Text style={[dms.actionBtnSub, { color: "#D4A04799" }]}>Begin stitching</Text>
                </TouchableOpacity>
              )}

              {/* Already delivered — final state */}
              {order.status === "delivered" && (
                <View style={[dms.actionBtn, dms.actionBtnDone, { backgroundColor: "#8A8A8E18", borderColor: "#8A8A8E40" }]}>
                  <Feather name="check-circle" size={22} color="#8A8A8E" />
                  <Text style={[dms.actionBtnLabel, { color: "#8A8A8E" }]}>Delivered</Text>
                  <Text style={[dms.actionBtnSub, { color: "#8A8A8E99" }]}>Order complete</Text>
                </View>
              )}
            </View>
          </View>

        </ScrollView>
      </View>

      {/* Confirm action modal */}
      <Modal visible={confirmAction !== null} transparent animationType="fade" onRequestClose={() => setConfirmAction(null)}>
        <Pressable style={dms.confirmOverlay} onPress={() => setConfirmAction(null)}>
          <Pressable
            style={[dms.confirmCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {}}
          >
            <Text style={[dms.confirmTitle, { color: colors.foreground }]}>
              {confirmAction?.label}
            </Text>
            <Text style={[dms.confirmMsg, { color: colors.mutedForeground }]}>
              {confirmAction?.message}
            </Text>
            <View style={dms.confirmBtns}>
              <TouchableOpacity
                style={[dms.confirmBtn, { backgroundColor: colors.secondary }]}
                onPress={() => setConfirmAction(null)}
              >
                <Text style={[dms.confirmBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[dms.confirmBtn, { backgroundColor: colors.amber }]}
                onPress={() => {
                  const a = confirmAction!;
                  setConfirmAction(null);
                  updateStatus(a.newStatus);
                }}
              >
                <Text style={[dms.confirmBtnText, { color: colors.primaryForeground }]}>
                  {confirmAction?.label}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}

/* Token Card */

interface TokenCardProps {
  order: OrderItem;
  onPress: (order: OrderItem) => void;
  colors: ReturnType<typeof useColors>;
}

function TokenCard({ order, onPress, colors }: TokenCardProps) {
  const s = statusMeta(order.status);
  const tcs = React.useMemo(() => makeTcStyles(), []);
  return (
    <TouchableOpacity
      style={[tcs.card, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(order); }}
      activeOpacity={0.78}
    >
      <View style={[tcs.tokenBadge, { backgroundColor: colors.amber + "16", borderColor: colors.amber + "35" }]}>
        <Text style={[tcs.tokenNum, { color: colors.amber }]}>{order.token}</Text>
        <Text style={[tcs.tokenLabel, { color: colors.amberDim }]}>TOKEN</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[tcs.name, { color: colors.foreground }]} numberOfLines={1}>{order.customer_name}</Text>
        <View style={tcs.metaRow}>
          <Feather name="scissors" size={11} color={colors.mutedForeground} />
          <Text style={[tcs.meta, { color: colors.mutedForeground }]} numberOfLines={1}>
            {(order.garments ?? []).length > 0
              ? order.garments.map((g) => `${g.type}${g.quantity > 1 ? `×${g.quantity}` : ""}`).join(", ")
              : order.garment_type}
          </Text>
        </View>
        <Text style={[tcs.time, { color: colors.mutedForeground }]}>{formatTime(order.created_at)}</Text>
      </View>
      <View style={tcs.right}>
        <View style={[tcs.statusBadge, { backgroundColor: s.bg }]}>
          <Text style={[tcs.statusText, { color: s.color }]}>{s.label}</Text>
        </View>
        <Feather name="chevron-right" size={16} color={colors.border} />
      </View>
    </TouchableOpacity>
  );
}

const NUMPAD_KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["⌫", "0", "✕"],
];

function Numpad({ onKeyPress, onDone, colors }: { onKeyPress: (key: string) => void; onDone: () => void; colors: ReturnType<typeof useColors> }) {
  const ns = React.useMemo(() => makeNsStyles(), []);
  return (
    <View style={[ns.wrapper, { backgroundColor: colors.cardElevated, borderColor: colors.border }, blurStyle]}>
      <View style={ns.inner}>
        <View style={ns.indicator}>
          <View style={[ns.indicatorBar, { backgroundColor: colors.amber + "60" }]} />
        </View>
        {NUMPAD_KEYS.map((row, ri) => (
          <View key={ri} style={ns.row}>
            {row.map((key) => {
              const isBackspace = key === "⌫";
              const isClear = key === "✕";
              const isAction = isBackspace || isClear;
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    ns.key,
                    isAction ? ns.actionKey : { backgroundColor: colors.card, borderColor: colors.border },
                    isAction && { backgroundColor: "transparent" },
                  ]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onKeyPress(key); }}
                  activeOpacity={0.7}
                >
                  {isBackspace ? (
                    <Feather name="delete" size={18} color={colors.mutedForeground} />
                  ) : isClear ? (
                    <Feather name="x" size={18} color={colors.mutedForeground} />
                  ) : (
                    <Text style={[ns.keyText, { color: colors.foreground }]}>{key}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
      <View style={[ns.footer, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[ns.doneBtn, { backgroundColor: colors.amber }]}
          onPress={onDone}
          activeOpacity={0.8}
        >
          <Text style={[ns.doneText, { color: colors.primaryForeground }]}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function makeNsStyles() {
  return StyleSheet.create({
    wrapper: {
      marginHorizontal: 16,
      marginTop: 10,
      borderRadius: 18,
      borderWidth: 1,
      overflow: "hidden",
    },
    inner: {
      padding: 12,
      paddingBottom: 4,
    },
    indicator: {
      alignItems: "center",
      paddingBottom: 10,
    },
    indicatorBar: {
      width: 32,
      height: 3,
      borderRadius: 2,
    },
    row: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
    },
    key: {
      flex: 1,
      height: 58,
      borderRadius: 14,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    actionKey: {
      borderWidth: 0,
    },
    keyText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 22,
      letterSpacing: 0.5,
    },
    footer: {
      borderTopWidth: 1,
      padding: 12,
      paddingTop: 8,
    },
    doneBtn: {
      borderRadius: 12,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    doneText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 15,
    },
  });
}

export default function KarigarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const st = React.useMemo(() => makeKarigarStyles(), []);
  const { data: serverOrders = [], isLoading, refetch, isRefetching } = useOrdersQuery();
  const updateStatusMutation = useUpdateStatusMutation();
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchToken, setSearchToken] = useState("");
  const [showNumpad, setShowNumpad] = useState(false);

  const inputRef = React.useRef<TextInput>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 60;

  const displayOrders = serverOrders.length > 0 ? serverOrders : DEMO_TOKENS;

  const handleStatusUpdated = (id: number, status: string) => {
    updateStatusMutation.mutate({ id, status });
    if (selectedOrder?.id === id) setSelectedOrder((prev) => prev ? { ...prev, status } : prev);
  };

  const statusFiltered = filterStatus === "all"
    ? displayOrders
    : displayOrders.filter((o) => (o.status ?? "pending") === filterStatus);

  const filtered = searchToken
    ? statusFiltered.filter((o) => String(o.token).includes(searchToken))
    : statusFiltered;

  const handleNumpadPress = (key: string) => {
    if (key === "⌫") {
      setSearchToken((prev) => prev.slice(0, -1));
    } else if (key === "✕") {
      setSearchToken("");
      setShowNumpad(false);
    } else {
      setSearchToken((prev) => prev + key);
    }
  };

  const totalClothes = displayOrders.reduce(
    (sum, o) => sum + (o.garments ?? []).reduce((s, g) => s + g.quantity, 0),
    0,
  );

  const counts = {
    all: displayOrders.length,
    "total clothes": totalClothes,
    pending: displayOrders.filter((o) => (o.status ?? "pending") === "pending").length,
    in_progress: displayOrders.filter((o) => o.status === "in_progress").length,
    completed: displayOrders.filter((o) => o.status === "completed").length,
  };

  const FILTERS = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "in_progress", label: "In Progress" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <View style={[st.root, { backgroundColor: colors.background }]}>
      <View style={[st.header, { paddingTop: topPad + 16, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[st.headerTitle, { color: colors.foreground }]}>Karigar</Text>
          <Text style={[st.headerSub, { color: colors.amber }]}>
            {displayOrders.length > 0 ? `${displayOrders.length} order${displayOrders.length !== 1 ? "s" : ""}` : "No orders yet"}
          </Text>
        </View>
        <TouchableOpacity
          style={[st.refreshBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => refetch()}
          activeOpacity={0.8}
        >
          <Feather name="refresh-cw" size={16} color={colors.amber} />
        </TouchableOpacity>
      </View>

      <View style={st.statsRow}>
        {[
          { label: "Total",        value: counts.all,              color: colors.amber },
          { label: "Total Clothes", value: counts["total clothes"], color: colors.amber },
          { label: "Pending",      value: counts.pending,          color: "#F59E0B" },
          { label: "Active",       value: counts.in_progress,      color: "#4A82B8" },
          { label: "Done",         value: counts.completed,        color: "#10B981" },
        ].map((stat) => (
          <View key={stat.label} style={[st.statCard, { backgroundColor: colors.card, borderColor: colors.border }, blurStyle]}>
            <Text style={[st.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={[st.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={st.filterRow}>
        {FILTERS.map((f) => {
          const active = filterStatus === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[st.filterPill, {
                backgroundColor: active ? colors.amber : colors.card,
                borderColor: active ? colors.amber : colors.border,
              }]}
              onPress={() => { Haptics.selectionAsync(); setFilterStatus(f.key); }}
              activeOpacity={0.75}
            >
              <Text style={[st.filterText, { color: active ? colors.primaryForeground : colors.mutedForeground }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Pressable
        style={[st.searchRow, { backgroundColor: colors.card, borderColor: searchToken ? colors.amber + "50" : colors.border }]}
        onPress={() => { inputRef.current?.focus(); setShowNumpad(true); }}
      >
        <View style={[st.searchIconBox, { backgroundColor: searchToken ? colors.amber + "15" : colors.cardElevated }]}>
          <Feather name="search" size={15} color={searchToken ? colors.amber : colors.mutedForeground} />
        </View>
        <TextInput
          ref={inputRef}
          style={[st.searchInput, { color: colors.foreground }]}
          value={searchToken}
          onChangeText={(v) => setSearchToken(v.replace(/[^0-9]/g, ""))}
          placeholder="Search by token number"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="number-pad"
          onFocus={() => setShowNumpad(true)}
        />
        {searchToken ? (
          <TouchableOpacity style={st.searchClear} onPress={() => { setSearchToken(""); setShowNumpad(false); }}>
            <Feather name="x-circle" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : null}
      </Pressable>

      {showNumpad && <Numpad onKeyPress={handleNumpadPress} onDone={() => setShowNumpad(false)} colors={colors} />}

      {isLoading ? (
        <View style={st.center}>
          <ActivityIndicator color={colors.amber} size="large" />
          <Text style={[st.loadingText, { color: colors.mutedForeground }]}>Loading tokens…</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad, paddingTop: 8, gap: 10 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.amber} />}
          renderItem={({ item }) => (
            <TokenCard order={item} onPress={setSelectedOrder} colors={colors} />
          )}
          ListEmptyComponent={
            <View style={st.empty}>
              <View style={[st.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="inbox" size={28} color={colors.mutedForeground} />
              </View>
              <Text style={[st.emptyTitle, { color: colors.foreground }]}>No tokens found</Text>
              <Text style={[st.emptySub, { color: colors.mutedForeground }]}>
                {searchToken ? "No token matches your search" : filterStatus !== "all" ? "Try a different filter" : "No orders yet — create one from the Counter tab"}
              </Text>
            </View>
          }
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={handleStatusUpdated}
          colors={colors}
        />
      )}
    </View>
  );
}

function makeKarigarStyles() {
  return StyleSheet.create({
    root: { flex: 1 },
    header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
    headerTitle: { fontFamily: "Inter_700Bold", fontSize: 28 },
    headerSub: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
    refreshBtn: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    statsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 16 },
    statCard: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: "center", gap: 2 },
    statValue: { fontFamily: "Inter_700Bold", fontSize: 22 },
    statLabel: { fontFamily: "Inter_400Regular", fontSize: 10 },
    filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2 },
    filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, borderWidth: 1 },
    filterText: { fontFamily: "Inter_500Medium", fontSize: 12 },
    searchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginTop: 12, paddingHorizontal: 4, paddingVertical: 4, paddingLeft: 4, borderRadius: 14, borderWidth: 1, height: 50 },
    searchIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
    searchInput: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15, height: 50, paddingRight: 4 },
    searchClear: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    loadingText: { fontFamily: "Inter_400Regular", fontSize: 14 },
    empty: { alignItems: "center", paddingTop: 60, gap: 12 },
    emptyIcon: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
    emptySub: { fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center", paddingHorizontal: 32 },
  });
}

function makeTcStyles() {
  return StyleSheet.create({
    card: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, borderWidth: 1, padding: 14 },
    tokenBadge: { width: 60, height: 60, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", flexShrink: 0 },
    tokenNum: { fontFamily: "Inter_700Bold", fontSize: 20, lineHeight: 24 },
    tokenLabel: { fontFamily: "Inter_600SemiBold", fontSize: 9, letterSpacing: 1 },
    name: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
    metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    meta: { fontFamily: "Inter_400Regular", fontSize: 12 },
    time: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 },
    right: { alignItems: "flex-end", gap: 8, flexShrink: 0 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
    statusText: { fontFamily: "Inter_500Medium", fontSize: 10 },
  });
}

function makeDmStyles() {
  return StyleSheet.create({
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
    sheet: { maxHeight: "90%", borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1 },
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingTop: 12, paddingHorizontal: 20, paddingBottom: 4, position: "relative" },
    handle: { width: 36, height: 4, borderRadius: 2 },
    closeBtn: { position: "absolute", right: 20, width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    hero: { flexDirection: "row", gap: 14, padding: 20, borderBottomWidth: 1 },
    heroLeft: { flexShrink: 0 },
    tokenBig: { width: 72, height: 72, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    tokenNum: { fontFamily: "Inter_700Bold", fontSize: 26, lineHeight: 30 },
    tokenWord: { fontFamily: "Inter_600SemiBold", fontSize: 9, letterSpacing: 1.2 },
    statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 100 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontFamily: "Inter_500Medium", fontSize: 11 },
    heroName: { fontFamily: "Inter_700Bold", fontSize: 18 },
    phoneRow: { flexDirection: "row", alignItems: "center", gap: 5 },
    phoneText: { fontFamily: "Inter_400Regular", fontSize: 13 },
    heroTime: { fontFamily: "Inter_400Regular", fontSize: 12 },
    section: { paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: 1 },
    sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 1.5, marginBottom: 12 },
    garmentRow: { flexDirection: "row", gap: 12, alignItems: "center" },
    garmentIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    garmentType: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
    garmentStyle: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
    notesBox: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, marginTop: 14 },
    notesText: { fontFamily: "Inter_400Regular", fontSize: 13, flex: 1, lineHeight: 19 },
    fabricPhoto: { width: "100%", height: 200, borderRadius: 12, borderWidth: 1, borderColor: "transparent" },
    photoPlaceholder: { height: 120, borderRadius: 12, borderWidth: 1, borderColor: "transparent", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "transparent" },
    photoPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 13 },
    actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    actionBtn: { flex: 1, minWidth: "44%", borderRadius: 14, borderWidth: 1, padding: 16, alignItems: "center", gap: 8 },
    actionBtnDone: { opacity: 0.6 },
    actionBtnLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, textAlign: "center" },
    actionBtnSub: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center" },
    confirmOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", alignItems: "center" },
    confirmCard: { width: "82%", borderRadius: 18, borderWidth: 1, padding: 24 },
    confirmTitle: { fontFamily: "Inter_600SemiBold", fontSize: 17, marginBottom: 8 },
    confirmMsg: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, marginBottom: 24 },
    confirmBtns: { flexDirection: "row", gap: 12 },
    confirmBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center" },
    confirmBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  });
}
