import { useI18n } from './i18n';

export const PRIORITY_VALUES = ['none', 'low', 'medium', 'high', 'urgent'];

export const priorityColor: Record<string, string> = {
  none: 'gray',
  low: 'gray',
  medium: 'blue',
  high: 'orange',
  urgent: 'red',
};

export function priorityLabelKey(value: string): string {
  return `priority.${value}`;
}

export function usePriorityOptions() {
  const { t } = useI18n();
  return PRIORITY_VALUES.map((value) => ({ value, label: t(priorityLabelKey(value)) }));
}
