import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { AppTextInput as TextInput } from "../../components/AppTextInput";
import ScreenLayout, {
  KEYBOARD_AWARE_EXTRA_SCROLL,
} from "../../components/ScreenLayout";
import { useAuth } from "../../context/AuthContext";
import {
  iosInputIconSize,
  withIosInputContainerStyle,
  withIosTextInputStyle,
} from "../../lib/iosInputStyles";

const COLORS = {
  bg: "#FFFFFF",
  textDark: "#0F3D24",
  textMuted: "#6B7280",
  green: "#22C55E",
  greenDeep: "#16A34A",
  greenSoft: "#DCFCE7",
  greenWash: "#ECFDF5",
  placeholder: "#9CA3AF",
  inputBorder: "#E5E7EB",
  white: "#FFFFFF",
};

const RETURNING_USER_KEY = "has-opened-sign-in-v1";

const SignInScreen = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [greetingReady, setGreetingReady] = useState(false);
  const [credentialError, setCredentialError] = useState<{
    message: string;
    type: "invalid" | "network" | "server";
  } | null>(null);
  const credentialErrorAnim = useRef(new Animated.Value(0)).current;
  const credentialErrorHeight = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const seen = await AsyncStorage.getItem(RETURNING_USER_KEY);
        if (!mounted) return;
        if (seen === "true") {
          setIsReturningUser(true);
        } else {
          setIsReturningUser(false);
          await AsyncStorage.setItem(RETURNING_USER_KEY, "true");
        }
      } catch {
        if (mounted) setIsReturningUser(false);
      } finally {
        if (mounted) setGreetingReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulse, {
          toValue: 1.06,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(logoPulse, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [logoPulse]);

  const showCredentialError = (
    errorMessage: string,
    errorType: "invalid" | "network" | "server",
  ) => {
    setCredentialError({ message: errorMessage, type: errorType });
    Animated.parallel([
      Animated.spring(credentialErrorAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: false,
      }),
      Animated.spring(credentialErrorHeight, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: false,
      }),
    ]).start(() => {
      Animated.sequence([
        Animated.delay(5000),
        Animated.parallel([
          Animated.timing(credentialErrorAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: false,
          }),
          Animated.timing(credentialErrorHeight, {
            toValue: 0,
            duration: 300,
            useNativeDriver: false,
          }),
        ]),
      ]).start(() => setCredentialError(null));
    });
  };

  const dismissCredentialError = () => {
    if (!credentialError) return;
    Animated.parallel([
      Animated.timing(credentialErrorAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.timing(credentialErrorHeight, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start(() => setCredentialError(null));
  };

  const handleSignIn = async () => {
    setEmailError("");
    setPasswordError("");
    credentialErrorAnim.setValue(0);
    credentialErrorHeight.setValue(0);
    setCredentialError(null);

    let hasError = false;
    if (!email) {
      setEmailError("Email is required");
      hasError = true;
    } else if (!email.includes("@") || !email.includes(".")) {
      setEmailError("Please enter a valid email address");
      hasError = true;
    }
    if (!password) {
      setPasswordError("Password is required");
      hasError = true;
    }
    if (hasError) return;

    try {
      setIsLoading(true);
      await login(email, password);
    } catch (error: any) {
      const status = error?.response?.status;
      const message = error?.response?.data?.message || error?.message;
      const code = error?.code;

      let errorType: "invalid" | "network" | "server" = "server";
      let errorMessage = "Failed to sign in. Please try again.";

      if (
        !error?.response ||
        code === "ECONNABORTED" ||
        code === "ERR_NETWORK" ||
        code === "ECONNREFUSED" ||
        code === "ETIMEDOUT" ||
        message?.toLowerCase().includes("timeout")
      ) {
        errorType = "network";
        errorMessage =
          "The server is taking longer than usual. Please check your connection and try again.";
      } else if (
        status === 401 ||
        message?.toLowerCase().includes("invalid") ||
        message?.toLowerCase().includes("incorrect")
      ) {
        errorType = "invalid";
        errorMessage =
          "The email address or password you entered is incorrect. Double-check the credentials or sign up to get started.";
      } else if (
        status === 403 ||
        status === 404 ||
        message?.toLowerCase().includes("not found")
      ) {
        errorType = "invalid";
        errorMessage =
          "The email address or password you entered is incorrect. Double-check the credentials or sign up to get started.";
      } else if (status && status >= 500) {
        errorType = "server";
        errorMessage = "Server error. Please try again later.";
      } else if (message) {
        errorType = "server";
        errorMessage = message;
      }

      showCredentialError(errorMessage, errorType);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) setEmailError("");
    dismissCredentialError();
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (passwordError) setPasswordError("");
    dismissCredentialError();
  };

  const inputBorder = (hasError: boolean) =>
    hasError ? "#EF4444" : COLORS.inputBorder;

  if (renderError) {
    return (
      <ScreenLayout
        backgroundColor={COLORS.bg}
        style={{ alignItems: "center", justifyContent: "center" }}
      >
        <Text style={styles.errorTitle}>An error occurred</Text>
        <Text style={styles.errorBody}>{renderError}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => setRenderError(null)}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </ScreenLayout>
    );
  }

  try {
    return (
      <ScreenLayout backgroundColor={COLORS.bg}>
        <View style={styles.root}>
          {/* Top decorative atmosphere */}
          <View style={styles.topDecor} pointerEvents="none">
            <View style={styles.topCurveOuter} />
            <View style={styles.topCurveMid} />
            <View style={styles.topCurveInner} />
            <View style={styles.stethoscopeWrap}>
              <MaterialCommunityIcons
                name="stethoscope"
                size={120}
                color="rgba(34, 197, 94, 0.22)"
              />
            </View>
          </View>

          {/* Bottom decorative atmosphere */}
          <View style={styles.bottomDecor} pointerEvents="none">
            <View style={styles.bottomCurveOuter} />
            <View style={styles.bottomCurveMid} />
            <View style={styles.bottomCurveInner} />
          </View>

          <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
            <KeyboardAwareScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              enableOnAndroid
              enableAutomaticScroll
              extraScrollHeight={KEYBOARD_AWARE_EXTRA_SCROLL}
            >
              <View style={styles.brandHero}>
                <Animated.View
                  style={[
                    styles.logoBadge,
                    { transform: [{ scale: logoPulse }] },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="heart-pulse"
                    size={38}
                    color={COLORS.white}
                  />
                  <View style={styles.logoSpark}>
                    <Feather name="zap" size={11} color="#F59E0B" />
                  </View>
                </Animated.View>
                <Text style={styles.brandTitle}>Health Connect Namibia</Text>
                <Text style={styles.brandTagline}>Care that finds you</Text>
              </View>

              {greetingReady ? (
                <View style={styles.greetingBlock}>
                  <Text style={styles.greetingHello}>Hello There!</Text>
                  <Text style={styles.greetingWelcome}>
                    {isReturningUser ? "Welcome Back" : "Welcome"}
                  </Text>
                  <View style={styles.welcomeUnderline} />
                  <Text style={styles.greetingHint}>
                    Please log in to your account to continue.
                  </Text>
                </View>
              ) : (
                <View style={styles.greetingPlaceholder} />
              )}

              {credentialError ? (
                <Animated.View
                  style={{
                    opacity: credentialErrorAnim,
                    maxHeight: credentialErrorHeight.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 200],
                    }),
                    overflow: "hidden",
                    marginBottom: credentialErrorHeight.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 16],
                    }),
                  }}
                >
                  <View style={styles.credentialErrorBox}>
                    <Feather
                      name={
                        credentialError.type === "network"
                          ? "wifi-off"
                          : "alert-circle"
                      }
                      size={18}
                      color={COLORS.textDark}
                      style={{ marginRight: 10, marginTop: 2 }}
                    />
                    <Text style={styles.credentialErrorText}>
                      {credentialError.message}
                    </Text>
                  </View>
                </Animated.View>
              ) : null}

              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>Email</Text>
                <View
                  style={[
                    styles.inputField,
                    withIosInputContainerStyle({
                      borderColor: inputBorder(Boolean(emailError)),
                    }),
                  ]}
                >
                  <MaterialCommunityIcons
                    name="email-outline"
                    size={iosInputIconSize}
                    color={emailError ? "#EF4444" : COLORS.greenDeep}
                  />
                  <TextInput
                    style={[styles.inputText, withIosTextInputStyle()]}
                    placeholder="Email Address"
                    placeholderTextColor={COLORS.placeholder}
                    value={email}
                    onChangeText={handleEmailChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
                {emailError ? (
                  <Text style={styles.fieldError}>{emailError}</Text>
                ) : null}
              </View>

              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>Password</Text>
                <View
                  style={[
                    styles.inputField,
                    withIosInputContainerStyle({
                      borderColor: inputBorder(Boolean(passwordError)),
                    }),
                  ]}
                >
                  <MaterialCommunityIcons
                    name="lock-outline"
                    size={iosInputIconSize}
                    color={passwordError ? "#EF4444" : COLORS.greenDeep}
                  />
                  <TextInput
                    style={[styles.inputText, withIosTextInputStyle()]}
                    placeholder="Password"
                    placeholderTextColor={COLORS.placeholder}
                    value={password}
                    onChangeText={handlePasswordChange}
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name={showPassword ? "eye" : "eye-off"}
                      size={iosInputIconSize}
                      color={COLORS.placeholder}
                    />
                  </TouchableOpacity>
                </View>
                {passwordError ? (
                  <Text style={styles.fieldError}>{passwordError}</Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  styles.ctaButton,
                  isLoading && styles.ctaButtonDisabled,
                ]}
                onPress={handleSignIn}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <View style={styles.ctaRow}>
                    <Text style={styles.ctaText}>Log In</Text>
                    <Feather
                      name="arrow-right"
                      size={20}
                      color={COLORS.white}
                    />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.forgotWrap}
                onPress={() =>
                  router.push({
                    pathname: "/(verification)/verify-phone",
                    params: { flow: "resetPassword" },
                  })
                }
              >
                <Text style={styles.forgotText}>Forgot your password?</Text>
              </TouchableOpacity>

              <View style={styles.signUpRow}>
                <Text style={styles.signUpMuted}>
                  Don&apos;t have an account?{" "}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/selection",
                      params: { mode: "signup" },
                    })
                  }
                >
                  <Text style={styles.signUpLink}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAwareScrollView>
          </Animated.View>
        </View>
        <StatusBar style="dark" />
      </ScreenLayout>
    );
  } catch (error: any) {
    setRenderError(
      error?.message || "An unknown error occurred while rendering",
    );
    return null;
  }
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: Platform.OS === "ios" ? 12 : 28,
    paddingBottom: 120,
  },
  topDecor: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 260,
    height: 220,
    overflow: "hidden",
  },
  topCurveOuter: {
    position: "absolute",
    top: -70,
    right: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: COLORS.greenWash,
  },
  topCurveMid: {
    position: "absolute",
    top: -30,
    right: -70,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.greenSoft,
    opacity: 0.85,
  },
  topCurveInner: {
    position: "absolute",
    top: 30,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(34, 197, 94, 0.18)",
  },
  stethoscopeWrap: {
    position: "absolute",
    top: 28,
    right: 8,
    transform: [{ rotate: "-18deg" }],
  },
  bottomDecor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 160,
    overflow: "hidden",
  },
  bottomCurveOuter: {
    position: "absolute",
    bottom: -90,
    left: -40,
    width: 280,
    height: 220,
    borderRadius: 140,
    backgroundColor: COLORS.greenWash,
  },
  bottomCurveMid: {
    position: "absolute",
    bottom: -70,
    left: 40,
    width: 220,
    height: 180,
    borderRadius: 110,
    backgroundColor: COLORS.greenSoft,
    opacity: 0.9,
  },
  bottomCurveInner: {
    position: "absolute",
    bottom: -50,
    right: 40,
    width: 180,
    height: 150,
    borderRadius: 90,
    backgroundColor: "rgba(34, 197, 94, 0.2)",
  },
  brandHero: {
    alignItems: "center",
    marginBottom: 28,
    marginTop: 4,
  },
  logoBadge: {
    width: 78,
    height: 78,
    borderRadius: 22,
    backgroundColor: COLORS.greenDeep,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    shadowColor: COLORS.greenDeep,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 8,
  },
  logoSpark: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FFFBEB",
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.textDark,
    letterSpacing: -0.4,
    textAlign: "center",
  },
  brandTagline: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.textDark,
    marginTop: 4,
  },
  greetingBlock: {
    marginBottom: 24,
  },
  greetingHello: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.greenDeep,
    marginBottom: 2,
  },
  greetingWelcome: {
    fontSize: 34,
    fontWeight: "800",
    color: COLORS.textDark,
    letterSpacing: -0.6,
  },
  welcomeUnderline: {
    width: 92,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.greenDeep,
    marginTop: 6,
    marginBottom: 10,
  },
  greetingHint: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  greetingPlaceholder: {
    height: 110,
    marginBottom: 24,
  },
  credentialErrorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  credentialErrorText: {
    flex: 1,
    color: "#991B1B",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  inputWrap: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 8,
  },
  inputField: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1.5,
    minHeight: 54,
  },
  inputText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: COLORS.textDark,
  },
  fieldError: {
    color: "#EF4444",
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
  },
  ctaButton: {
    marginTop: 8,
    marginBottom: 18,
    backgroundColor: COLORS.greenDeep,
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.greenDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 6,
  },
  ctaButtonDisabled: {
    backgroundColor: "#9CA3AF",
    shadowOpacity: 0,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ctaText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  forgotWrap: {
    alignItems: "center",
    marginBottom: 18,
  },
  forgotText: {
    color: COLORS.greenDeep,
    fontSize: 15,
    fontWeight: "600",
  },
  signUpRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 24,
  },
  signUpMuted: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  signUpLink: {
    color: COLORS.greenDeep,
    fontSize: 14,
    fontWeight: "700",
  },
  errorTitle: {
    color: "#DC2626",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  errorBody: {
    color: COLORS.textMuted,
    fontSize: 16,
    marginBottom: 24,
    paddingHorizontal: 16,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: COLORS.greenDeep,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: COLORS.white,
    fontWeight: "600",
  },
});

export default SignInScreen;
