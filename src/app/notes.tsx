import { useState } from "react";
import {
  Alert,
  Button,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function LatihanDaftar() {
  const insets = useSafeAreaInsets();
  const [nama, setNama] = useState("");

  function handleDaftar() {
    if (!nama.trim()) {
      Alert.alert("Perhatian", "Masukkan nama terlebih dahulu.");
      return;
    }

    Alert.alert("Berhasil", `Nama ${nama.trim()} berhasil ditambahkan.`);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
          gap: 12,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ fontSize: 24, fontWeight: "800" }}>Latihan Daftar</Text>
        <TextInput
          placeholder="Masukkan nama"
          value={nama}
          onChangeText={setNama}
          autoCapitalize="words"
        />
        <Button title="Tambah" onPress={handleDaftar} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
