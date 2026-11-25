import React from "react";
import { Text, View } from "react-native";
import { Page, Heading, Button, ui } from "../components/ui";
import { goBack } from "../utils/navigation";
import { COLORS as C } from "../constants/theme";
export const RULE_SECTIONS = [
  [
    "01  /  THE OBJECTIVE",
    "Empty your hand to win a round. Cards left in every hand become penalty points. At 502 or more, you are eliminated. Keep playing until one player remains.",
  ],
  [
    "02  /  YOUR MOVE",
    "Each player starts with 7 cards. Play exactly ONE card matching the top card’s suit or rank, or draw one. Drawing ends your turn immediately, even if the new card is playable. A drawn Jack also waits until your next turn. You may draw even with a legal card. There is no reverse card.",
  ],
  [
    "J  /  CHOOSE A SUIT",
    "A Jack is wild. Play it on any normal turn and choose the next suit. The next player must follow the declared suit, play another Jack or play 7♥.",
  ],
  [
    "7♥  /  THE INSTANT FINISH",
    "Wild on any normal turn. Playing it ends the round immediately, even with cards left. Your remaining cards still score, but as round winner you are protected from elimination unless everyone reaches 502 together; then the lowest total wins.",
  ],
  [
    "2  /  STACK THE ATTACK",
    "The next player must play a 2 or draw the penalty. Each 2 adds two: 2, 4, 6, 8. Taking the penalty ends the turn.",
  ],
  [
    "A♠  /  PASS THE FIVE",
    "The next player draws five or plays any Ace to pass the attack. It stays at five, never stacks. Other Aces have no special effect in normal play.",
  ],
  [
    "8  /  PASS THE SKIP",
    "The next player may answer with any 8, passing the skip onward. Otherwise they accept the skip and lose their turn without drawing.",
  ],
  [
    "!  /  PENALTIES COME FIRST",
    "During an attack, only its matching response is legal: a 2, an Ace or an 8. Jacks and 7♥ cannot cancel penalties. If a final card is a 2 or A♠, the next player draws before scoring, without a chance to respond.",
  ],
  [
    "03  /  COUNT YOUR CARDS",
    "7♥ and A♠: 100 each.\n2, 8 and Jack: 30 each.\nOther Aces: 20 each.\n10, Queen and King: 10 each.\nAll other cards: 5 each.",
  ],
  [
    "04  /  THE NEXT ROUND",
    "A neutral card starts the table: not a 2, Jack, Ace or 7♥. The remaining player who took the fewest points in the previous round starts (usually the round winner). Eliminated players sit out. If the draw pile empties, shuffle the discards except the top card. The round winner is protected from elimination for that round, even above 502, except when everyone reaches 502 together: the lowest total wins.",
  ],
];
export function RulesScreen() {
  return (
    <Page>
      <Heading
        title="Know your hand."
        subtitle="A quick read. A better game."
        onBack={goBack}
      />
      {RULE_SECTIONS.map(([title, body]) => (
        <View key={title} style={[ui.panel, { marginBottom: 12 }]}>
          <Text style={[ui.eyebrow, { color: C.accentGold }]}>{title}</Text>
          <Text style={ui.body}>{body}</Text>
        </View>
      ))}
      <Button title="Back to the table" onPress={goBack} />
    </Page>
  );
}
