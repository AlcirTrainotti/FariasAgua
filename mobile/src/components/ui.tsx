import { useState, type ReactNode } from "react";
import { View, Text, TextInput, Pressable, Modal, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import { colors, radius, spacing } from "../theme";

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function CardHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: spacing(3) }}>
      <Text style={styles.cardTitle}>{title}</Text>
      {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function TextField({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  editable = true,
  multiline,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad";
  secureTextEntry?: boolean;
  editable?: boolean;
  multiline?: boolean;
}) {
  return (
    <TextInput
      style={[styles.input, !editable && styles.inputDisabled, multiline && { height: 80, textAlignVertical: "top" }]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      editable={editable}
      multiline={multiline}
      autoCapitalize="none"
      autoCorrect={false}
    />
  );
}

export interface SelectOption {
  label: string;
  value: string;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Selecione…",
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        style={[styles.input, styles.selectTrigger, disabled && styles.inputDisabled]}
        onPress={() => !disabled && setOpen(true)}
      >
        <Text style={selected ? styles.selectText : styles.selectPlaceholder} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <View style={styles.modalSheet}>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.modalItem}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <Text style={item.value === value ? styles.modalItemTextActive : styles.modalItemText}>{item.label}</Text>
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>Nenhuma opção disponível.</Text>}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
  fullWidth,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <Pressable
      style={[
        styles.btnBase,
        variant === "primary" && styles.btnPrimary,
        variant === "secondary" && styles.btnSecondary,
        variant === "ghost" && styles.btnGhost,
        fullWidth && { width: "100%" },
        (disabled || loading) && { opacity: 0.55 },
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === "primary" ? colors.white : colors.navy} />
      ) : (
        <Text
          style={[
            styles.btnText,
            variant === "primary" && { color: colors.white },
            variant === "secondary" && { color: colors.navy },
            variant === "ghost" && { color: colors.textMuted },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "success" | "warning" | "danger" | "info" | "neutral"; children: ReactNode }) {
  const toneStyles: Record<string, { bg: string; fg: string }> = {
    success: { bg: "#E7F6EA", fg: colors.green },
    warning: { bg: "#FFF7E0", fg: "#92700B" },
    danger: { bg: colors.dangerBg, fg: colors.danger },
    info: { bg: colors.navyLight, fg: colors.navy },
    neutral: { bg: "#EEF0F3", fg: colors.textMuted },
  };
  const t = toneStyles[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeText, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function InfoBanner({ message }: { message: string }) {
  return (
    <View style={styles.infoBanner}>
      <Text style={styles.infoText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing(4),
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.navyDark },
  cardSubtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  label: { fontSize: 12, fontWeight: "600", color: colors.textMuted, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(2.5),
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.white,
  },
  inputDisabled: { backgroundColor: "#F8F9FB", color: colors.textMuted },
  selectTrigger: { justifyContent: "center" },
  selectText: { fontSize: 14, color: colors.text },
  selectPlaceholder: { fontSize: 14, color: colors.textMuted },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(9,43,77,0.45)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "70%", paddingVertical: spacing(2) },
  modalItem: { paddingHorizontal: spacing(5), paddingVertical: spacing(3.5) },
  modalItemText: { fontSize: 15, color: colors.text },
  modalItemTextActive: { fontSize: 15, color: colors.navy, fontWeight: "700" },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing(5) },
  emptyText: { padding: spacing(5), textAlign: "center", color: colors.textMuted },
  btnBase: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    paddingVertical: spacing(3),
    paddingHorizontal: spacing(4),
  },
  btnPrimary: { backgroundColor: colors.navy },
  btnSecondary: { backgroundColor: colors.navyLight },
  btnGhost: { backgroundColor: "transparent" },
  btnText: { fontSize: 14, fontWeight: "700" },
  badge: { paddingHorizontal: spacing(2.5), paddingVertical: spacing(1), borderRadius: 999, alignSelf: "flex-start" },
  badgeText: { fontSize: 11, fontWeight: "700" },
  errorBanner: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: "#FCA5A5", borderRadius: radius.sm, padding: spacing(3) },
  errorText: { fontSize: 12, color: colors.danger },
  infoBanner: { backgroundColor: colors.navyLight, borderRadius: radius.sm, padding: spacing(3) },
  infoText: { fontSize: 12, color: colors.navy },
});
