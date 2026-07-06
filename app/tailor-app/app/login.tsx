import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApiConfig } from "@/context/ApiConfigContext";
import { useAuth, type UserRole } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

type Step = "role" | "credentials";

const isWeb = Platform.OS === "web";
const SERIF = isWeb ? "Georgia, 'Times New Roman', serif" : "serif";
const SERIF_BRAND = "CormorantGaramond_600SemiBold";
const SANS = "Inter_400Regular";
const SANS_MEDIUM = "Inter_500Medium";
const SANS_SEMI = "Inter_600SemiBold";
const SANS_BOLD = "Inter_700Bold";

interface RoleCardProps {
  role: UserRole;
  selected: boolean;
  onSelect: () => void;
  colors: ReturnType<typeof useColors>;
  styles: Record<string, any>;
  webStyles: Record<string, any>;
}

const CARD_W = 320;

function RoleCard({ role, selected, onSelect, colors, styles, webStyles }: RoleCardProps) {
  const isCounter = role === "counter";
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    Haptics.selectionAsync();
    onSelect();
  };

  React.useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: selected ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [selected]);

  const w = isWeb ? webStyles : styles;

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Pressable onPress={handlePress} style={isWeb ? { flex: 1, maxWidth: CARD_W } : {}}>
      <View style={isWeb ? { position: "relative" } : {}}>
        {isWeb && (
          <Animated.View
            style={[
              w.cardGlow,
              {
                borderColor: colors.amber + "40",
                opacity: glowOpacity,
              },
            ]}
          />
        )}

        <Animated.View
          style={[
            w.card,
            {
              backgroundColor: selected ? colors.amber + "10" : colors.card,
              borderColor: selected ? colors.amber : colors.borderLight,
              borderWidth: selected ? 2 : 1.5,
              transform: [{ scale: scaleAnim }],
              ...(isWeb && selected
                ? { boxShadow: `0 0 0 1px ${colors.amber}40 inset` as any }
                : {}),
            },
          ]}
        >
          {selected && (
            <View style={[w.tick, { backgroundColor: colors.amber }]}>
              <Feather name="check" size={14} color={colors.primaryForeground} />
            </View>
          )}

          <View
            style={[
              w.iconWrap,
              {
                backgroundColor: selected ? colors.amber + "18" : colors.cardElevated,
                borderColor: selected ? colors.amber : colors.border,
              },
            ]}
          >
            <Animated.View
              style={[
                w.iconGlow,
                {
                  backgroundColor: selected ? colors.amber + "30" : "transparent",
                  opacity: selected ? 1 : 0,
                },
              ]}
            />
            <Feather
              name={isCounter ? "shopping-bag" : "scissors"}
              size={isWeb ? 30 : 28}
              color={selected ? colors.amber : colors.mutedForeground}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                w.roleLabel,
                { color: selected ? colors.amber : colors.foreground },
              ]}
            >
              {isCounter ? "Counter Staff" : "Karigar"}
            </Text>
            <Text style={[w.roleDesc, { color: colors.mutedForeground }]}>
              {isCounter
                ? "Front desk — create orders & print tokens"
                : "Workshop — upload fabric photos"}
            </Text>
          </View>
        </Animated.View>
      </View>
    </Pressable>
  );
}

function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const { login } = useAuth();
  const { javaUrl } = useApiConfig();

  const [step, setStep] = useState<Step>("role");
  const [role, setRole] = useState<UserRole | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const s = makeStyles();
  const ws = makeWebStyles();

  const handleRoleNext = () => {
    if (!role) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep("credentials");
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter your username and password.");
      return;
    }
    if (!role) return;

    setError("");
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await login(username, password, role, javaUrl);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(role === "counter" ? "/(tabs)" : "/(tabs)/karigar");
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[s.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.background, colors.crimson + "40", colors.background]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      {isWeb && (
        <LinearGradient
          colors={[colors.amber + "10", "transparent"]}
          locations={[0, 1]}
          style={ws.topWash}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      )}

      <KeyboardAvoidingView behavior={isWeb ? undefined : (Platform.OS === "ios" ? "padding" : "height")} style={{ flex: 1 }}>
        <View style={[s.inner, { paddingTop: isWeb ? 48 : insets.top + 40, paddingBottom: isWeb ? 48 : insets.bottom + 24 }]}>

          {step === "role" && (
            <View style={isWeb ? ws.stepContainer : s.stepContainer}>
              <View style={isWeb ? ws.brand : s.brand}>
                <View style={[isWeb ? ws.logoRing : s.logoRing, { backgroundColor: colors.copper + "15", borderColor: colors.amber }]}>
                  <Feather name="scissors" size={isWeb ? 26 : 32} color={colors.amber} />
                </View>
                <Text style={[isWeb ? ws.brandName : s.brandName]}>
                  <Text style={{ color: "#C49A3C" }}>V</Text><Text style={{ color: colors.foreground }}>ANYA</Text>
                </Text>
                <Text style={[isWeb ? ws.brandSub : s.brandSub, { color: colors.mutedForeground }]}>
                  WHERE EVERY STITCH FINDS HARMONY
                </Text>
              </View>

              <View style={isWeb ? ws.headingBlock : s.headingBlock}>
                <Text style={[isWeb ? ws.stepTitle : s.stepTitle, { color: colors.foreground }]}>
                  Who are you?
                </Text>
                <Text style={[isWeb ? ws.stepSub : s.stepSub, { color: colors.mutedForeground }]}>
                  Select your role to continue
                </Text>
              </View>

              {isWeb ? (
                <View style={[ws.divider, { backgroundColor: colors.border }]} />
              ) : (
                <View style={[s.divider, { backgroundColor: colors.border }]} />
              )}

              <View style={isWeb ? ws.roleRow : s.roleCards}>
                <RoleCard role="counter" selected={role === "counter"} onSelect={() => setRole("counter")} colors={colors} styles={s} webStyles={ws} />
                <RoleCard role="karigar" selected={role === "karigar"} onSelect={() => setRole("karigar")} colors={colors} styles={s} webStyles={ws} />
              </View>

              <View style={isWeb ? ws.ctaRow : s.ctaRow}>
                <TouchableOpacity
                  style={[
                    isWeb ? ws.continueBtn : s.nextBtn,
                    {
                      backgroundColor: role ? colors.amber : colors.cardElevated,
                      opacity: role ? 1 : 0.4,
                      ...(isWeb && role ? { boxShadow: `0 4px 24px ${colors.amber}40` as any } : {}),
                    },
                  ]}
                  onPress={handleRoleNext}
                  disabled={!role}
                  activeOpacity={0.85}
                >
                  <Text style={[isWeb ? ws.continueText : s.nextBtnText, { color: role ? colors.primaryForeground : colors.mutedForeground }]}>
                    Continue
                  </Text>
                  <Feather name="arrow-right" size={18} color={role ? colors.primaryForeground : colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === "credentials" && (
            <View style={isWeb ? ws.stepContainer : s.stepContainer}>
              {isWeb ? (
                <View style={ws.credentialBack}>
                  <TouchableOpacity onPress={() => { setStep("role"); setError(""); }}>
                    <Feather name="arrow-left" size={18} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={s.backBtn} onPress={() => { setStep("role"); setError(""); }}>
                  <Feather name="arrow-left" size={18} color={colors.mutedForeground} />
                  <Text style={[s.backText, { color: colors.mutedForeground }]}>Change role</Text>
                </TouchableOpacity>
              )}

              <View style={isWeb ? ws.credentialForm : s.credentialForm}>
                <View style={[s.rolePill, { backgroundColor: colors.amber + "18", borderColor: colors.amber + "40" }]}>
                  <Feather name={role === "counter" ? "shopping-bag" : "scissors"} size={14} color={colors.amber} />
                  <Text style={[{ color: colors.amber, fontFamily: isWeb ? SERIF : SANS_MEDIUM, fontSize: isWeb ? 16 : 13 }]}>{role === "counter" ? "Counter Staff" : "Karigar"}</Text>
                </View>

                <Text style={[isWeb ? ws.stepTitle : s.stepTitle, { color: colors.foreground }]}>Sign in</Text>
                <Text style={[isWeb ? ws.stepSub : s.stepSub, { color: colors.mutedForeground }]}>Enter your credentials</Text>

                {isWeb && <View style={[ws.divider, { backgroundColor: colors.border, marginBottom: 32 }]} />}

                <View style={s.inputGroup}>
                  <Text style={[s.inputLabel, { color: colors.mutedForeground }]}>Username</Text>
                  <View style={[s.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Feather name="user" size={16} color={colors.mutedForeground} />
                    <TextInput
                      style={[s.textInput, { color: colors.foreground }]}
                      value={username}
                      onChangeText={(v) => { setUsername(v); setError(""); }}
                      placeholder="Enter username"
                      placeholderTextColor={colors.mutedForeground}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                    />
                  </View>
                </View>

                <View style={s.inputGroup}>
                  <Text style={[s.inputLabel, { color: colors.mutedForeground }]}>Password</Text>
                  <View style={[s.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Feather name="lock" size={16} color={colors.mutedForeground} />
                    <TextInput
                      style={[s.textInput, { color: colors.foreground }]}
                      value={password}
                      onChangeText={(v) => { setPassword(v); setError(""); }}
                      placeholder="Enter password"
                      placeholderTextColor={colors.mutedForeground}
                      secureTextEntry={!showPassword}
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
                    />
                    <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                      <Feather name={showPassword ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>

                {error ? (
                  <View style={[s.errorBox, { backgroundColor: colors.destructive + "18", borderColor: colors.destructive + "50" }]}>
                    <Feather name="alert-circle" size={14} color={colors.destructive} />
                    <Text style={[s.errorText, { color: colors.destructive }]}>{error}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[isWeb ? ws.continueBtn : s.loginBtn, { backgroundColor: colors.amber, opacity: loading ? 0.7 : 1 }]}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.primaryForeground} />
                  ) : (
                    <>
                      <Text style={[isWeb ? ws.continueText : s.loginBtnText, { color: colors.primaryForeground }]}>Sign In</Text>
                      <Feather name="log-in" size={18} color={colors.primaryForeground} />
                    </>
                  )}
                </TouchableOpacity>

                <Text style={[s.hint, { color: colors.mutedForeground }]}>
                  Contact your shop manager if you forgot your credentials.
                </Text>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = () => StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, justifyContent: "flex-start" },
  brand: { alignItems: "center", marginBottom: 36, marginTop: 20 },
  logoRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  brandName: { fontFamily: SERIF_BRAND, fontSize: 36, letterSpacing: 0.5 },
  brandSub: { fontFamily: SANS_SEMI, fontSize: 11, marginTop: 8, textAlign: "center", letterSpacing: 2, opacity: 0.7 },
  stepContainer: { flex: 1 },
  stepTitle: { fontFamily: SANS_SEMI, fontSize: 20, marginBottom: 6 },
  stepSub: { fontFamily: SANS, fontSize: 13, marginBottom: 24, lineHeight: 20 },
  headingBlock: { marginTop: 4, marginBottom: 12 },
  divider: { height: 1, opacity: 0.3, marginBottom: 24 },
  roleCards: { gap: 20, marginBottom: 28 },
  ctaRow: { marginTop: 12 },
  nextBtn: { borderRadius: 14, paddingVertical: 16, paddingHorizontal: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  nextBtnText: { fontFamily: SANS_SEMI, fontSize: 16 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 20 },
  backText: { fontFamily: SANS_MEDIUM, fontSize: 14 },
  rolePill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, borderWidth: 1, marginBottom: 16 },
  rolePillText: { fontFamily: SANS_MEDIUM, fontSize: 13 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontFamily: SANS_MEDIUM, fontSize: 13, marginBottom: 6 },
  inputWrapper: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 },
  textInput: { flex: 1, fontFamily: SANS, fontSize: 15 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  errorText: { fontFamily: SANS, fontSize: 13, flex: 1 },
  loginBtn: { borderRadius: 14, paddingVertical: 16, paddingHorizontal: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4 },
  loginBtnText: { fontFamily: SANS_SEMI, fontSize: 16 },
  hint: { fontFamily: SANS, fontSize: 12, textAlign: "center", marginTop: 20, lineHeight: 18 },
  card: {
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    position: "relative",
  },
  tick: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  iconGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
  },
  roleLabel: {
    fontFamily: SANS_BOLD,
    fontSize: 16,
    textAlign: "left",
    marginBottom: 2,
  },
  roleDesc: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "left",
    opacity: 0.6,
  },
  credentialForm: {
    width: "100%",
  },
});

const makeWebStyles = () => StyleSheet.create({
  topWash: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    pointerEvents: "none",
  },
  stepContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  brand: {
    alignItems: "center",
    marginBottom: 48,
  },
  logoRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  brandName: {
    fontFamily: SERIF_BRAND,
    fontSize: 42,
    letterSpacing: 1,
  },
  brandSub: {
    fontFamily: SANS_SEMI,
    fontSize: 11,
    marginTop: 10,
    textAlign: "center",
    letterSpacing: 2.5,
    opacity: 0.7,
  },
  headingBlock: {
    alignItems: "center",
    marginBottom: 24,
  },
  stepTitle: {
    fontFamily: SERIF,
    fontSize: 28,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  stepSub: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    opacity: 0.75,
  },
  divider: {
    width: 60,
    height: 1,
    opacity: 0.4,
    marginBottom: 36,
  },
  roleRow: {
    flexDirection: "row",
    gap: 36,
    alignItems: "stretch",
    marginBottom: 44,
  },
  card: {
    width: CARD_W,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderStyle: "dashed",
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    position: "relative",
    backdropFilter: "blur(12px)" as any,
  },
  cardGlow: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 24,
    borderWidth: 1,
    backdropFilter: "blur(8px)" as any,
  },
  tick: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    flexShrink: 0,
  },
  iconGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 30,
  },
  roleLabel: {
    fontFamily: SANS_BOLD,
    fontSize: 18,
    textAlign: "left",
    marginBottom: 4,
  },
  roleDesc: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "left",
    opacity: 0.6,
  },
  ctaRow: {
    alignItems: "center",
  },
  credentialBack: {
    position: "absolute",
    top: 48,
    left: 48,
  },
  credentialForm: {
    alignItems: "center",
    width: 380,
    maxWidth: "100%",
  },
  continueBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minWidth: 220,
  },
  continueText: {
    fontFamily: SANS_SEMI,
    fontSize: 16,
    letterSpacing: 0.3,
  },
});

export default LoginScreen;
