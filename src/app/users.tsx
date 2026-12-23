import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ApiUser {
  id: number;
  firstName: string;
  lastName: string;
}

interface UsersResponse {
  users: ApiUser[];
}

export default function UsersScreen() {
  const insets = useSafeAreaInsets();
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      try {
        const response = await fetch("https://dummyjson.com/users?limit=10");
        if (!response.ok) {
          throw new Error(`Request gagal (${response.status}).`);
        }

        const data = (await response.json()) as UsersResponse;
        if (active) setUsers(data.users);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Gagal memuat pengguna.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadUsers();
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Daftar pengguna</Text>
        {isLoading ? (
          <ActivityIndicator accessibilityLabel="Memuat pengguna" />
        ) : errorMessage ? (
          <Text accessibilityRole="alert">{errorMessage}</Text>
        ) : users.length === 0 ? (
          <Text>Belum ada pengguna.</Text>
        ) : (
          users.map((user) => (
            <View key={user.id} style={styles.userRow}>
              <Text>
                {user.firstName} {user.lastName}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
  },
  userRow: {
    paddingVertical: 8,
  },
});
