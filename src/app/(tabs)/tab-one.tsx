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

export default function TabOne() {
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState(0);
  const [units, setUnits] = useState(0);
  const [remittances, setRemittances] = useState(0);
  const [shortage, setShortage] = useState(0);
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

      const [driverRes, unitRes, remittanceRes, shortageRes] =
        await Promise.all([
          fetch(`${API_URL}/drivers.php`, { headers }),
          fetch(`${API_URL}/units.php`, { headers }),
          fetch(`${API_URL}/remittances.php`, { headers }),
          fetch(`${API_URL}/remittances.php?view=shortage`, { headers }),
        ]);

      const driverData = await driverRes.json();
      const unitData = await unitRes.json();
      const remittanceData = await remittanceRes.json();
      const shortageData = await shortageRes.json();

      if (
        !driverData.success ||
        !unitData.success ||
        !remittanceData.success ||
        !shortageData.success
      ) {
        throw new Error("Unable to load dashboard data.");
      }

      setDrivers(driverData.drivers.length);
      setUnits(unitData.units.length);
      setRemittances(remittanceData.remittances.length);

      const totalShortage = shortageData.shortages.reduce(
        (total: number, item: any) => total + Number(item.outstanding_shortage),
        0,
      );

      setShortage(totalShortage);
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
      <Text style={styles.subtitle}>Operator Dashboard</Text>

      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Drivers</Text>
        <Text style={styles.cardValue}>{drivers}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Tricycle Units</Text>
        <Text style={styles.cardValue}>{units}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Remittance Records</Text>
        <Text style={styles.cardValue}>{remittances}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Outstanding Shortage</Text>
        <Text style={styles.cardValue}>
          ₱
          {shortage.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
      </View>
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
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
  },
  cardLabel: {
    fontSize: 15,
    color: "#666",
  },
  cardValue: {
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 8,
    color: "#222",
  },
  error: {
    color: "red",
    marginBottom: 15,
  },
});
