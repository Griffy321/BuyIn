import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../api/client';
import { getSession } from '../../api/sessions';
import { readInvite } from '../../invite';
import { colors, radius, spacing } from '../../theme';

const FRAME_SIZE = 260;
// How long a problem stays on screen before the camera starts looking for a code again.
const RETRY_MS = 2500;

// Step 1 of joining: point the camera at the QR code on the host's phone. The code carries the
// game's ID and chips; the game is checked with the server before you set your stack.
export default function JoinScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  // 'scanning' | 'checking' | 'problem'
  const [status, setStatus] = useState('scanning');
  const [problem, setProblem] = useState('');
  // The camera reports the same code many times a second, so only the first one is used.
  const busy = useRef(false);

  function showProblem(message) {
    setProblem(message);
    setStatus('problem');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    setTimeout(() => {
      busy.current = false;
      setStatus('scanning');
    }, RETRY_MS);
  }

  async function handleScanned({ data }) {
    if (busy.current) return;
    busy.current = true;

    const invite = readInvite(data);
    if (!invite) {
      showProblem("That isn't a BuyIn game code.");
      return;
    }

    setStatus('checking');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const session = await getSession(invite.sessionId);
      if (session.isSettled) {
        showProblem('That game has already finished.');
        return;
      }
      navigation.replace('BuyIn', {
        role: 'player',
        sessionId: invite.sessionId,
        chips: invite.chips,
        venueId: invite.venueId,
        tableNames: session.players.filter((player) => player.cashOut === null).map((player) => player.firstName),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        showProblem("Couldn't find that game. Ask the host to check it's still running.");
      } else {
        showProblem(error.message);
      }
    }
  }

  let body;
  if (!permission) {
    body = <ActivityIndicator color={colors.white} size="large" />;
  } else if (!permission.granted) {
    body = (
      <View style={styles.permission}>
        <Text style={styles.permissionText}>BuyIn needs your camera to scan the host's QR code.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={permission.canAskAgain ? requestPermission : () => Linking.openSettings()}
          style={({ pressed }) => [styles.allow, pressed && styles.pressed]}
        >
          <Text style={styles.allowText}>{permission.canAskAgain ? 'Allow camera' : 'Open settings'}</Text>
        </Pressable>
      </View>
    );
  } else {
    body = (
      <View style={[styles.frame, status === 'checking' && styles.frameFound, status === 'problem' && styles.frameProblem]}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={status === 'scanning' ? handleScanned : undefined}
        />
        {status === 'checking' ? (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.white} size="large" />
          </View>
        ) : null}
      </View>
    );
  }

  let heading = "Scan the host's QR code";
  if (status === 'checking') heading = 'Game found!';
  if (status === 'problem') heading = problem;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <Text style={[styles.heading, status === 'problem' && styles.headingProblem]}>{heading}</Text>
      {body}
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.goBack()}
        style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.camera,
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: spacing.lg,
  },
  heading: { color: colors.white, fontSize: 22, fontWeight: '800', textAlign: 'center', minHeight: 60 },
  headingProblem: { color: '#FF8A8A', fontSize: 18 },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderColor: colors.white,
    borderWidth: 3,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  frameFound: { borderColor: colors.green, borderWidth: 6 },
  frameProblem: { borderColor: colors.red, borderWidth: 6 },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  permission: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md },
  permissionText: { color: colors.white, fontSize: 16, textAlign: 'center' },
  allow: {
    backgroundColor: colors.green,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.xl,
  },
  allowText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  cancel: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderColor: colors.white,
    borderWidth: 2,
    borderRadius: radius.lg,
  },
  pressed: { opacity: 0.7 },
  cancelText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
