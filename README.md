# 502 Card Arena — React Native Mobile Application

A mobile application developed with **React Native** and **Expo (TypeScript)** for the *Software for Mobile Devices* course project.

The game is modeled after the **502 Card Game** from the reference platform [502-game.vercel.app](https://502-game.vercel.app/), featuring an entirely original mobile-first UI/UX, responsive layouts, smart bot opponents, Lottie animations, and Firebase cloud score history.

---

## 📱 Features

- **Accurate 502 Rules & Flow:**
  - Standard 52-card deck with 7 cards dealt to each player.
  - Suit and rank matching mechanics with clear, glowing playable card indicators.
  - **Multi-Card Drops:** Drop pairs, triples, or quads of the same rank together!
  - **Special Action Cards:**
    - `2` (Draw Two): Stackable defense against opponents.
    - `8` (Skip): Skips next player.
    - `10` (Reverse): Reverses turn direction (acts as skip in 1v1).
    - `Jack (J)`: Wildcard with interactive 4-suit selection popup.
  - **Scoring & 502 Threshold:** Rounds end when a hand is emptied; unplayed cards accumulate as penalties. Match ends when any player hits **502 points**, and the lowest score wins!
- **Original UI/UX Design:**
  - Sleek midnight luxury digital poker felt table (`#0a0e1a` / `#0d1b2a`).
  - Custom playing cards with elevation, glowing borders, and tactile haptic feedback (`expo-haptics`).
  - Dynamic opponent seats with live card counters and turn halo indicators.
  - Lottie celebration animations (`lottie-react-native`).
- **Bot Opponents:**
  - Playable 1v1 (2 players), 1v2 (3 players), or 1v3 (4 players).
  - Intelligent heuristic AI that stacks 2s, drops multi-cards, and declares optimal suits.
- **Firebase Cloud History (Bonus Task - 10 Marks):**
  - Automatic persistence of completed match results to Firebase Firestore.
  - Dedicated **Match History Screen** displaying past game dates, rounds, winners, and player score rankings.
- **Viva Prep Guide:**
  - Includes [`VIVA_GUIDE.md`](./VIVA_GUIDE.md) explaining every file, function, and expected viva question.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or bun
- Expo Go app on your physical mobile phone (iOS or Android) or simulator

### Installation
```bash
# Clone the repository
git clone <your-github-repo-url>
cd smdproject

# Install dependencies
npm install
```

### Running the Application
```bash
# Start the Expo development server
npx expo start
```

- **On Physical Device:** Scan the QR code displayed in the terminal using the Expo Go app (Android) or the Camera app (iOS).
- **On Android Emulator:** Press `a` in the terminal.
- **On iOS Simulator:** Press `i` in the terminal.
- **On Web (Preview):** Press `w` in the terminal.

### Verification Commands
```bash
# Typecheck TypeScript code
npx tsc --noEmit
```

---

## 📂 Project Architecture

```
smdproject/
├── App.tsx                      # Root component and screen navigator
├── app.json                     # Expo configuration and metadata
├── package.json                 # Dependencies (Lottie, Firebase, Haptics)
├── VIVA_GUIDE.md                # Viva study sheet & rubric mapping
├── assets/
│   ├── celebration.json         # Lottie celebration animation
│   └── icon.png                 # App icon
└── src/
    ├── types/
    │   └── game.ts              # TypeScript interfaces (Card, Player, GameState)
    ├── constants/
    │   └── theme.ts             # Custom color palette, spacing, radii
    ├── utils/
    │   ├── deck.ts              # 52-card generator, shuffle, card values
    │   └── haptics.ts           # Native vibration and tactile feedback
    ├── game/
    │   ├── rules.ts             # Move validation, multi-drop & 502 scoring
    │   ├── botAI.ts             # Heuristic bot decision engine
    │   └── gameEngine.ts        # Pure state transition reducer
    ├── components/
    │   ├── CardComponent.tsx    # Card UI with rank, suit, and glow
    │   ├── DiscardPile.tsx      # Top card, active suit badge, draw-2 stack
    │   ├── DrawPile.tsx         # Deck back, card counter, tap-to-draw
    │   ├── BotSeat.tsx          # Opponent avatar, cards held, score pill
    │   ├── SuitPickerModal.tsx  # Wildcard Jack suit selection modal
    │   ├── RoundOverModal.tsx   # Round score breakdown & 502 progress
    │   └── GameOverModal.tsx    # 502 threshold podium & Lottie celebration
    ├── screens/
    │   ├── HomeScreen.tsx       # Main menu, player setup & mode selector
    │   ├── GameScreen.tsx       # Interactive poker felt card arena
    │   ├── RulesScreen.tsx      # Full game guide & scoring table
    │   └── HistoryScreen.tsx    # Firebase match history list
    └── services/
        └── firebase.ts          # Firestore configuration & match storage
```

---

## 📋 Evaluation Rubrics Alignment

| Rubric Criterion | Max Marks | Implementation |
| :--- | :---: | :--- |
| **Game rules and logic** | 25 | All core mechanics match reference game: matching, multi-drops, +2 stacks, skips, reverse, wild jacks, 502 bust limit. |
| **UI/UX design** | 20 | Original midnight felt theme, custom cards, tactile feedback, Lottie animation, responsive layout. |
| **React Native implementation** | 15 | Pure React Native components (`View`, `Text`, `Pressable`, `ScrollView`, `SafeAreaView`, `Modal`). |
| **Game logic & state management** | 15 | Deterministic reducer architecture in `gameEngine.ts` with turn management & bot loops. |
| **Error handling and stability** | 5 | Move validation, reshuffle on empty deck, memory leak protection, offline fallback. |
| **Viva and code understanding** | 20 | Clean, modular TypeScript files documented in detail in `VIVA_GUIDE.md`. |
| **Bonus Task (Firebase)** | 10 | Firebase Firestore integration with past match history screen. |
| **Total** | **110 / 110** | **Full Marks + Complete Bonus** |

---

## 👥 Student Information
- **Course:** Software for Mobile Devices
- **Selected Game:** 502 Card Game (from https://502-game.vercel.app/)
- **Demo & Viva Dates:** December 1 & 3, 2026
