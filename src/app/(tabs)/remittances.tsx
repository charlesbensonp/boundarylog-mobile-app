import AsyncStorage from "@react-native-async-storage/async-storage";

import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { API_URL } from "../../config";

type Remittance = {
  id: number;
  driver_id: number;
  full_name: string;
  body_number: string;
  date: string;
  amount: string;
  recorded_by_username: string;
};

type Driver = {
  id: number;
  full_name: string;
  body_number: string | null;
  status: string;
};
function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
export default function RemittancesScreen() {
  const [records, setRecords] = useState<Remittance[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [driverId, setDriverId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getLocalDate());
  const [searchText, setSearchText] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [appliedDateFilter, setAppliedDateFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const loadRemittances = async () => {
    try {
      setError("");

      const token = await AsyncStorage.getItem("token");
      const userData = await AsyncStorage.getItem("user");

      if (!token || !userData) {
        setError("Please log in again.");
        return;
      }

      const user = JSON.parse(userData);
      setRole(user.role);

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const requests = [fetch(`${API_URL}/remittances.php`, { headers })];

      if (user.role === "operator") {
        requests.push(fetch(`${API_URL}/drivers.php`, { headers }));
      }

      const responses = await Promise.all(requests);
      const remittanceData = await responses[0].json();

      if (!remittanceData.success) {
        setError(remittanceData.message || "Failed to load remittances.");
        return;
      }

      setRecords(remittanceData.remittances || []);

      if (user.role === "operator" && responses[1]) {
        const driverData = await responses[1].json();

        if (!driverData.success) {
          setError(driverData.message || "Failed to load drivers.");
          return;
        }

        const activeDrivers = (driverData.drivers || []).filter(
          (driver: Driver) => driver.status === "active" && driver.body_number,
        );

        setDrivers(activeDrivers);

        if (
          activeDrivers.length > 0 &&
          !activeDrivers.some((driver: Driver) => driver.id === driverId)
        ) {
          setDriverId(activeDrivers[0].id);
        }
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadRemittances();
    }, []),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadRemittances();
  };

  const filteredRecords = records.filter((record) => {
    const search = searchText.toLowerCase().trim();

    const matchesSearch =
      record.full_name.toLowerCase().includes(search) ||
      record.body_number.toLowerCase().includes(search);

    const matchesDate =
      !appliedDateFilter || record.date.startsWith(appliedDateFilter);

    return matchesSearch && matchesDate;
  });

  const resetForm = () => {
    setDriverId(drivers.length > 0 ? drivers[0].id : null);
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setShowForm(false);
    setEditingId(null);
  };

  const saveRemittance = async () => {
    if (!driverId) {
      Alert.alert("Missing driver", "Please select a driver.");
      return;
    }

    const numericAmount = Number(amount);

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      Alert.alert("Invalid amount", "Enter a valid payment amount.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert("Invalid date", "Use YYYY-MM-DD.");
      return;
    }

    const [year, month, day] = date.split("-").map(Number);
    const selectedDate = new Date(year, month - 1, day);

    if (
      selectedDate.getFullYear() !== year ||
      selectedDate.getMonth() !== month - 1 ||
      selectedDate.getDate() !== day ||
      date > getLocalDate()
    ) {
      Alert.alert("Invalid date", "Date cannot be in the future.");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");

      const response = await fetch(
        editingId
          ? `${API_URL}/remittances.php?id=${editingId}`
          : `${API_URL}/remittances.php`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            driver_id: driverId,
            date: date,
            amount: numericAmount,
          }),
        },
      );

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Unable to save", data.message || "Something went wrong.");
        return;
      }

      Alert.alert(
        "Success",
        editingId
          ? "Remittance updated successfully."
          : "Remittance recorded successfully.",
      );

      resetForm();
      await loadRemittances();
    } catch (err) {
      Alert.alert("Error", "Unable to connect to the server.");
    } finally {
      setSaving(false);
    }
  };

  // DELETE REMITTANCE
  async function deleteRemittance(id: number) {
    Alert.alert(
      "Delete Remittance",
      "Are you sure you want to delete this record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("token");

              const response = await fetch(
                `${API_URL}/remittances.php?id=${id}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                },
              );

              const data = await response.json();

              if (!data.success) {
                Alert.alert("Error", data.message || "Failed to delete.");
                return;
              }

              Alert.alert("Success", "Remittance deleted successfully.");
              await loadRemittances();
            } catch (error) {
              Alert.alert("Error", "Unable to connect to the server.");
            }
          },
        },
      ],
    );
  }

  const formatAmount = (value: string) => {
    return `₱${Number(value).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
        <Text style={styles.loadingText}>Loading remittances...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Remittance History</Text>
      <Text style={styles.subtitle}>
        {filteredRecords.length} record(s) found
      </Text>

      <TextInput
        style={[styles.input, { marginBottom: 8 }]}
        placeholder="Search driver name or body number..."
        placeholderTextColor="#777"
        value={searchText}
        onChangeText={setSearchText}
        autoCapitalize="none"
        onPressIn={() => setShowFilters(true)}
      />

      {showFilters && (
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.label}>Filter by Date</Text>

          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD or YYYY-MM"
            placeholderTextColor="#777"
            value={dateFilter}
            onChangeText={setDateFilter}
            autoCapitalize="none"
          />

          <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
            <TouchableOpacity
              style={[styles.editButton, { backgroundColor: "#208AEF" }]}
              onPress={() => {
                setAppliedDateFilter(dateFilter.trim());
                setShowFilters(false);
              }}
            >
              <Text style={styles.editButtonText}>Apply Filter</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => {
                setDateFilter("");
                setAppliedDateFilter("");
                setShowFilters(false);
              }}
            >
              <Text style={styles.deleteButtonText}>Clear Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {role === "operator" && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowForm(!showForm)}
        >
          <Text style={styles.addButtonText}>
            {showForm ? "Cancel" : "+ Record Remittance"}
          </Text>
        </TouchableOpacity>
      )}

      {showForm && role === "operator" && (
        <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.formTitle}>New Remittance</Text>

          <Text style={styles.label}>Select Driver</Text>
          <View style={styles.driverOptions}>
            {drivers.map((driver) => (
              <TouchableOpacity
                key={driver.id}
                style={[
                  styles.driverOption,
                  driverId === driver.id && styles.selectedDriver,
                ]}
                onPress={() => setDriverId(driver.id)}
              >
                <View>
                  <Text style={styles.driverOptionName}>
                    {driver.full_name}
                  </Text>
                  <Text style={styles.driverOptionUnit}>
                    {driver.body_number}
                  </Text>
                </View>

                <Text style={styles.checkmark}>
                  {driverId === driver.id ? "✓" : ""}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {drivers.length === 0 && (
            <Text style={styles.error}>
              No active drivers with assigned units.
            </Text>
          )}

          <Text style={styles.label}>Payment Amount (₱)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter amount"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder="2026-12-09"
            value={date}
            onChangeText={setDate}
          />

          <TouchableOpacity
            style={[
              styles.saveButton,
              (saving || drivers.length === 0) && styles.disabledButton,
            ]}
            onPress={saveRemittance}
            disabled={saving || drivers.length === 0}
          >
            <Text style={styles.saveButtonText}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Remittance"
                  : "Save Remittance"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredRecords}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No remittance records found.</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.driverName}>{item.full_name}</Text>
                <Text style={styles.amount}>{formatAmount(item.amount)}</Text>
              </View>
              <Text style={styles.detail}>Unit: {item.body_number}</Text>
              <Text style={styles.detail}>Date: {item.date}</Text>
              <Text style={styles.detail}>
                Recorded by: {item.recorded_by_username}
              </Text>
              <Text style={styles.recordId}>Record #{item.id}</Text>

              {role === "operator" && (
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => {
                      setEditingId(item.id);
                      setDriverId(item.driver_id);
                      setAmount(item.amount);
                      setDate(item.date);
                      setShowForm(true);
                    }}
                  >
                    <Text style={styles.editButtonText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteRemittance(item.id)}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    padding: 16,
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
    fontSize: 24,
    fontWeight: "bold",
    color: "#222",
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    marginTop: 5,
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: "#208AEF",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  form: {
    maxHeight: 350,
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#222",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444",
    marginBottom: 6,
    marginTop: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    overflow: "hidden",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#FFFFFF",
  },
  saveButton: {
    backgroundColor: "#16834A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 18,
    marginBottom: 10,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  disabledButton: {
    opacity: 0.5,
  },
  list: {
    flex: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  driverName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#222",
    flex: 1,
  },
  amount: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#16834A",
  },
  detail: {
    fontSize: 14,
    color: "#555",
    marginTop: 4,
  },
  recordId: {
    fontSize: 12,
    color: "#999",
    marginTop: 10,
  },
  empty: {
    textAlign: "center",
    color: "#777",
    marginTop: 40,
  },
  error: {
    color: "red",
    textAlign: "center",
    marginTop: 12,
  },

  driverOptions: {
    marginBottom: 10,
  },
  driverOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
  },
  selectedDriver: {
    borderColor: "#208AEF",
    backgroundColor: "#EAF4FF",
  },
  driverOptionName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#222222",
  },
  driverOptionUnit: {
    fontSize: 13,
    color: "#666666",
    marginTop: 3,
  },
  checkmark: {
    fontSize: 20,
    color: "#208AEF",
    fontWeight: "bold",
  },
  editButton: {
    backgroundColor: "#FFA500",
    padding: 10,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
  },
  editButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },

  deleteButton: {
    backgroundColor: "#DC2626",
    padding: 10,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
  },

  deleteButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
