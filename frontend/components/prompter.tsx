import React from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface PrompterProps {
  input: string;
  setInput: (text: string) => void;
  handleGen: () => void;
  isLoading: boolean;
  onCameraPress: () => void;
  onDocumentPress: () => void; // <--- NEW PROP
}

export default function Prompter({
  input,
  setInput,
  handleGen,
  isLoading,
  onCameraPress,
  onDocumentPress,
}: PrompterProps) {
  return (
    <View style={styles.container}>
      {/* Camera Button */}
      <TouchableOpacity onPress={onCameraPress} style={styles.iconButton}>
        <Ionicons name="camera-outline" size={24} color="#656571" />
      </TouchableOpacity>

      {/* Document Button (New) */}
      <TouchableOpacity onPress={onDocumentPress} style={styles.iconButton}>
        <Ionicons name="attach-outline" size={24} color="#656571" />
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="Ask MedoX..."
        placeholderTextColor="#92929D"
        value={input}
        onChangeText={setInput}
        multiline
      />

      <TouchableOpacity
        style={[styles.sendButton, !input.trim() && styles.disabledButton]}
        onPress={handleGen}
        disabled={isLoading || !input.trim()}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderColor: "#E4E4EC",
    borderRadius: 24,
    shadowColor: "#9797AD",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  iconButton: {
    padding: 8,
    marginRight: 2,
  },
  input: {
    flex: 1,
    color: "#17171C",
    fontSize: 16,
    maxHeight: 100,
    paddingHorizontal: 8,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#17171C",
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#92929D",
    opacity: 0.6,
  },
});
