import { API_URL } from "@/config";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function TabTwo() {
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [totalPaid, setTotalPaid] = useState(0);
  const [shortage, setShortage] = useState(0);
  const [weeks, setWeeks] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const token = await AsyncStorage.getItem("token");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [userRes, unitRes, shortageRes] = await Promise.all([
        fetch(`${API_URL}/me.php`, { headers }),
        fetch(`${API_URL}/units.php`, { headers }),
        fetch(`${API_URL}/remittances.php?view=shortage`, { headers }),
      ]);

      const userData = await userRes.json();
      const unitData = await unitRes.json();
      const shortageData = await shortageRes.json();

      if (!userData.success || !unitData.success || !shortageData.success) {
        throw new Error("Unable to load dashboard data.");
      }

      const driver = shortageData.shortage;

      setName(userData.user.full_name || userData.user.username);
      setUnit(unitData.units?.[0]?.body_number || "No unit assigned");

      if (driver) {
        setTotalPaid(Number(driver.total_paid));
        setShortage(Number(driver.outstanding_shortage));
        setWeeks(driver.weeks || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>BoundaryLog</Text>
      <Text style={styles.subtitle}>Driver Dashboard</Text>

      <View style={styles.profileCard}>
        <Text style={styles.greeting}>Welcome,</Text>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.unit}>Assigned Unit: {unit}</Text>
      </View>

      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Remittances Paid</Text>
        <Text style={styles.cardValue}>
          ₱
          {totalPaid.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
          })}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Outstanding Shortage</Text>
        <Text style={[styles.cardValue, styles.shortage]}>
          ₱
          {shortage.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
          })}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Weekly Shortage History</Text>

      {weeks.length === 0 ? (
        <Text style={styles.empty}>No weekly records available.</Text>
      ) : (
        weeks.map((week, index) => (
          <View style={styles.weekCard} key={index}>
            <Text style={styles.weekTitle}>
              {week.week_start} to {week.week_end}
            </Text>
            <Text>
              Expected: ₱{Number(week.expected).toLocaleString("en-PH")}
            </Text>
            <Text>Paid: ₱{Number(week.paid).toLocaleString("en-PH")}</Text>
            <Text style={styles.weekShortage}>
              Shortage: ₱{Number(week.shortage).toLocaleString("en-PH")}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F6F8",
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    color: "#666",
  },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#208AEF",
    marginTop: 30,
  },
  subtitle: {
    fontSize: 17,
    color: "#666",
    marginBottom: 20,
  },
  profileCard: {
    backgroundColor: "#208AEF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 18,
  },
  greeting: {
    color: "#fff",
    fontSize: 15,
  },
  name: {
    color: "#fff",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 4,
  },
  unit: {
    color: "#fff",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
  },
  cardLabel: {
    color: "#666",
    fontSize: 15,
  },
  cardValue: {
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 8,
    color: "#222",
  },
  shortage: {
    color: "#D9534F",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 12,
  },
  weekCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
  },
  weekShortage: {
    color: "#D9534F",
    fontWeight: "bold",
    marginTop: 5,
  },
  empty: {
    color: "#666",
    marginBottom: 20,
  },
  error: {
    color: "red",
    marginBottom: 15,
  },
});
