import React from 'react';
import { Pressable, View } from 'react-native';
import { space, swatches } from '@/design/tokens';
import { makeStyles } from '@/design/theme';
import { haptic } from '@/utils/haptics';
import { Icon } from './ui';

interface ColorSwatchPickerProps {
  value: string;
  onChange: (color: string) => void;
  /** Diameter of each swatch ring (defaults to 48 for comfortable touch targets). */
  size?: number;
  /** Gap between swatches (defaults to 8). */
  gap?: number;
}

/** Shared colour swatch picker using the flat outer-ring Paper & Ink selection style. */
export function ColorSwatchPicker({
  value,
  onChange,
  size = 48,
  gap = space.xs,
}: ColorSwatchPickerProps) {
  const styles = useStyles();
  const radius = size / 2;
  const iconSize = Math.max(14, Math.round(size * 0.36));

  return (
    <View style={[styles.grid, { gap }]}>
      {swatches.map((s) => {
        const selected = value === s;
        return (
          <Pressable
            key={s}
            onPress={() => {
              haptic.select();
              onChange(s);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Colour ${s}`}
            style={[
              styles.ring,
              { width: size, height: size, borderRadius: radius },
              selected && { borderColor: s },
            ]}
          >
            <View style={[styles.swatch, { backgroundColor: s, borderRadius: radius }]}>
              {selected ? <Icon name="check" size={iconSize} color="#FFFFFF" strokeWidth={2.2} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  ring: {
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 3,
  },
  swatch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
