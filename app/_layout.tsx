import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular'
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium'
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold'
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold'
import { Lora_500Medium } from '@expo-google-fonts/lora/500Medium'
import { Lora_600SemiBold } from '@expo-google-fonts/lora/600SemiBold'
import { useFonts } from 'expo-font'
import { Slot } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
export default function Layout() {
  const [ready, error] = useFonts({
    regular: DMSans_400Regular,
    medium: DMSans_500Medium,
    semi: DMSans_600SemiBold,
    bold: DMSans_700Bold,
    lora: Lora_600SemiBold,
    book: Lora_500Medium,
  })
  return ready || error ? (
    <SafeAreaProvider>
      <Slot />
    </SafeAreaProvider>
  ) : null
}
