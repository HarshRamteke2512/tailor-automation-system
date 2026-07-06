import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useCreateOrderMutation, useUploadPhotoMutation } from "@/context/OrderContext";

const isWeb = Platform.OS === "web";
const blurStyle = isWeb ? { backdropFilter: "blur(12px)" as any } : {};

const GARMENT_TYPES = [
  "Shirt",
  "Trouser",
  "Suit",
  "Kurta",
  "Sherwani",
  "Blazer",
  "Waistcoat",
  "Achkan",
];

const MEASUREMENTS_BY_GARMENT: Record<string, [string, keyof Measurements][]> = {
  Shirt: [
    ["Chest", "chest"], ["Waist", "waist"], ["Shoulder", "shoulder"],
    ["Sleeve", "sleeve"], ["Shirt Length", "shirtLength"], ["Neck", "neck"],
  ],
  Trouser: [
    ["Waist", "waist"], ["Hip", "hip"], ["Trouser Length", "trouserLength"],
  ],
  Suit: [
    ["Chest", "chest"], ["Waist", "waist"], ["Hip", "hip"],
    ["Shoulder", "shoulder"], ["Sleeve", "sleeve"],
    ["Shirt Length", "shirtLength"], ["Trouser Length", "trouserLength"], ["Neck", "neck"],
  ],
  Kurta: [
    ["Chest", "chest"], ["Waist", "waist"], ["Hip", "hip"],
    ["Shoulder", "shoulder"], ["Sleeve", "sleeve"],
    ["Shirt Length", "shirtLength"], ["Neck", "neck"],
  ],
  Sherwani: [
    ["Chest", "chest"], ["Waist", "waist"], ["Hip", "hip"],
    ["Shoulder", "shoulder"], ["Sleeve", "sleeve"],
    ["Shirt Length", "shirtLength"], ["Neck", "neck"],
  ],
  Blazer: [
    ["Chest", "chest"], ["Waist", "waist"], ["Shoulder", "shoulder"],
    ["Sleeve", "sleeve"], ["Shirt Length", "shirtLength"], ["Neck", "neck"],
  ],
  Waistcoat: [
    ["Chest", "chest"], ["Waist", "waist"], ["Shoulder", "shoulder"],
    ["Shirt Length", "shirtLength"],
  ],
  Achkan: [
    ["Chest", "chest"], ["Waist", "waist"], ["Hip", "hip"],
    ["Shoulder", "shoulder"], ["Sleeve", "sleeve"],
    ["Shirt Length", "shirtLength"], ["Neck", "neck"],
  ],
};

interface Measurements {
  chest: string;
  waist: string;
  hip: string;
  shoulder: string;
  sleeve: string;
  shirtLength: string;
  trouserLength: string;
  neck: string;
  notes: string;
}

interface TokenModalProps {
  token: string;
  onClose: () => void;
  colors: ReturnType<typeof useColors>;
}

function TokenModal({ token, onClose, colors }: TokenModalProps) {
  const ts = React.useMemo(() => makeTokenStyles(), []);
  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 60,
        friction: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
      <Modal transparent animationType="fade" visible>
      <View style={ts.modalOverlay}>
        <Animated.View
          style={[
            ts.tokenCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.gold,
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
            blurStyle,
          ]}
        >
          <View style={[ts.tokenBadge, { backgroundColor: colors.gold + "20" }]}>
            <Text style={[ts.tokenLabel, { color: colors.gold }]}>
              ORDER TOKEN
            </Text>
          </View>

          <Text style={[ts.tokenNumber, { color: colors.gold }]}>
            {token}
          </Text>

          <Text style={[ts.tokenInstruction, { color: colors.mutedForeground }]}>
            Write this number on the fabric tag
          </Text>

          <TouchableOpacity
            style={[ts.closeBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onClose();
            }}
            activeOpacity={0.8}
          >
            <Text style={[ts.closeBtnText, { color: colors.primaryForeground }]}>
              Done
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function CounterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const createOrderMutation = useCreateOrderMutation();
  const uploadPhotoMutation = useUploadPhotoMutation();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [garmentType, setGarmentType] = useState("");
  const [garmentStyle, setGarmentStyle] = useState("");
  const [measurements, setMeasurements] = useState<Measurements>({
    chest: "",
    waist: "",
    hip: "",
    shoulder: "",
    sleeve: "",
    shirtLength: "",
    trouserLength: "",
    neck: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [showGarmentPicker, setShowGarmentPicker] = useState(false);

  const activeMeasurements = garmentType ? MEASUREMENTS_BY_GARMENT[garmentType] ?? MEASUREMENTS_BY_GARMENT.Shirt : [];

  const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState("");

  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

  const pickMedia = async (fromCamera: boolean) => {
    if (fromCamera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") { Alert.alert("Permission Required", "Please allow camera access."); return; }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: "images", allowsEditing: true, quality: 0.85 });
      if (!result.canceled && result.assets[0]) handleImagePicked(result.assets[0]);
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") { Alert.alert("Permission Required", "Please allow photo library access."); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: "images", allowsEditing: true, quality: 0.85 });
      if (!result.canceled && result.assets[0]) handleImagePicked(result.assets[0]);
    }
  };

  const handleImagePicked = (asset: ImagePicker.ImagePickerAsset) => {
    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE_BYTES) {
      Alert.alert("File Too Large", "Maximum file size is 5MB."); return;
    }
    setImage(asset);
    setUploadState("idle");
    setUploadError("");
  };

  const updateMeasurement = (key: keyof Measurements, value: string) => {
    setMeasurements((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!name.trim() || !phone.trim() || !garmentType) {
      Alert.alert("Missing Fields", "Please fill in Name, Phone and Garment Type.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);

    const m = measurements;
    const hasMeasurements =
      m.chest || m.waist || m.hip || m.shoulder || m.sleeve ||
      m.shirtLength || m.trouserLength || m.neck;

    try {
      const order = await createOrderMutation.mutateAsync({
        customer_name: name.trim(),
        phone_number: phone.trim(),
        garment_type: garmentType,
        garment_style: garmentStyle.trim(),
        measurements: hasMeasurements ? {
          chest: m.chest ? parseFloat(m.chest) : null,
          waist: m.waist ? parseFloat(m.waist) : null,
          hip: m.hip ? parseFloat(m.hip) : null,
          shoulder: m.shoulder ? parseFloat(m.shoulder) : null,
          sleeve: m.sleeve ? parseFloat(m.sleeve) : null,
          shirt_length: m.shirtLength ? parseFloat(m.shirtLength) : null,
          trouser_length: m.trouserLength ? parseFloat(m.trouserLength) : null,
          neck: m.neck ? parseFloat(m.neck) : null,
          notes: m.notes.trim() || null,
        } : undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setToken(String(order.token));

      if (image) {
        uploadPhotoMutation.mutate(
          { token: order.token, imageUri: image.uri },
          {
            onSuccess: () => setUploadState("success"),
            onError: () => setUploadState("error"),
          },
        );
      }

      setLoading(false);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to create order.");
      setLoading(false);
    }
  };

  const handleCloseToken = () => {
    setToken(null);
    setName("");
    setPhone("");
    setGarmentType("");
    setGarmentStyle("");
    setMeasurements({
      chest: "",
      waist: "",
      hip: "",
      shoulder: "",
      sleeve: "",
      shirtLength: "",
      trouserLength: "",
      neck: "",
      notes: "",
    });
    setImage(null);
    setUploadState("idle");
  };

  const s = makeStyles(colors);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 60;

  return (
    <View style={[s.root, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: bottomPad }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={16}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[s.header, { paddingTop: topPad + 16 }]}>
          <Text style={s.headerTitle}>Counter</Text>
          <Text style={s.headerSub}>New Order</Text>
        </View>

        {/* Customer Info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>CUSTOMER INFO</Text>

          <View style={s.field}>
            <Text style={s.label}>Full Name *</Text>
            <TextInput
              style={s.input}
              value={name}
              onChangeText={setName}
              placeholder="Enter customer name"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="next"
            />
          </View>

          <View style={s.field}>
            <Text style={s.label}>Phone Number *</Text>
            <TextInput
              style={s.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 XXXXX XXXXX"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              returnKeyType="next"
            />
          </View>
        </View>

        {/* Garment Details */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>GARMENT</Text>

          <View style={s.field}>
            <Text style={s.label}>Type *</Text>
            <TouchableOpacity
              style={s.picker}
              onPress={() => setShowGarmentPicker(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  s.pickerText,
                  !garmentType && { color: colors.mutedForeground },
                ]}
              >
                {garmentType || "Select garment type"}
              </Text>
              <Feather name="chevron-down" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          <View style={s.field}>
            <Text style={s.label}>Style / Description</Text>
            <TextInput
              style={[s.input, s.multiline]}
              value={garmentStyle}
              onChangeText={setGarmentStyle}
              placeholder="e.g. Double-breasted, peak lapel, navy fabric..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Measurements */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>MEASUREMENTS (inches)</Text>

          <View style={s.measureGrid}>
            {(activeMeasurements as [string, keyof Measurements][]).map(([label, key]) => (
              <View key={key} style={s.measureField}>
                <Text style={s.measureLabel}>{label}</Text>
                <TextInput
                  style={s.measureInput}
                  value={measurements[key]}
                  onChangeText={(v) => updateMeasurement(key, v)}
                  placeholder="0.0"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                />
              </View>
            ))}
          </View>

          <View style={[s.field, { marginTop: 8 }]}>
            <Text style={s.label}>Tailor Notes</Text>
            <TextInput
              style={[s.input, s.multiline]}
              value={measurements.notes}
              onChangeText={(v) => updateMeasurement("notes", v)}
              placeholder="Special instructions, fabric notes..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Fabric Photo */}
        <View style={s.section}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <Text style={s.sectionTitle}>FABRIC PHOTO</Text>
            <TouchableOpacity onPress={() => pickMedia(true)} disabled={false}>
              <Text style={{ fontFamily: "Inter_500Medium", fontSize: 13, color: colors.primary }}>
                {image ? "Change photo" : "Add photo"}
              </Text>
            </TouchableOpacity>
          </View>

          {image ? (
            <View style={{ position: "relative" }}>
              <Image source={{ uri: image.uri }} style={{ width: "100%", height: 160, borderRadius: 12, borderWidth: 1, borderColor: colors.border }} resizeMode="cover" />
              <TouchableOpacity
                style={{ position: "absolute", top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.destructive, alignItems: "center", justifyContent: "center" }}
                onPress={() => { setImage(null); setUploadState("idle"); }}
              >
                <Feather name="x" size={12} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity style={[s.photoBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => pickMedia(true)} activeOpacity={0.8}>
                <Feather name="camera" size={20} color={colors.primary} />
                <Text style={s.photoBtnText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.photoBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => pickMedia(false)} activeOpacity={0.8}>
                <Feather name="image" size={20} color={colors.primary} />
                <Text style={s.photoBtnText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: colors.mutedForeground, marginTop: 8, textAlign: "center" }}>
            Photo will be uploaded after order creation
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[s.submitBtn, loading && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Feather name="check-circle" size={18} color={colors.primaryForeground} />
              <Text style={s.submitText}>Create Order & Get Token</Text>
            </>
          )}
        </TouchableOpacity>
      </KeyboardAwareScrollView>

      {/* Garment Type Picker Modal */}
      <Modal
        transparent
        animationType="slide"
        visible={showGarmentPicker}
        onRequestClose={() => setShowGarmentPicker(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}
          onPress={() => setShowGarmentPicker(false)}
        >
          <View
            style={[
              s.pickerModal,
              { paddingBottom: insets.bottom + 16 },
            ]}
          >
            <View style={s.pickerHandle} />
            <Text style={s.pickerModalTitle}>Select Garment Type</Text>
              {GARMENT_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    s.pickerOption,
                    garmentType === type && { backgroundColor: colors.primary + "20" },
                  ]}
                  onPress={() => {
                    const prev = garmentType;
                    setGarmentType(type);
                    if (prev !== type) {
                      const prevFields = new Set((MEASUREMENTS_BY_GARMENT[prev] ?? []).map(([, k]) => k));
                      const nextFields = new Set((MEASUREMENTS_BY_GARMENT[type] ?? []).map(([, k]) => k));
                      setMeasurements((m) => {
                        const cleared = { ...m };
                        for (const key of prevFields) {
                          if (!nextFields.has(key)) {
                            cleared[key] = "";
                          }
                        }
                        return cleared;
                      });
                    }
                    setShowGarmentPicker(false);
                    Haptics.selectionAsync();
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      s.pickerOptionText,
                      garmentType === type && { color: colors.primary },
                    ]}
                  >
                    {type}
                  </Text>
                  {garmentType === type && (
                    <Feather name="check" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
          </View>
        </Pressable>
      </Modal>

      {/* Token Success Modal */}
      {token && (
        <TokenModal token={token} onClose={handleCloseToken} colors={colors} />
      )}
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    root: { flex: 1 },
    header: {
      paddingHorizontal: 24,
      paddingBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      fontFamily: "Inter_700Bold",
      fontSize: 28,
      color: colors.foreground,
    },
    headerSub: {
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      color: colors.primary,
      marginTop: 2,
    },
    section: {
      marginTop: 24,
      paddingHorizontal: 20,
    },
    sectionTitle: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 11,
      color: colors.primary,
      letterSpacing: 1.5,
      marginBottom: 14,
    },
    field: { marginBottom: 14 },
    label: {
      fontFamily: "Inter_500Medium",
      fontSize: 13,
      color: colors.mutedForeground,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: colors.radius,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      fontSize: 15,
    },
    multiline: { height: 80, paddingTop: 12 },
    picker: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: colors.radius,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    pickerText: {
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      color: colors.foreground,
    },
    measureGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    measureField: { width: "47%" },
    measureLabel: {
      fontFamily: "Inter_500Medium",
      fontSize: 12,
      color: colors.mutedForeground,
      marginBottom: 5,
    },
    measureInput: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: colors.radius,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      textAlign: "center",
    },
    submitBtn: {
      margin: 20,
      marginTop: 28,
      backgroundColor: colors.primary,
      borderRadius: 999,
      paddingVertical: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },
    submitText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 16,
      color: colors.primaryForeground,
    },
    pickerModal: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingTop: 12,
      paddingHorizontal: 20,
    },
    pickerHandle: {
      width: 36,
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      alignSelf: "center",
      marginBottom: 16,
    },
    pickerModalTitle: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 16,
      color: colors.foreground,
      marginBottom: 12,
    },
    pickerOption: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      paddingHorizontal: 12,
      borderRadius: 10,
      marginBottom: 4,
    },
    pickerOptionText: {
      fontFamily: "Inter_400Regular",
      fontSize: 16,
      color: colors.foreground,
    },
    photoBtn: { flex: 1, height: 80, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 6 },
    photoBtnText: { fontFamily: "Inter_500Medium", fontSize: 13, color: colors.foreground },
  });
}

function makeTokenStyles() {
  return StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.7)",
      justifyContent: "flex-end",
    },
    tokenCard: {
      margin: 24,
      borderRadius: 24,
      borderWidth: 1.5,
      padding: 32,
      alignItems: "center",
    },
    tokenBadge: {
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 100,
      marginBottom: 24,
    },
    tokenLabel: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 12,
      letterSpacing: 2,
    },
    tokenNumber: {
      fontFamily: "Inter_700Bold",
      fontSize: 80,
      letterSpacing: 12,
      lineHeight: 92,
    },
    tokenInstruction: {
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      marginTop: 16,
      textAlign: "center",
    },
    closeBtn: {
      marginTop: 32,
      paddingHorizontal: 48,
      paddingVertical: 14,
      borderRadius: 100,
    },
    closeBtnText: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 16,
    },
  });
}
