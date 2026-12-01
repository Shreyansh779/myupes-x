import { Component, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './Button';

type Props = { children: ReactNode };
type State = { error: Error | null };

/** Catches render-time crashes (e.g. an unexpected API shape) so the whole app
 *  doesn't white-screen; shows a recover button instead. (Event-handler errors
 *  are guarded at their call sites, not here — React boundaries don't catch those.) */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#FF7A9A', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
        <Ionicons name="bug" size={48} color="#000000" />
        <Text style={{ color: '#000000', fontSize: 24, fontWeight: '900', textTransform: 'uppercase', textAlign: 'center' }}>Something went wrong</Text>
        <Text style={{ color: 'rgba(0,0,0,0.7)', fontSize: 13, fontWeight: '600', textAlign: 'center' }} numberOfLines={4}>
          {this.state.error.message}
        </Text>
        <View style={{ width: 200, marginTop: 8 }}>
          <Button label="Try again" icon="refresh" onPress={() => this.setState({ error: null })} />
        </View>
      </View>
    );
  }
}
