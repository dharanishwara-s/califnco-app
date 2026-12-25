import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

interface MapAddressPickerProps {
  lat: number;
  lng: number;
  onSelectLocation: (coords: { lat: number; lng: number }) => void;
  height?: number;
}

/**
 * Free interactive map picker powered by Leaflet + OpenStreetMap tiles
 * with visible © OpenStreetMap contributors attribution.
 */
export function MapAddressPicker({
  lat,
  lng,
  onSelectLocation,
  height = 280,
}: MapAddressPickerProps) {
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    webRef.current?.injectJavaScript(
      `if (window.__setCalifncoPin) { window.__setCalifncoPin(${lat}, ${lng}); } true;`
    );
  }, [lat, lng]);

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
    .leaflet-control-attribution { font-size: 9px; background: rgba(255,255,255,0.88); }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([${lat}, ${lng}], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    const marker = L.marker([${lat}, ${lng}], { draggable: true }).addTo(map);

    function emitCoords(newLat, newLng) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ lat: newLat, lng: newLng }));
      }
    }

    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      emitCoords(e.latlng.lat, e.latlng.lng);
    });

    marker.on('dragend', function() {
      const pos = marker.getLatLng();
      emitCoords(pos.lat, pos.lng);
    });

    window.__setCalifncoPin = function(nextLat, nextLng) {
      const cur = marker.getLatLng();
      if (Math.abs(cur.lat - nextLat) > 0.0001 || Math.abs(cur.lng - nextLng) > 0.0001) {
        marker.setLatLng([nextLat, nextLng]);
        map.panTo([nextLat, nextLng], { animate: true });
      }
    };
  </script>
</body>
</html>`;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
      if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
        onSelectLocation(parsed);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  webview: {
    flex: 1,
  },
});
