import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, StatusBar } from 'react-native';
import axios from 'axios';

// Ορίζουμε τι μορφή έχουν τα δεδομένα μας
interface Restaurant {
  restaurant_id: number;
  name: string;
  location: string;
  description: string;
}

export default function HomeScreen() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  // Η IP που είδαμε στο PowerShell σου
  const API_URL = "http://10.20.34.92:3000/restaurants"; 

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      const response = await axios.get(API_URL);
      setRestaurants(response.data);
    } catch (error) {
      console.error("Σφάλμα σύνδεσης:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#e67e22" />
        <Text>Φόρτωση εστιατορίων...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.header}>🍽️ Τα Εστιατόριά μας</Text>
      <FlatList
        data={restaurants}
        keyExtractor={(item) => item.restaurant_id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.location}>📍 {item.location}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8f8', paddingHorizontal: 20, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 26, fontWeight: 'bold', marginBottom: 20, color: '#333', textAlign: 'center' },
  card: { 
    backgroundColor: '#fff', 
    padding: 18, 
    borderRadius: 12, 
    marginBottom: 15, 
    borderLeftWidth: 5,
    borderLeftColor: '#e67e22',
    elevation: 3
  },
  name: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  location: { fontSize: 14, color: '#7f8c8d', marginVertical: 4 },
  description: { fontSize: 13, color: '#34495e', lineHeight: 18 }
});
