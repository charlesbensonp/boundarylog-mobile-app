import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { API_URL } from "../../config";

type Driver = {
  id: number;
  user_id: number;
  username: string;
  unit_id: number;
  body_number: string;
  daily_boundary: string;
  full_name: string;
  contact_number: string;
  status: string;
};

type Unit = {
  id: number;
  body_number: string;
  daily_boundary: string;
  status: string;
};

export default function DriversScreen() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [unitId, setUnitId] = useState<number | null>(null);
  const [driverStatus, setDriverStatus] = useState("active");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const loadDrivers = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/drivers.php`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to load drivers.");
        return;
      }

      setDrivers(data.drivers);
    } catch (error) {
      Alert.alert("Connection Error", "Unable to connect to the server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadUnits = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/units.php`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setUnits(data.units);
      }
    } catch (error) {
      Alert.alert("Connection Error", "Unable to load units.");
    }
  }, []);

  useEffect(() => {
    loadDrivers();
    loadUnits();
  }, [loadDrivers, loadUnits]);

  const filteredDrivers = drivers.filter((driver) => {
    const search = searchText.toLowerCase().trim();

    const matchesSearch =
      driver.full_name.toLowerCase().includes(search) ||
      driver.username.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" || driver.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const resetForm = () => {
    setEditingId(null);
    setFullName("");
    setUsername("");
    setPassword("");
    setContactNumber("");
    setUnitId(null);
    setDriverStatus("active");
    setShowForm(false);
  };

  const startEditing = (driver: Driver) => {
    setEditingId(driver.id);
    setFullName(driver.full_name);
    setUsername(driver.username);
    setPassword("");
    setContactNumber(driver.contact_number || "");
    setUnitId(driver.unit_id);
    setDriverStatus(driver.status);
    setShowForm(true);
  };

  const addDriver = async () => {
    if (!fullName.trim() || !username.trim() || !password.trim()) {
      Alert.alert(
        "Missing Information",
        "Please enter the driver's name, username, and password.",
      );
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        "Invalid Password",
        "Password must be at least 8 characters.",
      );
      return;
    }

    if (!unitId) {
      Alert.alert("Missing Unit", "Please select an assigned unit.");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/drivers.php`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
          full_name: fullName.trim(),
          contact_number: contactNumber.trim(),
          unit_id: unitId,
          status: "active",
        }),
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to add driver.");
        return;
      }

      Alert.alert("Success", "Driver added successfully.");
      resetForm();
      loadDrivers();
    } catch (error) {
      Alert.alert("Connection Error", "Unable to add driver.");
    } finally {
      setSaving(false);
    }
  };
  const updateDriver = async () => {
    if (!editingId) return;

    if (!fullName.trim() || !username.trim()) {
      Alert.alert("Missing Information", "Name and username are required.");
      return;
    }

    if (password.trim() && password.length < 8) {
      Alert.alert(
        "Invalid Password",
        "Password must be at least 8 characters.",
      );
      return;
    }

    if (!unitId) {
      Alert.alert("Missing Unit", "Please select an assigned unit.");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/drivers.php?id=${editingId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          full_name: fullName.trim(),
          contact_number: contactNumber.trim(),
          unit_id: unitId,
          status: driverStatus,
          ...(password.trim() ? { password } : {}),
        }),
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to update driver.");
        return;
      }

      Alert.alert("Success", "Driver updated successfully.");
      resetForm();
      loadDrivers();
    } catch (error) {
      Alert.alert("Connection Error", "Unable to update driver.");
    } finally {
      setSaving(false);
    }
  };
  const deleteDriver = async (id: number) => {
    Alert.alert(
      "Delete Driver",
      "Are you sure you want to delete this driver? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);

              const token = await AsyncStorage.getItem("token");

              const response = await fetch(`${API_URL}/drivers.php?id=${id}`, {
                method: "DELETE",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });

              const data = await response.json();

              if (!data.success) {
                Alert.alert(
                  "Unable to Delete",
                  data.message || "Failed to delete driver.",
                );
                return;
              }

              Alert.alert("Success", "Driver deleted successfully.");
              loadDrivers();
            } catch (error) {
              Alert.alert("Connection Error", "Unable to delete driver.");
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredDrivers}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDrivers();
              loadUnits();
            }}
          />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>Driver Management</Text>
            <Text style={styles.subtitle}>
              {drivers.length} registered drivers
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: "#FFFFFF", color: "#222" },
              ]}
              placeholder="Search by name or username..."
              placeholderTextColor="#777"
              value={searchText}
              onChangeText={setSearchText}
              autoCapitalize="none"
              onPressIn={() => setShowFilters(true)}
            />

            {showFilters && (
              <View style={styles.unitList}>
                {["all", "active", "inactive"].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.unitButton,
                      statusFilter === status && styles.selectedUnit,
                    ]}
                    onPress={() => {
                      setStatusFilter(status);
                      setShowFilters(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.unitText,
                        statusFilter === status && styles.selectedUnitText,
                      ]}
                    >
                      {status.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowForm(!showForm)}
            >
              <Text style={styles.addButtonText}>
                {showForm ? "Cancel" : "+ Add Driver"}
              </Text>
            </TouchableOpacity>

            {showForm && (
              <View style={styles.form}>
                <Text style={styles.formTitle}>
                  {editingId ? "Edit Driver" : "Register New Driver"}
                </Text>

                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter full name"
                  value={fullName}
                  onChangeText={setFullName}
                />

                <Text style={styles.label}>Username</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter username"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="At least 8 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />

                <Text style={styles.label}>Contact Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter contact number"
                  value={contactNumber}
                  onChangeText={setContactNumber}
                  keyboardType="phone-pad"
                />
                <Text style={styles.label}>Account Status</Text>

                <View style={styles.unitList}>
                  {["active", "inactive"].map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.unitButton,
                        driverStatus === status && styles.selectedUnit,
                      ]}
                      onPress={() => setDriverStatus(status)}
                    >
                      <Text
                        style={[
                          styles.unitText,
                          driverStatus === status && styles.selectedUnitText,
                        ]}
                      >
                        {status.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Assigned Unit</Text>

                {units.filter((unit) => unit.status === "active").length ===
                0 ? (
                  <Text style={styles.empty}>No active units available.</Text>
                ) : (
                  <View style={styles.unitList}>
                    {units
                      .filter((unit) => unit.status === "active")
                      .map((unit) => (
                        <TouchableOpacity
                          key={unit.id}
                          style={[
                            styles.unitButton,
                            unitId === unit.id && styles.selectedUnit,
                          ]}
                          onPress={() => setUnitId(unit.id)}
                        >
                          <Text
                            style={[
                              styles.unitText,
                              unitId === unit.id && styles.selectedUnitText,
                            ]}
                          >
                            {unit.body_number}
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.saveButton, saving && styles.disabledButton]}
                  onPress={editingId ? updateDriver : addDriver}
                  disabled={saving}
                >
                  <Text style={styles.saveButtonText}>
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Driver"
                        : "Save Driver"}{" "}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.listHeading}>Registered Drivers</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No drivers found.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.full_name}</Text>
            <Text style={styles.detail}>Username: {item.username}</Text>
            <Text style={styles.detail}>
              Contact: {item.contact_number || "N/A"}
            </Text>
            <Text style={styles.detail}>
              Assigned Unit: {item.body_number || "None"}
            </Text>
            <Text style={styles.detail}>
              Daily Boundary: ₱{Number(item.daily_boundary).toFixed(2)}
            </Text>
            <Text style={styles.detail}>Status: {item.status}</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => startEditing(item)}
              >
                <Text style={styles.editButtonText}>Edit Driver</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editButton, { backgroundColor: "#DC2626" }]}
                onPress={() => deleteDriver(item.id)}
              >
                <Text style={styles.editButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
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
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 5,
    marginBottom: 15,
  },
  addButton: {
    backgroundColor: "#208AEF",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 16,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  form: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  unitList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 5,
  },
  unitButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F9FAFB",
  },
  selectedUnit: {
    backgroundColor: "#208AEF",
    borderColor: "#208AEF",
  },
  unitText: {
    color: "#374151",
    fontWeight: "600",
  },
  selectedUnitText: {
    color: "#FFFFFF",
  },
  saveButton: {
    backgroundColor: "#16A34A",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  listHeading: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  detail: {
    fontSize: 14,
    color: "#4B5563",
    marginTop: 4,
  },
  empty: {
    textAlign: "center",
    marginTop: 15,
    color: "#6B7280",
  },
  editButton: {
    backgroundColor: "#E0F2FE",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  editButtonText: {
    color: "#0284C7",
    fontWeight: "bold",
    fontSize: 14,
  },
});
