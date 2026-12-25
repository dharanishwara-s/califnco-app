import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import firestore from "@react-native-firebase/firestore";
import { Crosshair, MapPin, Search } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { MapAddressPicker } from "@/components/MapAddressPicker";
import {
  hasGeoapifyKey,
  reverseGeocodeGeoapify,
  searchAddressGeoapify,
  type GeocodedResult,
} from "@/lib/geocoding";

// Default: Saidapet, Chennai
const DEFAULT_LAT = 13.0213;
const DEFAULT_LNG = 80.2231;

export default function CheckoutAddressScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { selectedAddress, setSelectedAddress } = useCart();
  const { theme } = useTheme();

  const [lat, setLat] = useState(selectedAddress?.lat || DEFAULT_LAT);
  const [lng, setLng] = useState(selectedAddress?.lng || DEFAULT_LNG);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodedResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [label, setLabel] = useState(selectedAddress?.label || "Home");
  const [line1, setLine1] = useState(selectedAddress?.line1 || "");
  const [city, setCity] = useState(selectedAddress?.city || "Chennai");
  const [stateName, setStateName] = useState(selectedAddress?.state || "Tamil Nadu");
  const [pincode, setPincode] = useState(selectedAddress?.pincode || "600015");

  const applyCoords = async (coords: { lat: number; lng: number }) => {
    setLat(coords.lat);
    setLng(coords.lng);
    const rev = await reverseGeocodeGeoapify(coords.lat, coords.lng);
    if (rev) {
      setLine1(rev.line1);
      setCity(rev.city);
      setStateName(rev.state);
      setPincode(rev.pincode);
    }
  };

  const handleSearch = async () => {
    if (!hasGeoapifyKey()) {
      Alert.alert(
        "Geoapify Key Not Set",
        "Add EXPO_PUBLIC_GEOAPIFY_KEY in mobile/.env for address autocomplete, or drag the map pin and enter the address manually."
      );
      return;
    }
    setSearching(true);
    try {
      const list = await searchAddressGeoapify(query);
      setResults(list);
    } finally {
      setSearching(false);
    }
  };

  const handleUseGps = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Location permission is required to detect your address.");
      return;
    }
    const pos = await Location.getCurrentPositionAsync({});
    await applyCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  };

  const handleContinue = async () => {
    if (line1.trim().length < 3 || !/^\d{6}$/.test(pincode.trim())) {
      Alert.alert("Incomplete address", "Enter street address and a valid 6-digit pincode.");
      return;
    }

    const address = {
      label: label.trim() || "Delivery",
      line1: line1.trim(),
      city: city.trim() || "Chennai",
      state: stateName.trim() || "Tamil Nadu",
      pincode: pincode.trim(),
      lat,
      lng,
    };
    setSelectedAddress(address);

    if (firebaseUser) {
      firestore()
        .collection("users")
        .doc(firebaseUser.uid)
        .update({
          addresses: firestore.FieldValue.arrayUnion({
            id: `addr-${Date.now()}`,
            ...address,
            isDefault: false,
          }),
          updatedAt: firestore.FieldValue.serverTimestamp(),
        })
        .catch(() => undefined);
    }

    router.push("/checkout/summary");
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Search size={15} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search area via Geoapify…"
            placeholderTextColor={theme.textMuted}
            style={{ flex: 1, color: theme.text, fontSize: 13 }}
          />
        </View>
        <Pressable
          onPress={handleSearch}
          style={[styles.searchBtn, { backgroundColor: theme.brand }]}
        >
          {searching ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Find</Text>
          )}
        </Pressable>
      </View>

      {results.length > 0 && (
        <View
          style={[
            styles.resultsCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {results.map((r, i) => (
            <Pressable
              key={i}
              onPress={() => {
                setLat(r.lat);
                setLng(r.lng);
                setLine1(r.line1);
                setCity(r.city);
                setStateName(r.state);
                setPincode(r.pincode);
                setResults([]);
              }}
              style={[styles.resultItem, { borderBottomColor: theme.border }]}
            >
              <MapPin size={14} color={theme.brand} />
              <Text style={{ color: theme.text, fontSize: 12, flex: 1 }}>
                {r.formatted}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.mapHeader}>
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Tap or drag pin on OpenStreetMap
        </Text>
        <Pressable onPress={handleUseGps} style={styles.gpsBtn}>
          <Crosshair size={14} color={theme.brand} />
          <Text style={{ color: theme.brand, fontSize: 12, fontWeight: "700" }}>
            Use GPS
          </Text>
        </Pressable>
      </View>

      <MapAddressPicker lat={lat} lng={lng} onSelectLocation={applyCoords} height={260} />

      <Text style={[styles.coords, { color: theme.textMuted }]}>
        Pin: {lat.toFixed(5)}, {lng.toFixed(5)}
      </Text>

      <View
        style={[
          styles.formCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {[
          { label: "Address Label", val: label, set: setLabel, ph: "Home / Office / Warehouse" },
          { label: "Street / Door No. *", val: line1, set: setLine1, ph: "14 Anna Salai, Saidapet" },
          { label: "City *", val: city, set: setCity, ph: "Chennai" },
          { label: "State *", val: stateName, set: setStateName, ph: "Tamil Nadu" },
          { label: "Pincode (6 digits) *", val: pincode, set: setPincode, ph: "600015", kb: "number-pad" as const },
        ].map((f) => (
          <View key={f.label}>
            <Text style={[styles.label, { color: theme.text }]}>{f.label}</Text>
            <TextInput
              value={f.val}
              onChangeText={f.set}
              placeholder={f.ph}
              placeholderTextColor={theme.textMuted}
              keyboardType={f.kb}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />
          </View>
        ))}
      </View>

      <Pressable
        onPress={handleContinue}
        style={[styles.continueBtn, { backgroundColor: theme.brand }]}
      >
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
          Confirm Address & Continue →
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  searchRow: { flexDirection: "row", gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchBtn: { borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
  resultsCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mapHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  hint: { fontSize: 12, fontWeight: "600" },
  gpsBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  coords: { fontSize: 11, fontFamily: "monospace", textAlign: "right" },
  formCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  label: { fontSize: 11, fontWeight: "700", marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  continueBtn: { borderRadius: 13, paddingVertical: 14, alignItems: "center" },
});
