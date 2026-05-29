// App.js
import React, { useEffect, useState } from 'react';
import { StatusBar, View } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import { Loading } from './src/components';
import { getDB } from './src/database/db';
import { colors } from './src/theme';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getDB().then(() => setReady(true)).catch(console.error);
  }, []);

  if (!ready) return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Loading />
    </View>
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg2} />
      <AppNavigator />
      <Toast />
    </>
  );
}
