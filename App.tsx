import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/screens/HomeScreen';
import { GameScreen } from './src/screens/GameScreen';
import { RulesScreen } from './src/screens/RulesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { COLORS } from './src/constants/theme';

export type ScreenType = 'home' | 'game' | 'rules' | 'history';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [playerCount, setPlayerCount] = useState<number>(3);
  const [playerName, setPlayerName] = useState<string>('Player 1');

  const handleStartGame = (count: number, name: string) => {
    setPlayerCount(count);
    setPlayerName(name);
    setCurrentScreen('game');
  };

  const handleOpenRules = () => {
    setCurrentScreen('rules');
  };

  const handleOpenHistory = () => {
    setCurrentScreen('history');
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
  };

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar style="light" />

        {currentScreen === 'home' && (
          <HomeScreen
            onStartGame={handleStartGame}
            onOpenRules={handleOpenRules}
            onOpenHistory={handleOpenHistory}
          />
        )}

        {currentScreen === 'game' && (
          <GameScreen
            playerCount={playerCount}
            playerName={playerName}
            onExit={handleBackToHome}
            onOpenRules={handleOpenRules}
          />
        )}

        {currentScreen === 'rules' && (
          <RulesScreen onBack={handleBackToHome} />
        )}

        {currentScreen === 'history' && (
          <HistoryScreen onBack={handleBackToHome} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
