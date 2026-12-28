import { PATENTE_MAX_BYTES } from '@flycome/shared';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from './button';
import { FieldError } from './text-field';
import { colors, radius } from '@/lib/theme';

interface PatentePickerProps {
  uri: string | null;
  onChange: (uri: string | null) => void;
  error?: string;
}

// Below 1, the photo is compressed and saved as JPEG or PNG, the formats the API accepts.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };

export function PatentePicker({ uri, onChange, error }: PatentePickerProps) {
  const [problem, setProblem] = useState<string>();

  async function pick(source: 'camera' | 'library') {
    setProblem(undefined);
    try {
      if (source === 'camera') {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) {
          setProblem("Autorisez l'appareil photo dans les réglages, ou choisissez une image.");
          return;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(OPTIONS)
          : await ImagePicker.launchImageLibraryAsync(OPTIONS);
      const photo = result.assets?.[0];
      if (!photo) return;
      if (new File(photo.uri).size > PATENTE_MAX_BYTES) {
        setProblem('La photo est trop lourde (5 Mo maximum)');
        return;
      }
      onChange(photo.uri);
    } catch {
      setProblem("Impossible d'ouvrir la photo. Réessayez.");
    }
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        Photo de la patente <Text style={styles.optional}>(facultatif)</Text>
      </Text>
      {uri ? (
        <>
          <Image source={{ uri }} style={styles.preview} accessibilityLabel="Photo de la patente" />
          <Button title="Retirer la photo" variant="light" onPress={() => onChange(null)} />
        </>
      ) : (
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button title="Photographier" variant="light" onPress={() => pick('camera')} />
          </View>
          <View style={styles.action}>
            <Button title="Galerie" variant="light" onPress={() => pick('library')} />
          </View>
        </View>
      )}
      <FieldError message={problem ?? error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  optional: { fontWeight: '400', color: colors.textMuted },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
  preview: { height: 180, borderRadius: radius.small, backgroundColor: colors.border },
});
