import React, { useState } from 'react';
import { View } from 'react-native';
import { space, swatches } from '@/design/tokens';
import { makeStyles } from '@/design/theme';
import { Account, AccountType } from '@/database/schema';
import { accountIcon } from '@/domain/account';
import { accountBackfillService, accountService, transactionService } from '@/services';
import { ColorSwatchPicker } from './ColorSwatchPicker';
import { Button, SegmentedControl, Sheet, Text, TextField, useToast } from '@/components/ui';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'CREDIT_CARD', label: 'Credit card' },
];

export interface DiscoveredAccountData {
  bankName: string;
  mask: string;
}

export interface AccountDiscoveryModalProps {
  visible: boolean;
  initialData: DiscoveredAccountData | null;
  onClose: () => void;
  onSaved: (account: Account) => void;
}

function buildInitialDraft(initialData: DiscoveredAccountData) {
  const bank = initialData.bankName ?? '';
  const mask = initialData.mask ?? '';
  return {
    name: bank ? `${bank}` : `Account ••${mask}`,
    bankName: bank,
    mask,
    type: 'SAVINGS' as AccountType,
    color: swatches[5] as string,
  };
}

function AccountDiscoveryForm({
  initialData,
  onClose,
  onSaved,
}: {
  initialData: DiscoveredAccountData;
  onClose: () => void;
  onSaved: (account: Account) => void;
}) {
  const styles = useStyles();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(() => buildInitialDraft(initialData));

  const handleSave = async () => {
    setSaving(true);
    try {
      const created = await accountService.create({
        name: draft.name.trim() || draft.bankName || 'Account',
        bankName: draft.bankName.trim() || undefined,
        mask: draft.mask.trim() || undefined,
        type: draft.type,
        color: draft.color,
        icon: accountIcon(draft.type),
      });

      if (draft.mask.trim()) {
        await accountBackfillService.completeBackfillForAccount(
          draft.bankName.trim() || undefined,
          draft.mask.trim(),
          created.id
        );
      } else {
        await transactionService.assignAccountToPending(
          draft.bankName,
          draft.mask,
          created.id
        );
      }

      toast.show(`${created.name} added`);
      onSaved(created);
      onClose();
    } catch {
      toast.show('Could not save account', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.discoveryForm}>
      <Text variant="caption" style={styles.discoveryIntro}>
        Detected from a bank SMS. Set it up once to link this and future transactions
      </Text>

      <View>
        <Text variant="label" style={styles.fieldLabel}>
          Account type
        </Text>
        <SegmentedControl
          options={ACCOUNT_TYPES}
          value={draft.type}
          onChange={(type) => setDraft((d) => ({ ...d, type }))}
        />
      </View>

      <TextField
        label="Account name"
        placeholder="e.g. ICICI Salary, Indian Bank Savings"
        value={draft.name}
        onChangeText={(text) => setDraft((d) => ({ ...d, name: text }))}
      />

      <TextField
        label="Bank name"
        placeholder="e.g. ICICI Bank, Indian Bank"
        value={draft.bankName}
        onChangeText={(text) => setDraft((d) => ({ ...d, bankName: text }))}
      />

      <TextField
        label="Last digits"
        placeholder="e.g. 172 or 1224"
        value={draft.mask}
        keyboardType="numeric"
        onChangeText={(text) => setDraft((d) => ({ ...d, mask: text.replace(/\D/g, '') }))}
      />

      <View>
        <Text variant="label" style={styles.fieldLabel}>
          Colour
        </Text>
        <ColorSwatchPicker
          value={draft.color}
          onChange={(color) => setDraft((d) => ({ ...d, color }))}
        />
      </View>

      <Button
        title="Save account"
        size="lg"
        fullWidth
        loading={saving}
        onPress={handleSave}
        style={{ marginTop: space.xs }}
      />
    </View>
  );
}

export function AccountDiscoveryModal({
  visible,
  initialData,
  onClose,
  onSaved,
}: AccountDiscoveryModalProps) {
  return (
    <Sheet visible={visible && !!initialData} onClose={onClose} title="New account discovered">
      {initialData && (
        <AccountDiscoveryForm
          key={`${initialData.bankName}-${initialData.mask}`}
          initialData={initialData}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  discoveryForm: {
    gap: space.md,
    paddingBottom: space.lg,
  },
  discoveryIntro: {
    color: colors.textSecondary,
  },
  fieldLabel: {
    marginBottom: space.xs,
  },
}));
