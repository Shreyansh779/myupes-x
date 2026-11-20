import { Component, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GradientButton } from './GradientButton';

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
      <View style={{ flex: 1, backgroundColor: '#07080E', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
        <Ionicons name="bug-outline" size={44} color="#FF4D94" />
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>Something went wrong</Text>
        <Text style={{ color: '#9BA1B2', fontSize: 13, textAlign: 'center' }} numberOfLines={4}>
          {this.state.error.message}
        </Text>
        <View style={{ width: 200, marginTop: 8 }}>
          <GradientButton label="Try again" icon="refresh" onPress={() => this.setState({ error: null })} />
        </View>
      </View>
    );
  }
}
