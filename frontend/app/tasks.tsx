import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Header from "../components/head";

const API_BASE = "http://10.181.128.121:8000/tasks/";

const formatDisplayDate = (dateString: string) => {
  if (!dateString) return "No date";

  try {
    const dateObj = new Date(dateString.replace(" ", "T"));
    if (isNaN(dateObj.getTime())) return dateString;
    const hasTime = dateString.includes("T") || dateString.includes(":");

    const options: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      ...(hasTime && { hour: "numeric", minute: "2-digit", hour12: true }),
    };

    const formatted = new Intl.DateTimeFormat("en-US", options).format(dateObj);
    return formatted.replace(", ", " · ");
  } catch (error) {
    return dateString;
  }
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCalendarTasks = async () => {
    try {
      const response = await fetch(API_BASE);
      const data = await response.json();
      if (data.tasks) {
        setTasks(data.tasks);
      }
    } catch (error) {
      console.error("Failed to fetch tasks from calendar:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCalendarTasks();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCalendarTasks();
  };

  const toggleTaskStatus = async (id: string) => {
    const taskToToggle = tasks.find((t) => t.id === id);
    if (!taskToToggle) return;

    const newStatus =
      taskToToggle.status === "completed" ? "pending" : "completed";

    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id ? { ...task, status: newStatus } : task,
      ),
    );

    try {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id, status: newStatus }),
      });

      if (!response.ok) throw new Error("Network response was not ok");
    } catch (error) {
      console.error("Failed to sync task status", error);
      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === id ? { ...task, status: taskToToggle.status } : task,
        ),
      );
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const isCompleted = item.status === "completed";

    const rawReason = item.reason ? String(item.reason).trim() : "";
    const displayReason =
      rawReason.toLowerCase() === "none" ||
        rawReason.toLowerCase() === "n/a" ||
        rawReason === ""
        ? "Routine Follow-up"
        : rawReason;

    return (
      <View style={[styles.card, isCompleted && styles.cardCompleted]}>
        <View style={styles.cardLeft}>
          <TouchableOpacity
            style={[styles.checkbox, isCompleted && styles.checkboxChecked]}
            onPress={() => toggleTaskStatus(item.id)}
            activeOpacity={0.7}
          >
            {isCompleted && (
              <Ionicons name="checkmark" size={16} color="#FAFAFD" />
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.cardRight}>
          <Text
            style={[styles.patientName, isCompleted && styles.textCompleted]}
          >
            {item.patient}
          </Text>
          <Text
            style={[styles.reasonText, isCompleted && styles.textCompleted]}
          >
            {displayReason}
          </Text>
          <View style={styles.dateBadge}>
            <Ionicons name="calendar-outline" size={12} color="#656571" />
            <Text style={styles.dateText}>{formatDisplayDate(item.date)}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Ionicons name="sync" size={20} color="#17171C" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#17171C"
            style={{ marginTop: 50 }}
          />
        ) : (
          <FlatList
            data={tasks}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingTop: 20, paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#17171C"
              />
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                No upcoming follow-ups scheduled.
              </Text>
            }
            ListFooterComponent={
              tasks.length > 0
                ? () => (
                  <View style={styles.footerContainer}>
                    <Text style={styles.footerIcon}>🎉</Text>
                    <Text style={styles.footerTitle}>All caught up!</Text>
                    <Text style={styles.footerSubText}>
                      No more scheduled tasks.
                    </Text>
                  </View>
                )
                : undefined

            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFD" },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  pageTitle: { fontSize: 24, fontWeight: "bold", color: "#17171C" },
  subtitle: { fontSize: 14, color: "#10B981", marginTop: 4, fontWeight: "500" },
  refreshBtn: {
    padding: 8,
    borderWidth: 1,
    marginBottom: 10,
    backgroundColor: "#FFFFFF",
    borderColor: "#E4E4EC",
    borderRadius: 20,
    shadowColor: "#9797AD",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },

  card: {
    flexDirection: "row",
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
    borderColor: "#E4E4EC",
    borderRadius: 24,
    shadowColor: "#9797AD",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardCompleted: { opacity: 0.5 },
  cardLeft: { marginRight: 16, justifyContent: "center" },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#7C7C88",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: { backgroundColor: "#10B981", borderColor: "#10B981" },

  cardRight: { flex: 1 },
  patientName: { fontSize: 18, fontWeight: "bold", color: "#17171C" },
  reasonText: { fontSize: 14, color: "#33333C", marginTop: 2, marginBottom: 8 },
  textCompleted: { textDecorationLine: "line-through", color: "#7C7C88" },

  dateBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "#F1F1F7",
    borderRadius: 10,
  },
  dateText: { fontSize: 12, color: "#33333C", marginLeft: 4 },

  emptyText: {
    color: "#656571",
    textAlign: "center",
    marginTop: 40,
    fontSize: 16,
  },

  footerContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    marginTop: 10,
    opacity: 0.8,
  },
  footerIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  footerTitle: {
    color: "#17171C",
    fontSize: 16,
    fontWeight: "bold",
  },
  footerSubText: {
    color: "#7C7C88",
    fontSize: 14,
    marginTop: 4,
  },
});
