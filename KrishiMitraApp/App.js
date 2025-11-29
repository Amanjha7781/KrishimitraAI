import React, { useState } from "react";
import { SafeAreaView, View, Text, TextInput, Button, ScrollView, ActivityIndicator, Alert } from "react-native";
import { getCropRecommendation } from "./services/api";

export default function App() {
  const [form, setForm] = useState({
    nitrogen: "",
    phosphorus: "",
    potassium: "",
    temperature: "",
    humidity: "",
    ph: "",
    rainfall: "",
    previous_crop: ""
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const update = (k, v) => setForm(s => ({ ...s, [k]: v }));

  const validate = () => {
    // basic numeric checks
    const nums = ["nitrogen","phosphorus","potassium","temperature","humidity","ph","rainfall"];
    for (let n of nums) {
      if (form[n] === "" || isNaN(Number(form[n]))) {
        Alert.alert("Validation", `Enter numeric value for ${n}`);
        return false;
      }
    }
    if (!form.previous_crop) {
      Alert.alert("Validation", "Enter previous_crop (e.g., Wheat)");
      return false;
    }
    return true;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    setResult(null);

    const payload = {
      nitrogen: Number(form.nitrogen),
      phosphorus: Number(form.phosphorus),
      potassium: Number(form.potassium),
      temperature: Number(form.temperature),
      humidity: Number(form.humidity),
      ph: Number(form.ph),
      rainfall: Number(form.rainfall),
      previous_crop: form.previous_crop
    };

    const res = await getCropRecommendation(payload);
    setLoading(false);

    if (res && res.status === "success") {
      setResult({ crop: res.recommended_crop, raw: res });
    } else {
      setResult({ error: res.error || "Failed to get recommendation", raw: res });
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 10 }}>KrishiMitra - Crop Recommender</Text>

        {[
          {k:"nitrogen", p:"Nitrogen (kg/ha)"},
          {k:"phosphorus", p:"Phosphorus (kg/ha)"},
          {k:"potassium", p:"Potassium (kg/ha)"},
          {k:"temperature", p:"Avg Temperature (°C)"},
          {k:"humidity", p:"Humidity (%)"},
          {k:"ph", p:"Soil pH"},
          {k:"rainfall", p:"Seasonal Rainfall (mm)"},
        ].map(field => (
          <View key={field.k} style={{ marginBottom: 10 }}>
            <Text>{field.p}</Text>
            <TextInput
              keyboardType="numeric"
              placeholder={field.p}
              value={form[field.k]}
              onChangeText={t => update(field.k, t)}
              style={{ borderWidth: 1, padding: 8, borderRadius: 6, marginTop: 6 }}
            />
          </View>
        ))}

        <View style={{ marginBottom: 10 }}>
          <Text>Previous crop (text e.g., Wheat)</Text>
          <TextInput
            placeholder="Previous crop"
            value={form.previous_crop}
            onChangeText={t => update("previous_crop", t)}
            style={{ borderWidth: 1, padding: 8, borderRadius: 6, marginTop: 6 }}
          />
        </View>

        <Button title="Get Recommendation" onPress={submit} disabled={loading} />
        {loading && <ActivityIndicator style={{ marginTop: 12 }} />}

        {result && (
          <View style={{ marginTop: 20, padding: 12, borderRadius: 8, borderWidth: 1 }}>
            {result.crop ? (
              <>
                <Text style={{ fontSize: 18, fontWeight: "600" }}>Recommended Crop:</Text>
                <Text style={{ fontSize: 24, marginTop: 8 }}>{result.crop}</Text>
                <Text style={{ marginTop: 8, color: "#555" }}>Full response: {JSON.stringify(result.raw)}</Text>
              </>
            ) : (
              <>
                <Text style={{ color: "red" }}>Error: {result.error}</Text>
                <Text style={{ marginTop: 8, color: "#555" }}>Response: {JSON.stringify(result.raw)}</Text>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
