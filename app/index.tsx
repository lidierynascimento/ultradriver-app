import { Redirect } from "expo-router";
import { useSession } from "../src/auth/Session";
import { View, Text, Image, StyleSheet, ActivityIndicator } from "react-native";
import { colors, font } from "../src/theme/tokens";
import { useEffect, useState } from "react";

export default function Index() {
  const { isLoaded, isSignedIn } = useSession();
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 1200);
    return () => clearTimeout(t);
  }, []);

  // show branded opening while Clerk loads
  if (!isLoaded || !minDone) {
    return (
      <View style={styles.container}>
        <Image source={require("../assets/images/splash-app.png")} style={styles.art} resizeMode="contain" />
        <Text style={styles.brand}>ULTRA DRIVER</Text>
        <Text style={styles.tag}>Mobilidade urbana premium</Text>
        <ActivityIndicator color={colors.limeDark} style={{ marginTop: 28 }} />
      </View>
    );
  }

  if (isSignedIn) return <Redirect href="/(tabs)" />;
  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", padding: 32 },
  art: { width: "100%", height: 360, marginBottom: 16 },
  brand: { fontSize: 28, fontFamily: font.bold, color: colors.black, letterSpacing: 2 },
  tag: { marginTop: 6, fontSize: 14, fontFamily: font.regular, color: colors.muted },
});
