import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  Animated, StatusBar, Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Redirect } from "expo-router";
import { useFonts, Plaster_400Regular } from "@expo-google-fonts/plaster";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Rect, Defs, LinearGradient, Stop, ClipPath, G } from "react-native-svg";

import SideMenu from "../components/side-menu";

const API_BASE = "http://10.181.128.121:8000";

// All sizes below are pixels measured on the 889px-wide design, scaled to the device.
const W = Dimensions.get("window").width;
const s = (n: number) => (n * W) / 889;

const box = (x: number, y: number, w: number, h: number) => ({
  position: "absolute" as const, left: s(x), top: s(y), width: s(w), height: s(h),
});

// Text placed by its left edge and vertical centre
function T({ x, cy, size, color = "#111116", weight = "400", w, center, children }: any) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={{
        position: "absolute", left: s(x), top: s(cy - size * 0.7), width: w ? s(w) : undefined,
        fontSize: s(size), lineHeight: s(size * 1.4), color, fontWeight: weight,
        textAlign: center ? "center" : "left", includeFontPadding: false,
      }}
    >
      {children}
    </Text>
  );
}

function Icon({ name, cx, cy, size, color = "#111116" }: any) {
  return (
    <View style={[box(cx - size / 2, cy - size / 2, size, size), styles.center]}>
      <Ionicons name={name} size={s(size)} color={color} />
    </View>
  );
}

function Circle({ cx, cy, d, children }: any) {
  return <View style={[box(cx - d / 2, cy - d / 2, d, d), styles.circle, { borderRadius: s(d / 2) }]}>{children}</View>;
}

const Arrow = ({ cx, cy, d, size = 30, name = "arrow-forward" }: any) => (
  <Circle cx={cx} cy={cy} d={d}><Ionicons name={name} size={s(size)} color="#111116" /></Circle>
);

const Grad = ({ id, from, to, o1 = 1, o2 = 1, x2 = "0", y2 = "1" }: any) => (
  <LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    <Stop offset="0" stopColor={from} stopOpacity={o1} />
    <Stop offset="1" stopColor={to} stopOpacity={o2} />
  </LinearGradient>
);

// Card background with an optional soft wave
function Surface({ w, h, r, wave, id, from = "#F7F7FB", to = "#EDEDF4" }: any) {
  return (
    <Svg width={s(w)} height={s(h)} viewBox={`0 0 ${w} ${h}`} style={StyleSheet.absoluteFill}>
      <Defs>
        <Grad id={`bg${id}`} from={from} to={to} x2="1" />
        <Grad id={`wv${id}`} from="#C5C6D3" to="#E4E4EC" o1={0.75} o2={0.15} />
        <ClipPath id={`cl${id}`}><Rect width={w} height={h} rx={r} /></ClipPath>
      </Defs>
      <G clipPath={`url(#cl${id})`}>
        <Rect width={w} height={h} fill={`url(#bg${id})`} />
        {wave && <Path d={wave} fill={`url(#wv${id})`} />}
      </G>
    </Svg>
  );
}

// Silver ribbon. Coordinates match the screenshot; it rises above the card.
function Hero() {
  return (
    <Svg width={s(821)} height={s(387)} viewBox="36 190 821 387" style={{ position: "absolute", left: 0, top: s(-27) }}>
      <Defs>
        <Grad id="card" from="#F6F6FA" to="#EBEBF3" x2="1" />
        <Grad id="faint" from="#C9CAD6" to="#ECECF3" o1={0.8} o2={0.5} />
        <Grad id="back" from="#E2E3EB" to="#565968" y2="0.85" />
        <Grad id="white" from="#FFFFFF" to="#BFC1CF" x2="0.3" />
        <Grad id="dark" from="#444757" to="#BFC1CD" />
        <ClipPath id="clip">
          <Path d="M36 180 H857 V541 Q857 577 821 577 H72 Q36 577 36 541 V253 Q36 217 72 217 H450 V180 Z" />
        </ClipPath>
      </Defs>
      <Rect x={36} y={217} width={821} height={360} rx={36} fill="url(#card)" stroke="#E1E1EA" strokeWidth={2} />
      <G clipPath="url(#clip)">
        <Path d="M390 577 C480 545 535 470 548 385 C555 310 560 260 600 205 L640 215 C590 300 600 450 500 577 Z" fill="url(#faint)" />
        <Path d="M455 577 C540 525 560 450 556 370 C553 285 565 195 660 191 C720 190 775 212 825 216 L857 225 V577 Z" fill="url(#back)" />
        <Path d="M480 577 C590 540 600 450 635 375 C680 280 745 255 825 217 L857 230 V342 C770 310 700 325 660 385 C615 455 620 540 545 577 Z" fill="url(#white)" />
        <Path d="M545 577 C620 540 615 455 660 385 C700 325 770 310 857 342 V577 Z" fill="url(#dark)" />
        <Path d="M620 577 C705 535 760 440 857 400 V455 C780 490 735 545 690 577 Z" fill="#FFFFFF" opacity={0.22} />
        <Path d="M755 577 C790 540 820 505 857 480 V577 Z" fill="#E6E7EF" opacity={0.6} />
      </G>
    </Svg>
  );
}

const QUICK_ACTIONS = [
  { title: "Voice Scribe", subtitle: "Speak. Convert.", icon: "mic-outline", route: "/voice", x: 8, y: 0 },
  { title: "Records", subtitle: "Find Instantly.", icon: "folder-outline", route: "/records", x: 430, y: 0 },
  { title: "Calendar", subtitle: "Plan Ahead.", icon: "calendar-outline", route: "/tasks", x: 8, y: 237 },
  { title: "Inventory", subtitle: "Track Stock.", icon: "cube-outline", route: "/stock", x: 430, y: 237 },
];

export default function DashboardPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useFonts({ Plaster_400Regular });
  const go = (route: string) => router.push(route as any);
  const [menuOpen, setMenuOpen] = useState(false);

  const [isInitializing, setIsInitializing] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loadingStats, setLoadingStats] = useState(true);
  const [profile, setProfile] = useState({ name: "", role: "", district: "", phc: "" });
  const [stats, setStats] = useState({ patients: 0, tasks: 0, lowStock: 0 });
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const fade = useRef(new Animated.Value(0)).current;

  const fetchDashboardData = async () => {
    setLoadingStats(true);
    const load = async (path: string) => {
      try {
        const res = await fetch(`${API_BASE}/${path}/`);
        return res.ok ? await res.json() : null;
      } catch (error) {
        console.log(`${path} error:`, error);
        return null;
      }
    };
    const [records, tasks, inventory] = await Promise.all([load("records"), load("tasks"), load("inventory")]);
    const low = (Array.isArray(inventory?.inventory) ? inventory.inventory : []).filter(
      (item: any) => parseInt(item.quantity, 10) < 20
    );
    setStats({
      patients: Array.isArray(records?.sbar_history) ? records.sbar_history.length : 0,
      tasks: Array.isArray(tasks?.tasks) ? tasks.tasks.filter((t: any) => t.status === "pending").length : 0,
      lowStock: low.length,
    });
    setLowStockItems(low.slice(0, 3));
    setLoadingStats(false);
  };

  useEffect(() => {
    (async () => {
      try {
        if ((await AsyncStorage.getItem("@medox_first_launch")) !== "false") {
          setNeedsOnboarding(true);
          return;
        }
        const saved = await AsyncStorage.getItem("@medox_profile");
        if (saved) setProfile(JSON.parse(saved));
        await fetchDashboardData();
      } catch (error) {
        console.error("Initialization Error:", error);
        setNeedsOnboarding(true);
      } finally {
        setIsInitializing(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isInitializing) {
      Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }).start();
    }
  }, [isInitializing]);

  if (isInitializing) {
    return <View style={[styles.screen, styles.center]}><ActivityIndicator size="large" color="#777B8D" /></View>;
  }
  if (needsOnboarding) return <Redirect href="/onboarding" />;

  // "ANM · Dgbu, Fybb": role, then PHC and district
  const location = [profile.role, [profile.phc, profile.district].filter(Boolean).join(", ")]
    .filter(Boolean).join(" · ") || "Healthcare Dashboard";

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <Animated.ScrollView
        style={{ opacity: fade }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + s(14), paddingBottom: insets.bottom + s(40), paddingHorizontal: s(36) }}
      >
        {/* HEADER */}
        <View style={{ height: s(84) }}>
          <T x={20} cy={43} size={49} weight="800">Medo</T>
          <Text
            allowFontScaling={false}
            style={{ position: "absolute", left: s(155), top: s(-4), fontFamily: "Plaster_400Regular", fontSize: s(66), lineHeight: s(92), color: "#7C7C88" }}
          >
            X
          </Text>
          <TouchableOpacity activeOpacity={0.75} onPress={() => setMenuOpen(true)} style={[box(727, 0, 84, 84), styles.circle, { borderRadius: s(42) }]}>
            <Ionicons name="menu" size={s(44)} color="#111116" />
          </TouchableOpacity>
        </View>

        {/* WELCOME */}
        <View style={[styles.shadow, { height: s(360), marginTop: s(49), borderRadius: s(36) }]}>
          <Hero />
          <T x={42} cy={83} size={44} color="#51525F">Welcome back,</T>
          <T x={42} cy={149} size={66} weight="800" w={520}>{profile.name || "Nurse"} 👋</T>
          <T x={42} cy={216} size={28} color="#656776">Smarter tools. Greater productivity.</T>
          <View style={[styles.badge, { left: s(40), top: s(265), height: s(59), borderRadius: s(30), paddingHorizontal: s(22), gap: s(13), maxWidth: s(600) }]}>
            <Ionicons name="location" size={s(29)} color="#33343F" />
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: s(23), color: "#41414C", flexShrink: 1 }}>{location}</Text>
          </View>
        </View>

        {/* SUMMARY */}
        <View style={[styles.card, { height: s(278), marginTop: s(40), borderRadius: s(36) }]}>
          <View style={[box(2, 94, 815, 180), styles.panel, { borderRadius: s(36) }]} />
          <Icon name="stats-chart" cx={57} cy={48} size={38} />
          <T x={103} cy={48} size={32} weight="700">Today’s Summary</T>
          <TouchableOpacity onPress={() => go("/records")} style={box(748, 24, 48, 48)}>
            <Arrow cx={24} cy={24} d={48} size={28} name="chevron-forward" />
          </TouchableOpacity>
          {loadingStats ? (
            <ActivityIndicator color="#777B8D" style={box(0, 100, 821, 160)} />
          ) : (
            [
              { icon: "document-text-outline", value: stats.patients, label: "RECORDS", cx: 146 },
              { icon: "people-outline", value: stats.tasks, label: "FOLLOW-UPS", cx: 411 },
              { icon: "cube-outline", value: stats.lowStock, label: "LOW STOCK", cx: 674 },
            ].map((item) => (
              <React.Fragment key={item.label}>
                <Icon name={item.icon} cx={item.cx} cy={136} size={38} />
                <T x={item.cx - 100} w={200} center cy={188} size={43} weight="700">{item.value}</T>
                <T x={item.cx - 100} w={200} center cy={232} size={22} color="#5F606C">{item.label}</T>
              </React.Fragment>
            ))
          )}
          <View style={[box(280, 119, 2, 128), styles.divider]} />
          <View style={[box(545, 119, 2, 128), styles.divider]} />
        </View>

        {/* AI ASSISTANT */}
        <TouchableOpacity activeOpacity={0.8} onPress={() => go("/chat")} style={[styles.card, { height: s(147), marginTop: s(36), borderRadius: s(42) }]}>
          <Surface id="ai" w={819} h={147} r={42} from="#F3F3F8" to="#E9E9F1" wave="M390 147 C505 120 565 5 690 0 H819 V147 Z" />
          <Svg width={s(62)} height={s(62)} viewBox="0 0 62 62" style={box(61, 43, 62, 62)}>
            <Path d="M31 0 C34 18 44 28 62 31 C44 34 34 44 31 62 C28 44 18 34 0 31 C18 28 28 18 31 0 Z" fill="#20212B" />
          </Svg>
          <T x={180} cy={55} size={35} weight="700">AI Assistant</T>
          <T x={180} cy={94} size={24} color="#51525F">Ask. Automate. Achieve.</T>
          <Arrow cx={754} cy={74} d={72} size={36} />
        </TouchableOpacity>

        {/* LOW STOCK (only appears when something is low) */}
        {!loadingStats && lowStockItems.length > 0 && (
          <View style={styles.alert}>
            <Text style={styles.alertTitle}>⚠ Restock Required</Text>
            {lowStockItems.map((item, i) => (
              <View key={i} style={styles.alertItem}>
                <Text style={{ color: "#17171C" }}>{item.name}</Text>
                <Text style={styles.alertTitle}>Qty: {item.quantity}</Text>
              </View>
            ))}
          </View>
        )}

        {/* QUICK ACCESS */}
        <View style={{ height: s(40), marginTop: s(48) }}>
          <View style={[box(9, 4, 32, 32), styles.center, { backgroundColor: "#111116", borderRadius: s(16), elevation: 3 }]}>
            <Ionicons name="flash" size={s(19)} color="#FFF" />
          </View>
          <T x={58} cy={20} size={31} weight="600">Quick Access</T>
          <T x={683} cy={21} size={25} weight="500">View all</T>
          <Icon name="arrow-forward" cx={798} cy={21} size={32} />
        </View>

        <View style={{ height: s(445), marginTop: s(22) }}>
          {QUICK_ACTIONS.map((a) => (
            <TouchableOpacity key={a.title} activeOpacity={0.75} onPress={() => go(a.route)} style={[box(a.x, a.y, 394, 208), styles.card, { borderRadius: s(40) }]}>
              <Surface id={a.title.replace(" ", "")} w={392} h={206} r={40} wave="M190 206 C275 170 285 35 392 15 V206 Z" />
              <Circle cx={80} cy={56} d={72} />
              <Icon name={a.icon} cx={80} cy={56} size={56} />
              <T x={46} cy={122} size={29} weight="700">{a.title}</T>
              <T x={46} cy={161} size={23} color="#5F606C">{a.subtitle}</T>
              <Arrow cx={344} cy={160} d={50} />
            </TouchableOpacity>
          ))}
        </View>
      </Animated.ScrollView>
      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAFAFD" },
  center: { alignItems: "center", justifyContent: "center" },
  shadow: { backgroundColor: "#F1F1F7", shadowColor: "#9797AD", shadowOpacity: 0.16, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  card: { backgroundColor: "#F5F5FA", borderWidth: 1, borderColor: "#E1E1EA", shadowColor: "#9797AD", shadowOpacity: 0.14, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  circle: { alignItems: "center", justifyContent: "center", backgroundColor: "#F9F9FD", borderWidth: 1, borderColor: "#E8E8F0", shadowColor: "#9797AD", shadowOpacity: 0.16, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  badge: { position: "absolute", flexDirection: "row", alignItems: "center", backgroundColor: "#F9F9FD", borderWidth: 1, borderColor: "#E3E3EC", elevation: 2 },
  panel: { backgroundColor: "#F8F8FC", borderTopWidth: 1, borderColor: "#FFFFFF" },
  divider: { backgroundColor: "#DCDCE5" },
  alert: { backgroundColor: "#FFF8F8", borderRadius: 20, borderWidth: 1, borderColor: "#F2DCDC", padding: 16, marginTop: 16 },
  alertTitle: { color: "#D95B65", fontWeight: "700" },
  alertItem: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
});