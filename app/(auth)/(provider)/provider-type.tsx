import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AuthScreenLayout from "../../../components/AuthScreenLayout";
import { AUTH_COLORS, authScreenStyles } from "../../../lib/authScreenTheme";
import apiClient from "../../../lib/api";

type RoleItem = {
  _id: string;
  name: string;
  label: string;
  description?: string;
  icon?: string;
};

const VALID_FEATHER_ICONS = new Set<string>([
  "user-check",
  "heart",
  "activity",
  "users",
  "clipboard",
  "briefcase",
  "shield",
  "eye",
  "smile",
  "plus-circle",
]);

type RolePalette = {
  icon: string;
  bg: string;
  border: string;
  arrowBg: string;
};

const ROLE_COLOR_PALETTE: RolePalette[] = [
  { icon: "#16A34A", bg: "#DCFCE7", border: "#86EFAC", arrowBg: "#DCFCE7" }, // Green
  { icon: "#2563EB", bg: "#DBEAFE", border: "#93C5FD", arrowBg: "#DBEAFE" }, // Blue
  { icon: "#D97706", bg: "#FEF3C7", border: "#FCD34D", arrowBg: "#FEF3C7" }, // Amber
  { icon: "#7C3AED", bg: "#EDE9FE", border: "#C4B5FD", arrowBg: "#EDE9FE" }, // Purple
  { icon: "#DB2777", bg: "#FCE7F3", border: "#F9A8D4", arrowBg: "#FCE7F3" }, // Pink
  { icon: "#0891B2", bg: "#CFFAFE", border: "#67E8F9", arrowBg: "#CFFAFE" }, // Cyan
  { icon: "#DC2626", bg: "#FEE2E2", border: "#FCA5A5", arrowBg: "#FEE2E2" }, // Red
  { icon: "#4F46E5", bg: "#E0E7FF", border: "#A5B4FC", arrowBg: "#E0E7FF" }, // Indigo
];

function getRolePalette(index: number): RolePalette {
  return ROLE_COLOR_PALETTE[index % ROLE_COLOR_PALETTE.length];
}

function resolveIcon(icon?: string): React.ComponentProps<typeof Feather>["name"] {
  if (icon && VALID_FEATHER_ICONS.has(icon)) {
    return icon as React.ComponentProps<typeof Feather>["name"];
  }
  return "user-check";
}

export default function ProviderTypeScreen() {
  const { cellphoneNumber = "" } = useLocalSearchParams<{
    cellphoneNumber?: string;
  }>();

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get("/app/role/all-roles");
      const list = Array.isArray(response.data?.roles) ? response.data.roles : [];
      setRoles(list);
    } catch (err) {
      console.error("Failed to load provider roles:", err);
      setError("Could not load available professions. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const go = (roleName: string) =>
    router.push({
      pathname: "/(auth)/(provider)/provder-registration",
      params: { cellphoneNumber, providerType: roleName },
    });

  return (
    <AuthScreenLayout
      greeting="Hello there!"
      greetingSub="Select your specialty."
      scrollBottomPadding={24}
    >
      <Text style={authScreenStyles.sectionTitle}>Choose your profession</Text>

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={AUTH_COLORS.green} />
          <Text style={styles.stateText}>Loading professions...</Text>
        </View>
      ) : error ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={loadRoles}
            activeOpacity={0.85}
          >
            <Text style={styles.retryBtnText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : roles.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>
            No provider roles are available right now.
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {Array.from({ length: Math.ceil(roles.length / 2) }).map((_, rowIndex) => {
            const row = roles.slice(rowIndex * 2, rowIndex * 2 + 2);
            return (
              <View key={rowIndex} style={styles.row}>
                {row.map((role, colIndex) => {
                  const palette = getRolePalette(rowIndex * 2 + colIndex);
                  return (
                    <TouchableOpacity
                      key={role._id || role.name}
                      style={[
                        styles.card,
                        {
                          borderColor: palette.border,
                          shadowColor: palette.icon,
                        },
                      ]}
                      onPress={() => go(role.name)}
                      activeOpacity={0.85}
                    >
                      <View
                        style={[
                          styles.iconCircle,
                          { backgroundColor: palette.bg },
                        ]}
                      >
                        <Feather
                          name={resolveIcon(role.icon)}
                          size={28}
                          color={palette.icon}
                        />
                      </View>
                      <Text style={styles.cardTitle}>{role.label}</Text>
                      {role.description ? (
                        <Text style={styles.cardDesc}>{role.description}</Text>
                      ) : null}
                      <View
                        style={[
                          styles.cardArrow,
                          { backgroundColor: palette.arrowBg },
                        ]}
                      >
                        <Feather
                          name="arrow-right"
                          size={16}
                          color={palette.icon}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
                {row.length === 1 ? <View style={styles.cardSpacer} /> : null}
              </View>
            );
          })}
        </View>
      )}
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    color: AUTH_COLORS.textMuted,
    textAlign: "center",
  },
  errorText: {
    fontSize: 14,
    color: "#DC2626",
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: AUTH_COLORS.green,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: AUTH_COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
  grid: {
    gap: 14,
  },
  row: {
    flexDirection: "row",
    gap: 14,
  },
  card: {
    flex: 1,
    backgroundColor: AUTH_COLORS.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AUTH_COLORS.inputBorder,
    padding: 16,
    alignItems: "center",
    shadowColor: AUTH_COLORS.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  cardSpacer: {
    flex: 1,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AUTH_COLORS.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: AUTH_COLORS.textDark,
    textAlign: "center",
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: AUTH_COLORS.textMuted,
    textAlign: "center",
    fontWeight: "500",
  },
  cardArrow: {
    marginTop: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(187, 247, 208, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
