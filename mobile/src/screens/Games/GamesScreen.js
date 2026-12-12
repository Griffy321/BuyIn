import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import { formatPence } from '../../format';
import { useGame } from '../../gameContext';
import { colors, radius, spacing } from '../../theme';

function GameOption({ chipColor, title, description, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <Chip color={chipColor} size={56} />
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionDescription}>{description}</Text>
      </View>
    </Pressable>
  );
}

// Host or join a game. While you're in one, this is the way back to your table instead,
// because the server only lets a player be in one game at a time.
export default function GamesScreen({ navigation }) {
  const { game } = useGame();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Text style={styles.title}>Games</Text>

      {game ? (
        <>
          <GameOption
            chipColor={colors.blue}
            title="Back to your game"
            description={
              game.role === 'host'
                ? `You're hosting. In for ${formatPence(game.buyin)}`
                : `You're at the table. In for ${formatPence(game.buyin)}`
            }
            onPress={() => navigation.navigate(game.role === 'host' ? 'HostLobby' : 'Seat')}
          />
          <Text style={styles.note}>Finish this game before hosting or joining another.</Text>
        </>
      ) : (
        <>
          <GameOption
            chipColor={colors.red}
            title="Host a game"
            description="Set up your chips and invite your friends"
            onPress={() => navigation.navigate('HostSetup')}
          />
          <GameOption
            chipColor={colors.green}
            title="Join a game"
            description="Scan the host's QR code"
            onPress={() => navigation.navigate('JoinScan')}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  title: { color: colors.black, fontSize: 30, fontWeight: '800', paddingVertical: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  pressed: { opacity: 0.7 },
  optionText: { flex: 1 },
  optionTitle: { color: colors.black, fontSize: 20, fontWeight: '800' },
  optionDescription: { color: colors.muted, fontSize: 14, marginTop: 2 },
  note: { color: colors.muted, fontSize: 14, textAlign: 'center' },
});
