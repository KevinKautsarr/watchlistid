import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Modal, Pressable, TextInput, ActivityIndicator, Platform
} from 'react-native';
import { Key, Eye, EyeOff, X } from 'lucide-react-native';
import { Colors, Radius, FontSize, FontWeight, Spacing, Shadow } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ visible, onClose }) => {
  const { updatePassword } = useAuth();
  const { t } = useLanguage();

  React.useEffect(() => {
    if (visible && Platform.OS === 'web') {
      (document.activeElement as HTMLElement)?.blur();
    }
  }, [visible]);
  const [newPassword, setNewPassword]     = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew]             = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [success, setSuccess]             = useState(false);

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
    setSuccess(false);
    setLoading(false);
    onClose();
  };

  const handleSubmit = async () => {
    setError(null);
    if (newPassword.length < 8) {
      setError(t('passwordMin8Err'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('passwordsMismatchErr'));
      return;
    }
    setLoading(true);
    const err = await updatePassword(newPassword);
    setLoading(false);
    if (err) {
      setError(err);
    } else {
      setSuccess(true);
      setTimeout(handleClose, 1800);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={s.overlay} onPress={handleClose}>
        <Pressable style={s.card} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.iconWrap}>
              <Key size={22} color={Colors.primaryText} strokeWidth={2} />
            </View>
            <Text role="heading" aria-level={2} style={s.title} maxFontSizeMultiplier={1.3}>{t('changePassword')}</Text>
            <TouchableOpacity onPress={handleClose} style={s.closeBtn} activeOpacity={0.7}>
              <X size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {success ? (
            <View style={s.successWrap}>
              <Text style={s.successEmoji}>✅</Text>
              <Text style={s.successText} maxFontSizeMultiplier={1.3}>{t('passwordChangedSuccess')}</Text>
            </View>
          ) : (
            <>
              {/* New Password */}
              <Text style={s.label} maxFontSizeMultiplier={1.3}>{t('newPassword')}</Text>
              <View style={s.inputWrap}>
                <TextInput
 accessibilityLabel={t('newPassword')}
                  style={s.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t('min8Chars')}
                  placeholderTextColor={Colors.text.secondary}
                  secureTextEntry={!showNew}
                  autoCapitalize="none"
                  maxFontSizeMultiplier={1.3}
                />
                <TouchableOpacity onPress={() => setShowNew(v => !v)} style={s.eyeBtn}>
                  {showNew ? <EyeOff size={18} color={Colors.text.secondary} /> : <Eye size={18} color={Colors.text.secondary} />}
                </TouchableOpacity>
              </View>

              {/* Confirm Password */}
              <Text style={s.label} maxFontSizeMultiplier={1.3}>{t('confirmPassword')}</Text>
              <View style={s.inputWrap}>
                <TextInput
 accessibilityLabel={t('repeatNewPassword')}
                  style={s.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t('repeatNewPassword')}
                  placeholderTextColor={Colors.text.secondary}
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  maxFontSizeMultiplier={1.3}
                />
                <TouchableOpacity onPress={() => setShowConfirm(v => !v)} style={s.eyeBtn}>
                  {showConfirm ? <EyeOff size={18} color={Colors.text.secondary} /> : <Eye size={18} color={Colors.text.secondary} />}
                </TouchableOpacity>
              </View>

              {error && (
                <View style={s.errorBox}>
                  <Text style={s.errorText} maxFontSizeMultiplier={1.3}>{error}</Text>
                </View>
              )}

              <View style={s.actions}>
                <TouchableOpacity style={s.cancelBtn} onPress={handleClose} activeOpacity={0.75}>
                  <Text style={s.cancelText} maxFontSizeMultiplier={1.3}>{t('cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.submitBtn, loading && { opacity: 0.6 }]}
                  onPress={handleSubmit}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading
                    ? <ActivityIndicator color={Colors.white} size="small" />
                    : <Text style={s.submitText} maxFontSizeMultiplier={1.3}>{t('save')}</Text>
                  }
                </TouchableOpacity>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xxl,
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    ...Shadow.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.black,
    color: Colors.white,
  },
  closeBtn: {
    padding: 4,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.text.secondary,
    marginBottom: Spacing.sm,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: Spacing.lg,
  },
  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: Spacing.lg,
    fontSize: FontSize.base,
    color: Colors.white,
  },
  eyeBtn: {
    paddingHorizontal: Spacing.md,
    height: 50,
    justifyContent: 'center',
  },
  errorBox: {
    backgroundColor: 'rgba(255,122,107,0.08)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,122,107,0.2)',
  },
  errorText: {
    fontSize: FontSize.sm,
    color: Colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cancelText: {
    color: Colors.text.secondary,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.base,
  },
  submitBtn: {
    flex: 1,
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.base,
  },
  successWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  successEmoji: {
    fontSize: 48,
    marginBottom: Spacing.lg,
  },
  successText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
});

export default ChangePasswordModal;
