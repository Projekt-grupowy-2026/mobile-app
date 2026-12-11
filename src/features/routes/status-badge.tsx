import { StyleSheet, Text } from 'react-native';

import type { ExecutionStatus } from '../../lib/api/driver-api';

const STATUSES: Record<ExecutionStatus, { label: string; color: string; background: string }> = {
  PLANNED: { label: 'Zaplanowana', color: '#1e40af', background: '#dbeafe' },
  IN_PROGRESS: { label: 'W trakcie', color: '#92400e', background: '#fef3c7' },
  COMPLETED: { label: 'Zakończona', color: '#166534', background: '#dcfce7' },
};

export function StatusBadge({ status }: { status: ExecutionStatus }) {
  const { label, color, background } = STATUSES[status];
  return <Text style={[styles.badge, { color, backgroundColor: background }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
    fontSize: 14,
    fontWeight: '600',
  },
});
