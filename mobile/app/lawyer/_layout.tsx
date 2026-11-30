import React from 'react';
import { Stack } from 'expo-router';

export default function LawyerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="record" />
      <Stack.Screen name="brief" />
      <Stack.Screen name="verify" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
