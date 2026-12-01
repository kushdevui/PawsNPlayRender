import { Keyboard, Pressable, View } from 'react-native';
import { HelperText, TextInput as PaperTextInput } from 'react-native-paper';
import { makeStyles, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

interface Props {
  label: string;
  /** Text to show (already formatted). Empty = shows placeholder. */
  displayValue: string;
  placeholder?: string;
  onPress: () => void;
  icon?: IconName;
  error?: string;
  helperText?: string;
  disabled?: boolean;
}

/** Read-only field that looks exactly like TextInput and opens a picker. Base for Date/Time/Select fields. */
export function PickerField({ label, displayValue, placeholder, onPress, icon = 'menu-down', error, helperText, disabled }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const message = error || helperText;
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => {
          Keyboard.dismiss(); // close the keyboard so the picker sheet is fully visible
          onPress();
        }}
        disabled={disabled} accessibilityRole="button" accessibilityLabel={`${label}: ${displayValue || placeholder || 'not set'}`}>
        <View pointerEvents="none">
          <PaperTextInput
            mode="outlined"
            label={label}
            value={displayValue}
            placeholder={placeholder}
            editable={false}
            disabled={disabled}
            error={!!error}
            outlineColor={theme.colors.border}
            textColor={theme.colors.text}
            placeholderTextColor={theme.colors.placeholder}
            outlineStyle={styles.outline}
            style={styles.input}
            contentStyle={styles.content}
          />
          {/* A plain icon, not PaperTextInput.Icon: that one is a button, and a button inside this Pressable's
              button is invalid HTML on web (React warns "<button> cannot contain a nested <button>"). */}
          <View style={styles.icon}>
            <Icon name={icon} color="textMuted" size={theme.sizes.iconLg} />
          </View>
        </View>
      </Pressable>
      {!!message && (
        <HelperText type={error ? 'error' : 'info'} visible padding="none" style={styles.helper}>
          {message}
        </HelperText>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignSelf: 'stretch' },
  input: { backgroundColor: t.colors.surface, fontSize: t.fontSize.md },
  // Room on the right for the icon, so long values don't run under it.
  content: { paddingRight: t.sizes.iconLg + t.spacing.lg },
  icon: {
    position: 'absolute',
    right: t.spacing.md,
    // Outlined inputs sit a few px below the top (space for the floating label); centre on the box itself.
    top: t.spacing.xs,
    bottom: t.spacing.none,
    justifyContent: 'center',
  },
  outline: { borderRadius: t.radius.md },
  helper: { paddingHorizontal: t.spacing.xs },
}));
