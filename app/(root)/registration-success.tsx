import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ScreenLayout from "../../components/ScreenLayout";

const COLORS = {
  bg: "#FFFFFF",
  textDark: "#0F3D24",
  textMuted: "#6B7280",
  green: "#22C55E",
  greenDeep: "#16A34A",
  greenSoft: "#DCFCE7",
  greenWash: "#ECFDF5",
  white: "#FFFFFF",
  amber: "#D97706",
  amberSoft: "#FEF3C7",
};

export default function RegistrationSuccessScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.86)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <ScreenLayout backgroundColor={COLORS.bg}>
      <View style={styles.root}>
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

        <View style={styles.bottomDecor} pointerEvents="none">
          <View style={styles.bottomCurveOuter} />
          <View style={styles.bottomCurveMid} />
          <View style={styles.bottomCurveInner} />
        </View>

        <Animated.View
          style={[
            styles.content,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.brandHero}>
            <View style={styles.logoBadge}>
              <MaterialCommunityIcons
                name="heart-pulse"
                size={38}
                color={COLORS.white}
              />
              <View style={styles.logoSpark}>
                <Feather name="zap" size={11} color="#F59E0B" />
              </View>
            </View>
            <Text style={styles.brandTitle}>Health Connect Namibia</Text>
            <Text style={styles.brandTagline}>Care that finds you</Text>
          </View>

          <View style={styles.successIconWrap}>
            <View style={styles.successIconOuter}>
              <Feather name="check" size={36} color={COLORS.white} />
            </View>
          </View>

          <Text style={styles.heading}>Registration Successful</Text>
          <View style={styles.underline} />

          <Text style={styles.message}>
            Your account has been successfully created and is waiting for
            review.
          </Text>
          <Text style={styles.subMessage}>
            Once approved, you will be able to commence.
          </Text>

          <View style={styles.pendingBadge}>
            <Feather name="clock" size={16} color={COLORS.amber} />
            <Text style={styles.pendingText}>Pending verification</Text>
          </View>

          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => router.replace("/(root)/sign-in")}
            activeOpacity={0.85}
          >
            <View style={styles.ctaRow}>
              <Text style={styles.ctaText}>OK</Text>
              <Feather name="arrow-right" size={20} color={COLORS.white} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
      <StatusBar style="dark" />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: Platform.OS === "ios" ? 24 : 40,
    paddingBottom: 40,
    justifyContent: "center",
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
  successIconWrap: {
    alignItems: "center",
    marginBottom: 18,
  },
  successIconOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.greenDeep,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.greenDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  heading: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.textDark,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  underline: {
    alignSelf: "center",
    width: 92,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.greenDeep,
    marginTop: 8,
    marginBottom: 18,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    color: COLORS.textMuted,
    textAlign: "center",
    marginBottom: 10,
  },
  subMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textMuted,
    textAlign: "center",
    marginBottom: 22,
  },
  pendingBadge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.amberSoft,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 28,
  },
  pendingText: {
    color: COLORS.amber,
    fontSize: 14,
    fontWeight: "700",
  },
  ctaButton: {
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
});
