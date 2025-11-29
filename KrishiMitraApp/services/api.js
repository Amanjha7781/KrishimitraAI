// services/api.js
const API_URL = "http://192.168.0.100:8000"; 
// ⚠️ replace with your actual IP, or use "http://localhost:8000" if running on same machine

export async function getCropRecommendation(payload) {
  try {
    const params = new URLSearchParams(payload).toString();
    const res = await fetch(`${API_URL}/recommend_crop/?${params}`, {
      method: "GET",
    });

    if (!res.ok) throw new Error("Backend error");
    return await res.json();
  } catch (err) {
    console.error("API error:", err);
    return { status: "failed", error: err.message || "Network error" };
  }
}
