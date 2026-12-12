// Stack resets used once a game starts or finishes, so Back never returns to a buy-in that
// already happened. The Tabs route stays underneath, so Back from the table goes Home.

export function goToTable(navigation, role) {
  navigation.reset({
    index: 1,
    routes: [{ name: 'Tabs', params: { screen: 'Games' } }, { name: role === 'host' ? 'HostLobby' : 'Seat' }],
  });
}

export function goToResults(navigation, sessionId) {
  navigation.reset({
    index: 1,
    routes: [{ name: 'Tabs' }, { name: 'Results', params: { sessionId } }],
  });
}

export function goHome(navigation) {
  navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
}
