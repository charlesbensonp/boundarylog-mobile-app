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

type Unit = {
  id: number;
  body_number: string;
  daily_boundary: string;
  status: string;
};

export default function UnitsScreen() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [bodyNumber, setBodyNumber] = useState("");
  const [dailyBoundary, setDailyBoundary] = useState("");
  const [unitStatus, setUnitStatus] = useState("active");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const loadUnits = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/units.php`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to load units.");
        return;
      }

      setUnits(data.units);
    } catch (error) {
      Alert.alert("Connection Error", "Unable to load units.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);
  const filteredUnits = units.filter((unit) => {
    const matchesSearch = unit.body_number
      .toLowerCase()
      .includes(searchText.toLowerCase().trim());

    const matchesStatus =
      statusFilter === "all" || unit.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
  const onRefresh = () => {
    setRefreshing(true);
    loadUnits();
  };
  const startEditing = (unit: Unit) => {
    setEditingId(unit.id);
    setBodyNumber(unit.body_number);
    setDailyBoundary(String(unit.daily_boundary));
    setUnitStatus(unit.status);
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setBodyNumber("");
    setDailyBoundary("");
    setUnitStatus("active");
    setShowForm(false);
  };

  const addUnit = async () => {
    if (!bodyNumber.trim() || !dailyBoundary.trim()) {
      Alert.alert("Missing Information", "Please complete all fields.");
      return;
    }

    const boundary = Number(dailyBoundary);

    if (!Number.isFinite(boundary) || boundary <= 0 || boundary > 5000) {
      Alert.alert("Invalid Boundary", "Enter an amount between 1 and 5000.");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/units.php`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body_number: bodyNumber.trim(),
          daily_boundary: boundary,
          status: unitStatus,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to add unit.");
        return;
      }

      Alert.alert("Success", "Unit added successfully.");
      resetForm();
      loadUnits();
    } catch (error) {
      Alert.alert("Connection Error", "Unable to add unit.");
    } finally {
      setSaving(false);
    }
  };
  const deleteUnit = (id: number) => {
    Alert.alert("Delete Unit", "Are you sure you want to delete this unit?", [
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

            const response = await fetch(`${API_URL}/units.php?id=${id}`, {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });

            const data = await response.json();

            if (!data.success) {
              Alert.alert("Error", data.message || "Failed to delete unit.");
              return;
            }

            Alert.alert("Success", "Unit deleted successfully.");
            loadUnits();
          } catch (error) {
            Alert.alert("Connection Error", "Unable to delete unit.");
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };
  const updateUnit = async () => {
    if (editingId === null) return;

    if (!bodyNumber.trim() || !dailyBoundary.trim()) {
      Alert.alert("Missing Information", "Please complete all fields.");
      return;
    }

    const boundary = Number(dailyBoundary);

    if (!Number.isFinite(boundary) || boundary <= 0 || boundary > 5000) {
      Alert.alert("Invalid Boundary", "Enter an amount between 1 and 5000.");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`${API_URL}/units.php?id=${editingId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body_number: bodyNumber.trim(),
          daily_boundary: boundary,
          status: unitStatus,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        Alert.alert("Error", data.message || "Failed to update unit.");
        return;
      }

      Alert.alert("Success", "Unit updated successfully.");
      resetForm();
      loadUnits();
    } catch (error) {
      Alert.alert("Connection Error", "Unable to update unit.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
        <Text style={styles.loadingText}>Loading units...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Unit Management</Text>
      <Text style={styles.subtitle}>
        Manage your tricycle units and daily boundaries.
      </Text>
      <TextInput
        style={[styles.input, { backgroundColor: "#FFFFFF", color: "#222" }]}
        placeholder="Search by body number..."
        placeholderTextColor="#777"
        value={searchText}
        onChangeText={setSearchText}
        autoCapitalize="characters"
        onPressIn={() => setShowFilters(true)}
      />

      {showFilters && (
        <View style={styles.statusOptions}>
          {["all", "active", "maintenance", "inactive"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.statusOption,
                statusFilter === status && styles.selectedStatus,
              ]}
              onPress={() => {
                setStatusFilter(status);
                setShowFilters(false);
              }}
            >
              <Text
                style={[
                  styles.statusOptionText,
                  statusFilter === status && styles.selectedStatusText,
                ]}
              >
                {status.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {!showForm ? (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowForm(true)}
        >
          <Text style={styles.addButtonText}>+ Add New Unit</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.form}>
          <Text style={styles.formTitle}>
            {editingId !== null ? "Edit Unit" : "Register New Unit"}
          </Text>

          <Text style={styles.label}>Body Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. TRC-05"
            value={bodyNumber}
            onChangeText={setBodyNumber}
            autoCapitalize="characters"
          />

          <Text style={styles.label}>Daily Boundary (₱)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 300"
            value={dailyBoundary}
            onChangeText={setDailyBoundary}
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Status</Text>
          <View style={styles.statusOptions}>
            {["active", "maintenance", "inactive"].map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusOption,
                  unitStatus === status && styles.selectedStatus,
                ]}
                onPress={() => setUnitStatus(status)}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    unitStatus === status && styles.selectedStatusText,
                  ]}
                >
                  {status.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.formButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={editingId !== null ? updateUnit : addUnit}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>
                {saving ? "Saving..." : "Save Unit"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
        data={filteredUnits}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No units found.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.bodyNumber}>{item.body_number}</Text>

            <Text style={styles.info}>
              Daily Boundary: ₱{Number(item.daily_boundary).toFixed(2)}
            </Text>

            <Text
              style={[
                styles.status,
                item.status === "active"
                  ? styles.active
                  : item.status === "maintenance"
                    ? styles.maintenance
                    : styles.inactive,
              ]}
            >
              {item.status.toUpperCase()}
            </Text>
            <View style={{ flexDirection: "row", marginTop: 12 }}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => startEditing(item)}
              >
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => startEditing(item)}
                  >
                    <Text style={styles.editButtonText}>Edit Unit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.editButton, { backgroundColor: "#570909" }]}
                    onPress={() => deleteUnit(item.id)}
                  >
                    <Text style={styles.editButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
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
  loadingText: {
    marginTop: 10,
    color: "#666",
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 5,
  },
  subtitle: {
    color: "#777",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 2,
  },
  bodyNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 8,
  },
  info: {
    fontSize: 14,
    color: "#555",
    marginBottom: 8,
  },
  status: {
    fontSize: 12,
    fontWeight: "bold",
    alignSelf: "flex-start",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    overflow: "hidden",
  },
  active: {
    backgroundColor: "#DCFCE7",
    color: "#166534",
  },
  maintenance: {
    backgroundColor: "#FEF3C7",
    color: "#92400E",
  },
  inactive: {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
  },
  addButton: {
    backgroundColor: "#208AEF",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 15,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  form: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
    elevation: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#F5F7FA",
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    color: "#222",
  },
  statusOptions: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  statusOption: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: "#CCC",
    borderRadius: 8,
    alignItems: "center",
  },
  selectedStatus: {
    backgroundColor: "#208AEF",
    borderColor: "#208AEF",
  },
  statusOptionText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#555",
  },
  selectedStatusText: {
    color: "#FFFFFF",
  },
  formButtons: {
    flexDirection: "row",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#E5E7EB",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#333",
    fontWeight: "bold",
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#208AEF",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  emptyText: {
    textAlign: "center",
    color: "#777",
    marginTop: 30,
  },
  editButton: {
    flex: 1,
    backgroundColor: "#208AEF",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  editButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
