import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import socketService from "../lib/socket";
import { useAuth } from "../context/AuthContext";

interface ChatMessage {
  _id: string;
  consultationId: string;
  senderId: string;
  senderRole?: string;
  senderName?: string;
  text: string;
  createdAt: string;
}

const DELETE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

function TypingDots() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: -4,
            duration: 280,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 280,
            useNativeDriver: true,
          }),
          Animated.delay(300),
        ]),
      );

    const a1 = animateDot(dot1, 0);
    const a2 = animateDot(dot2, 140);
    const a3 = animateDot(dot3, 280);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.dotsRow}>
      {[dot1, dot2, dot3].map((anim, idx) => (
        <Animated.View
          key={idx}
          style={[styles.dot, { transform: [{ translateY: anim }] }]}
        />
      ))}
    </View>
  );
}

export default function ConsultationChatScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    consultationId?: string;
    otherPartyName?: string;
    otherPartyRole?: string;
  }>();

  const consultationId = String(params.consultationId || "");
  const otherPartyName = String(params.otherPartyName || "Consultation Chat");
  const otherPartyRole = String(params.otherPartyRole || "");

  const initials = otherPartyName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "HC";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [inputText, setInputText] = useState("");
  const [otherTypingName, setOtherTypingName] = useState<string | null>(null);
  const [closedReason, setClosedReason] = useState<"completed" | "cancelled" | null>(
    null,
  );
  const [nowTick, setNowTick] = useState(Date.now());

  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const currentUserId = String(user?.userId || "");

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!consultationId || !currentUserId) return;
    try {
      socketService.connect(currentUserId, user?.role);
      const res = await socketService.getConsultationMessages(
        consultationId,
        currentUserId,
      );
      if (res.ok) {
        setMessages(res.messages || []);
        setChatOpen(Boolean(res.chatOpen));
        if (!res.chatOpen) {
          if (res.status === "cancelled") setClosedReason("cancelled");
          else if (res.status === "completed") setClosedReason("completed");
          else setClosedReason("completed");
        } else {
          setClosedReason(null);
        }
      } else {
        Alert.alert(
          "Unable to Load Chat",
          res.message || "Please try again shortly.",
        );
      }
    } catch (error) {
      console.error("Failed to fetch consultation messages:", error);
      Alert.alert("Unable to Load Chat", "Please try again shortly.");
    } finally {
      setIsLoading(false);
    }
  }, [consultationId, currentUserId, user?.role]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (!consultationId || !currentUserId) return;

    socketService.connect(currentUserId, user?.role);
    socketService.joinConsultationChat(consultationId);

    const offNew = socketService.onConsultationMessageNew((payload) => {
      if (payload.consultationId !== consultationId || !payload.message) return;
      const incoming = payload.message;
      if (String(incoming.senderId) !== currentUserId) {
        Vibration.vibrate(20);
      }
      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        return [...prev, incoming];
      });
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 60);
    });

    const offDeleted = socketService.onConsultationMessageDeleted((payload) => {
      if (payload.consultationId !== consultationId) return;
      setMessages((prev) => prev.filter((m) => m._id !== payload.deletedId));
    });

    const offTyping = socketService.onConsultationUserTyping((payload) => {
      if (payload.consultationId !== consultationId) return;
      if (payload.userId && payload.userId === currentUserId) return;
      setOtherTypingName(
        payload.isTyping ? payload.userName || otherPartyName : null,
      );
    });

    const offClosed = socketService.onConsultationChatClosed((payload) => {
      if (payload.consultationId !== consultationId) return;
      setChatOpen(false);
      setOtherTypingName(null);
      setClosedReason(
        payload.reason === "cancelled" ? "cancelled" : "completed",
      );
    });

    return () => {
      if (isTypingRef.current) {
        socketService.emitConsultationTyping(
          consultationId,
          currentUserId,
          user?.fullname || "",
          false,
        );
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      socketService.leaveConsultationChat(consultationId);
      if (typeof offNew === "function") offNew();
      if (typeof offDeleted === "function") offDeleted();
      if (typeof offTyping === "function") offTyping();
      if (typeof offClosed === "function") offClosed();
    };
  }, [consultationId, currentUserId, user?.role, user?.fullname, otherPartyName]);

  const handleTextChange = (text: string) => {
    setInputText(text);
    if (!chatOpen || !consultationId || !currentUserId) return;

    if (!isTypingRef.current && text.trim().length > 0) {
      isTypingRef.current = true;
      socketService.emitConsultationTyping(
        consultationId,
        currentUserId,
        user?.fullname || "",
        true,
      );
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (text.trim().length === 0) {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socketService.emitConsultationTyping(
          consultationId,
          currentUserId,
          user?.fullname || "",
          false,
        );
      }
      return;
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socketService.emitConsultationTyping(
          consultationId,
          currentUserId,
          user?.fullname || "",
          false,
        );
      }
    }, 2000);
  };

  const handleSend = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || !chatOpen || isSending || !consultationId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      socketService.emitConsultationTyping(
        consultationId,
        currentUserId,
        user?.fullname || "",
        false,
      );
    }

    setIsSending(true);
    setInputText("");
    try {
      const res = await socketService.sendConsultationMessage(
        consultationId,
        currentUserId,
        trimmed,
      );
      if (res.ok && res.message) {
        const created: ChatMessage = res.message;
        setMessages((prev) => {
          if (prev.some((m) => m._id === created._id)) return prev;
          return [...prev, created];
        });
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 60);
      } else {
        setInputText(trimmed);
        Alert.alert(
          "Message Not Sent",
          typeof res.message === "string"
            ? res.message
            : "Failed to send message.",
        );
      }
    } catch {
      setInputText(trimmed);
      Alert.alert("Message Not Sent", "Failed to send message.");
    } finally {
      setIsSending(false);
    }
  };

  const canDeleteMessage = (msg: ChatMessage) => {
    if (String(msg.senderId) !== currentUserId) return false;
    const ageMs = nowTick - new Date(msg.createdAt).getTime();
    return ageMs < DELETE_WINDOW_MS;
  };

  const confirmDeleteMessage = (msg: ChatMessage) => {
    if (!canDeleteMessage(msg)) return;
    Alert.alert(
      "Delete Message",
      "Are you sure you want to delete this message?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await socketService.deleteConsultationMessage(
                consultationId,
                msg._id,
                currentUserId,
              );
              if (res.ok) {
                setMessages((prev) => prev.filter((m) => m._id !== msg._id));
              } else {
                Alert.alert(
                  "Cannot Delete",
                  res.message ||
                    "Messages can only be deleted within 5 minutes of sending.",
                );
              }
            } catch {
              Alert.alert(
                "Cannot Delete",
                "Messages can only be deleted within 5 minutes of sending.",
              );
            }
          },
        },
      ],
    );
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMine = String(item.senderId) === currentUserId;
    const deletable = canDeleteMessage(item);

    if (isMine) {
      return (
        <View style={[styles.messageRow, styles.messageRowMine]}>
          <TouchableOpacity
            activeOpacity={deletable ? 0.85 : 1}
            onLongPress={() => deletable && confirmDeleteMessage(item)}
            style={styles.bubbleMineWrap}
          >
            <View style={[styles.bubble, styles.bubbleMine]}>
              <Text style={styles.messageTextMine}>{item.text}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.timeTextMine}>
                  {formatTime(item.createdAt)}
                </Text>
                {deletable && (
                  <TouchableOpacity
                    onPress={() => confirmDeleteMessage(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.deleteBtn}
                  >
                    <Feather
                      name="trash-2"
                      size={12}
                      color="rgba(255,255,255,0.9)"
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.messageRow, styles.messageRowOther]}>
        <View style={[styles.bubble, styles.bubbleOther]}>
          {!!item.senderName && (
            <Text style={styles.senderName}>{item.senderName}</Text>
          )}
          <Text style={styles.messageTextOther}>{item.text}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.timeTextOther}>
              {formatTime(item.createdAt)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Vibrant Header */}
      <View style={styles.headerBg}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="arrow-left" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
              {chatOpen && <View style={styles.onlineDot} />}
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {otherPartyName}
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {otherTypingName
                  ? "Typing..."
                  : otherPartyRole
                    ? otherPartyRole.charAt(0).toUpperCase() +
                      otherPartyRole.slice(1)
                    : "Consultation"}
              </Text>
            </View>

            <View
              style={[
                styles.statusPill,
                chatOpen ? styles.statusPillOpen : styles.statusPillClosed,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: chatOpen ? "#4ADE80" : "#CBD5E1" },
                ]}
              />
              <Text style={styles.statusPillText}>
                {chatOpen ? "Active" : "Closed"}
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1D4ED8" />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={renderMessage}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: false })
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconCircle}>
                  <Feather name="message-circle" size={34} color="#1D4ED8" />
                </View>
                <Text style={styles.emptyTitle}>Start the conversation</Text>
                <Text style={styles.emptySub}>
                  {chatOpen
                    ? "Send a message to coordinate your consultation in real time."
                    : "Messaging is closed for this consultation."}
                </Text>
              </View>
            }
          />
        )}

        {/* Animated Typing Bubble */}
        {!!otherTypingName && chatOpen && (
          <View style={styles.typingWrap}>
            <View style={styles.typingBubble}>
              <TypingDots />
              <Text style={styles.typingText}>
                {otherTypingName} is typing
              </Text>
            </View>
          </View>
        )}

        {/* Floating Composer or Closed Banner */}
        <SafeAreaView edges={["bottom"]} style={styles.bottomSafe}>
          {chatOpen ? (
            <View style={styles.inputBar}>
              <TextInput
                style={styles.input}
                placeholder="Write a message..."
                placeholderTextColor="#94A3B8"
                value={inputText}
                onChangeText={handleTextChange}
                multiline
                maxLength={2000}
              />
              <TouchableOpacity
                onPress={handleSend}
                disabled={!inputText.trim() || isSending}
                activeOpacity={0.85}
                style={[
                  styles.sendBtn,
                  (!inputText.trim() || isSending) && styles.sendBtnDisabled,
                ]}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Feather name="send" size={18} color="#FFF" />
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.closedBanner}>
              <View style={styles.closedIconWrap}>
                <Feather name="lock" size={15} color="#475569" />
              </View>
              <Text style={styles.closedBannerText}>
                {closedReason === "cancelled"
                  ? "Consultation cancelled. Messaging is closed and messages will be automatically deleted after 7 days."
                  : "Consultation completed. Messaging is closed and messages will be automatically deleted after 7 days."}
              </Text>
            </View>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F1F5F9" },
  headerBg: { backgroundColor: "#1D4ED8" },
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.16)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  onlineDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#4ADE80",
    borderWidth: 2,
    borderColor: "#1D4ED8",
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: "#FFFFFF" },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.82)",
    marginTop: 1,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusPillOpen: { backgroundColor: "rgba(255,255,255,0.18)" },
  statusPillClosed: { backgroundColor: "rgba(15,23,42,0.28)" },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusPillText: { fontSize: 11, fontWeight: "700", color: "#FFFFFF" },
  listContent: { paddingHorizontal: 14, paddingVertical: 16, flexGrow: 1 },
  emptyBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 72,
  },
  emptyIconCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: "#0F172A" },
  emptySub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 6,
    textAlign: "center",
    paddingHorizontal: 36,
    lineHeight: 19,
  },
  messageRow: { marginBottom: 10, flexDirection: "row" },
  messageRowMine: { justifyContent: "flex-end" },
  messageRowOther: { justifyContent: "flex-start" },
  bubbleMineWrap: {
    maxWidth: "82%",
    shadowColor: "#1D4ED8",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bubbleMine: {
    backgroundColor: "#1D4ED8",
    borderBottomRightRadius: 6,
  },
  bubbleOther: {
    maxWidth: "82%",
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  senderName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1D4ED8",
    marginBottom: 3,
  },
  messageTextMine: { fontSize: 15, lineHeight: 21, color: "#FFFFFF" },
  messageTextOther: { fontSize: 15, lineHeight: 21, color: "#0F172A" },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 4,
    gap: 8,
  },
  timeTextMine: { fontSize: 10, color: "rgba(255,255,255,0.8)" },
  timeTextOther: { fontSize: 10, color: "#94A3B8" },
  deleteBtn: { paddingLeft: 4 },
  typingWrap: {
    paddingHorizontal: 14,
    paddingBottom: 8,
    alignItems: "flex-start",
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  dotsRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#2563EB",
  },
  typingText: { fontSize: 12, fontWeight: "500", color: "#475569" },
  bottomSafe: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: "#F1F5F9",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    color: "#0F172A",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1D4ED8",
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: {
    backgroundColor: "#94A3B8",
  },
  closedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#F8FAFC",
  },
  closedIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  closedBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
  },
});
