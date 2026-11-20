import { useColorScheme } from 'react-native';
import { darkTheme, lightTheme, type AppTheme } from './tokens';

export * from './tokens';

/** Theme follows the OS. Returns the active token set. */
export function useTheme(): AppTheme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}
