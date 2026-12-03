import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/config";

type Student = {
  student_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  sex: string;
  birthdate: string;
  contact_no: string | null;
  address: string | null;
  course: string;
  year_level: number;
  section: string | null;
  guardian_name: string | null;
  guardian_contact: string | null;
  username: string;
  email: string;
};

export default function ProfileScreen() {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the logged-in student's profile when the screen opens
  useEffect(() => {
    async function loadProfile() {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        router.replace("/");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/me.php`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // 401 = token expired or logged out on the server: go back to login
        if (response.status === 401) {
          await AsyncStorage.removeItem("token");
          router.replace("/");
          return;
        }

        const data = await response.json();
        if (data.success) {
          setStudent(data.profile);
        } else {
          // Any other error (database down, wrong query...): show it, stay logged in
          setError(data.message);
        }
      } catch {
        setError("Cannot connect to the server. Is XAMPP running?");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleLogout() {
    const token = await AsyncStorage.getItem("token");

    try {
      await fetch(`${API_URL}/logout.php`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Even if the server can't be reached, still log out on this phone
    }

    await AsyncStorage.removeItem("token");
    router.replace("/");
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error !== "") {
    return (
      <View style={styles.center}>
        <Text style={styles.name}>Something went wrong</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    );
  }

  // Logged in, but this account has no row in the students table yet
  // (for example, a newly registered account)
  if (!student) {
    return (
      <View style={styles.center}>
        <Text style={styles.name}>No profile yet</Text>
        <Text style={styles.gray}>This account has no student profile.</Text>
        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {student.first_name[0]}
            {student.last_name[0]}
          </Text>
        </View>
        <Text style={styles.name}>
          {student.first_name} {student.middle_name} {student.last_name}
        </Text>
        <Text style={styles.gray}>{student.student_no}</Text>
      </View>

      <Text style={styles.section}>ACADEMIC</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Course</Text>
        <Text style={styles.value}>{student.course}</Text>
        <Text style={styles.label}>Year & Section</Text>
        <Text style={styles.value}>
          {student.year_level} - {student.section}
        </Text>
      </View>

      <Text style={styles.section}>PERSONAL</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Sex</Text>
        <Text style={styles.value}>{student.sex}</Text>
        <Text style={styles.label}>Birthdate</Text>
        <Text style={styles.value}>{student.birthdate}</Text>
        <Text style={styles.label}>Contact No.</Text>
        <Text style={styles.value}>{student.contact_no}</Text>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{student.email}</Text>
        <Text style={styles.label}>Address</Text>
        <Text style={styles.value}>{student.address}</Text>
      </View>

      <Text style={styles.section}>GUARDIAN</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{student.guardian_name}</Text>
        <Text style={styles.label}>Contact No.</Text>
        <Text style={styles.value}>{student.guardian_contact}</Text>
      </View>

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  header: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#208AEF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  avatarText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },
  name: {
    fontSize: 22,
    fontWeight: "bold",
  },
  gray: {
    color: "#666",
  },
  errorText: {
    color: "red",
    textAlign: "center",
    marginTop: 8,
    paddingHorizontal: 24,
  },
  section: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#666",
    marginTop: 12,
    marginBottom: 6,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
  },
  label: {
    fontSize: 12,
    color: "#888",
    marginTop: 6,
  },
  value: {
    fontSize: 16,
  },
  logoutButton: {
    marginTop: 24,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "red",
    alignItems: "center",
  },
  logoutText: {
    color: "red",
    fontSize: 16,
    fontWeight: "bold",
  },
});
