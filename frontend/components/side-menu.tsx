import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ITEMS = [
  { title: "Dashboard", icon: "home", route: "/" },
  { title: "AI Assistant", icon: "chatbubbles", route: "/chat" },
  { title: "Voice Scribe", icon: "mic", route: "/voice" },
  { title: "Records", icon: "receipt", route: "/records" },
  { title: "Tasks", icon: "calendar", route: "/tasks" },
  { title: "Stock", icon: "cube", route: "/stock" },
];

export default function SideMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const open = (route: string) => {
    onClose();
    if (route !== "/") router.push(route as any);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.row}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} />
        <View style={[styles.panel, { paddingTop: insets.top + 24 }]}>
          <Text style={styles.title}>Menu</Text>
          {ITEMS.map((item) => (
            <TouchableOpacity key={item.title} style={styles.item} onPress={() => open(item.route)}>
              <Ionicons name={item.icon as any} size={20} color="#24242B" />
              <Text style={styles.label}>{item.title}</Text>
              <Ionicons name="chevron-forward" size={20} color="#92929D" />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: "row" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.25)" },
  panel: { width: "75%", backgroundColor: "#FFFFFF", paddingHorizontal: 24, borderTopLeftRadius: 28, borderBottomLeftRadius: 28 },
  title: { fontSize: 20, fontWeight: "600", color: "#17171C", marginBottom: 24 },
  item: { flexDirection: "row", alignItems: "center", gap: 15, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#E8E8EF" },
  label: { flex: 1, fontSize: 16, fontWeight: "500", color: "#24242B" },
});