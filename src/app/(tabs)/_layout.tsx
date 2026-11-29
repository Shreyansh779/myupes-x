import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { DynamicColorIOS } from 'react-native';
import { useAuth } from '../../store/auth';

/** System tab bar: iOS 26 draws it as Liquid Glass. Monochrome, per the HIG. */
export default function TabsLayout() {
  const { signedIn } = useAuth();
  if (!signedIn) return <Redirect href="/login" />;

  return (
    <NativeTabs tintColor={DynamicColorIOS({ light: '#111111', dark: '#F3F2EE' })}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="attendance">
        <NativeTabs.Trigger.Label>Attendance</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'checkmark.circle', selected: 'checkmark.circle.fill' }} md="check_circle" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="timetable">
        <NativeTabs.Trigger.Label>Timetable</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="lms">
        <NativeTabs.Trigger.Label>LMS</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
