import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="selection" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="registration-success" />
    </Stack>
  );
}
