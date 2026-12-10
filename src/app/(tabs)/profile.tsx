import { API_URL } from "@/config";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type User = {
  id: number;
  username: string;
  role: string;
  driver_id: number | null;
  full_name: string | null;
};

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [unit, setUnit] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        router.replace("/");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [userRes, unitRes] = await Promise.all([
        fetch(`${API_URL}/me.php`, { headers }),
        fetch(`${API_URL}/units.php`, { headers }),
      ]);

      if (userRes.status === 401) {
        await AsyncStorage.multiRemove(["token", "user"]);
        router.replace("/");
        return;
      }

      const userData = await userRes.json();
      const unitData = await unitRes.json();

      if (!userData.success) {
        throw new Error(userData.message || "Unable to load profile.");
      }

      setUser(userData.user);

      if (unitData.success && unitData.units?.length > 0) {
        setUnit(unitData.units[0].body_number);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);

    const token = await AsyncStorage.getItem("token");

    try {
      if (token) {
        await fetch(`${API_URL}/logout.php`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      // Still clear the local session if the server is unreachable.
    }

    await AsyncStorage.multiRemove(["token", "user"]);
    router.replace("/");
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
        <Text style={styles.gray}>Loading profile...</Text>
      </View>
    );
  }

  if (error || !user) {
    return (
      <View style={styles.center}>
        <Text style={styles.name}>Unable to load profile</Text>
        <Text style={styles.error}>{error || "User not found."}</Text>
        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    );
  }

  const displayName = user.full_name || user.username;

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.gray}>@{user.username}</Text>

        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.section}>ACCOUNT INFORMATION</Text>

      <View style={styles.card}>
        <Text style={styles.label}>User ID</Text>
        <Text style={styles.value}>{user.id}</Text>

        <Text style={styles.label}>Username</Text>
        <Text style={styles.value}>{user.username}</Text>

        <Text style={styles.label}>Account Role</Text>
        <Text style={styles.value}>
          {user.role === "operator" ? "Operator" : "Driver"}
        </Text>
      </View>

      {user.role === "driver" && (
        <>
          <Text style={styles.section}>TRICYCLE INFORMATION</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Driver Name</Text>
            <Text style={styles.value}>{displayName}</Text>

            <Text style={styles.label}>Assigned Unit</Text>
            <Text style={styles.value}>{unit || "No unit assigned"}</Text>
          </View>
        </>
      )}

      <Pressable
        style={styles.logoutButton}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        {loggingOut ? (
          <ActivityIndicator color="red" />
        ) : (
          <Text style={styles.logoutText}>Logout</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#F4F6F8",
  },
  header: {
    alignItems: "center",
    marginTop: 25,
    marginBottom: 25,
  },
  avatar: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: "#208AEF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },
  name: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#222",
  },
  gray: {
    color: "#666",
    marginTop: 4,
  },
  roleBadge: {
    backgroundColor: "#DCEEFF",
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },
  roleText: {
    color: "#208AEF",
    fontWeight: "bold",
    fontSize: 12,
  },
  section: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#666",
    marginTop: 12,
    marginBottom: 8,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: "#888",
    marginTop: 8,
  },
  value: {
    fontSize: 16,
    color: "#222",
    fontWeight: "500",
    marginBottom: 5,
  },
  error: {
    color: "red",
    textAlign: "center",
    marginTop: 8,
  },
  logoutButton: {
    marginTop: 25,
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "red",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  logoutText: {
    color: "red",
    fontSize: 16,
    fontWeight: "bold",
  },
});
