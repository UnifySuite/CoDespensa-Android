import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

export async function triggerTapHaptic(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Silencioso en navegador web
  }
}

export async function triggerSuccessHaptic(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success });
    }
  } catch {
    // Silencioso en navegador web
  }
}

export async function syncNativeStatusBar(isDark: boolean): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
      await StatusBar.setBackgroundColor({ color: isDark ? '#020617' : '#FAFAF9' });
    }
  } catch {
    // Ignorar en web
  }
}

export async function shareOrCopyText(
  title: string,
  text: string
): Promise<'shared' | 'copied'> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({
        title,
        text,
        dialogTitle: 'Compartir lista con tu pareja',
      });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch {
    // Si el usuario cancela o falla Share, copiamos al portapapeles
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
  }
  return 'copied';
}
