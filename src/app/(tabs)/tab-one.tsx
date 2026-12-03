import { StyleSheet, Text, View } from "react-native";

export default function TabOne() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tab One</Text>
      <Text>Nothing here yet.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
});
