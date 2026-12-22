// Month calendar for dog parents: each day is Available, Few left or Full (no numbers, no other customers).
// Tap a check-in day, then a check-out day. Nights in between must have space; the check-out day itself may be full.
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { DayStatus } from '@/api/types';
import { AppText, Card, InlineAlert, MonthSwitcher, StateView } from '@/components/common';
import { makeStyles, useTheme, type AppTheme } from '@/theme';
import { WEEKDAY_SHORT, addMonths, formatDate, fromDateKey, startOfMonth, toDateKey, toWeeks } from '@/utils/date';
import { plural } from '@/utils/format';
import { useAvailability } from './hooks';

export interface StayRange {
  checkIn: string | null; // 'YYYY-MM-DD'
  checkOut: string | null;
}

interface Props {
  value: StayRange;
  onChange: (range: StayRange) => void;
  /** Longest stay that can be requested here. */
  maxNights?: number;
}

export const dayStatusLabel: Record<DayStatus, string> = {
  available: 'Available',
  few: 'Few spots left',
  full: 'Full',
  closed: 'Closed',
  past: 'Past',
};

const colorsFor = (t: AppTheme, status: DayStatus) =>
  ({
    available: { bg: t.colors.successSoft, fg: t.colors.text },
    few: { bg: t.colors.warningSoft, fg: t.colors.text },
    full: { bg: t.colors.dangerSoft, fg: t.colors.textMuted },
    closed: { bg: t.colors.surfaceMuted, fg: t.colors.textSubtle },
    past: { bg: t.colors.surface, fg: t.colors.textSubtle },
  })[status];

const nightsIn = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86_400_000);

export function AvailabilityCalendar({ value, onChange, maxNights = 60 }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [hint, setHint] = useState<string | null>(null);
  const todayKey = toDateKey(new Date());

  const from = toDateKey(month);
  const to = toDateKey(addMonths(month, 1));
  const { data, isLoading, error, refetch } = useAvailability(from, to);
  // Next month too, so a stay that crosses the month end can be checked.
  const next = useAvailability(to, toDateKey(addMonths(month, 2)));
  const statusOf = useMemo(() => {
    const map = new Map<string, DayStatus>();
    for (const d of [...(data?.days ?? []), ...(next.data?.days ?? [])]) map.set(d.date, d.status);
    return map;
  }, [data, next.data]);

  const weeks = useMemo(() => {
    const blanks = Array.from({ length: month.getDay() }, () => null);
    return toWeeks<{ date: string; status: DayStatus }>([...blanks, ...(data?.days ?? [])]);
  }, [data, month]);

  /** A full or closed night between check-in and check-out (the check-out day is not a night). */
  const firstBlockedNight = (checkIn: string, checkOut: string) => {
    for (const [date, status] of statusOf) {
      if (date >= checkIn && date < checkOut && (status === 'full' || status === 'closed')) return { date, status };
    }
    return null;
  };

  const pick = (date: string, status: DayStatus) => {
    setHint(null);
    if (status === 'past') return;
    const { checkIn, checkOut } = value;
    const choosingCheckOut = !!checkIn && !checkOut && date > checkIn;
    if (!choosingCheckOut) {
      if (status === 'full') return setHint('That day is full. Please choose another check-in day.');
      if (status === 'closed') return setHint('We are closed that day. Please choose another check-in day.');
      return onChange({ checkIn: date, checkOut: null });
    }
    if (nightsIn(checkIn!, date) > maxNights) {
      return setHint(`For stays longer than ${maxNights} nights, please contact us.`);
    }
    const blocked = firstBlockedNight(checkIn!, date);
    if (blocked) {
      return setHint(blocked.status === 'closed' ? 'We are closed on one of those nights. Please choose other dates.' : 'One of those nights is full. Please choose other dates.');
    }
    onChange({ checkIn, checkOut: date });
  };

  const inRange = (date: string) => !!value.checkIn && !!value.checkOut && date > value.checkIn && date < value.checkOut;

  return (
    <Card>
      <MonthSwitcher
        month={month}
        onChange={(m) => {
          if (m >= startOfMonth(new Date())) setMonth(m); // no browsing into past months
        }}
      />
      {isLoading || error || !data ? (
        <View style={styles.loading}>
          <StateView loading={isLoading} error={error} onRetry={refetch} />
        </View>
      ) : (
        <>
          <View style={styles.row}>
            {WEEKDAY_SHORT.map((d, i) => (
              <View key={i} style={styles.headCell}>
                <AppText variant="caption" color="textSubtle">{d}</AppText>
              </View>
            ))}
          </View>
          {weeks.map((week, w) => (
            <View key={w} style={styles.row}>
              {week.map((day, i) => {
                if (!day) return <View key={`b${w}-${i}`} style={styles.cell} />;
                const c = colorsFor(theme, day.status);
                const isEnd = day.date === value.checkIn || day.date === value.checkOut;
                const between = inRange(day.date);
                return (
                  <View key={day.date} style={styles.cell}>
                    <Pressable
                      onPress={() => pick(day.date, day.status)}
                      disabled={day.status === 'past'}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isEnd || between, disabled: day.status === 'past' }}
                      accessibilityLabel={`${day.date}: ${dayStatusLabel[day.status]}${day.date === value.checkIn ? ', check-in' : ''}${day.date === value.checkOut ? ', check-out' : ''}`}
                      style={({ pressed }) => [
                        styles.day,
                        { backgroundColor: between ? theme.colors.primarySoft : c.bg },
                        between && styles.between,
                        isEnd && styles.selected,
                        day.date === todayKey && !isEnd && styles.today,
                        pressed && styles.pressed,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        style={[
                          styles.dayNum,
                          { color: isEnd ? theme.colors.onSecondary : between ? theme.colors.text : c.fg },
                          (day.status === 'full' || day.status === 'closed') && !isEnd && !between && styles.struck,
                        ]}
                      >
                        {Number(day.date.slice(8))}
                      </AppText>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}

          <View style={styles.legend}>
            <Legend color={theme.colors.successSoft} label="Available" />
            <Legend color={theme.colors.warningSoft} label="Few left" />
            <Legend color={theme.colors.dangerSoft} label="Full" />
            <Legend color={theme.colors.surfaceMuted} label="Closed" />
          </View>
          <AppText variant="caption" align="center">
            {!value.checkIn
              ? 'Tap your check-in day'
              : !value.checkOut
                ? `Check-in ${formatDate(fromDateKey(value.checkIn))} · now tap your check-out day`
                : `${formatDate(fromDateKey(value.checkIn))} → ${formatDate(fromDateKey(value.checkOut))} · ${plural(nightsIn(value.checkIn, value.checkOut), 'night')} · tap a day to change`}
          </AppText>
          {!!hint && <InlineAlert tone="warning" message={hint} />}
        </>
      )}
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  loading: { height: 280 },
  row: { flexDirection: 'row' },
  headCell: { flex: 1, alignItems: 'center', paddingVertical: t.spacing.xs },
  cell: { flex: 1, aspectRatio: 1, padding: 2 },
  day: {
    flex: 1,
    borderRadius: t.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: t.sizes.borderWidth,
    borderColor: t.colors.border,
  },
  // Every day of the stay is filled, so the whole range reads at a glance.
  between: { borderColor: t.colors.primary, borderWidth: 1.5 },
  selected: { backgroundColor: t.colors.secondary, borderColor: t.colors.secondary },
  today: { borderColor: t.colors.primary, borderWidth: 2 },
  pressed: { opacity: 0.7 },
  dayNum: { fontWeight: t.fontWeight.semibold },
  struck: { textDecorationLine: 'line-through' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.spacing.md, marginTop: t.spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: t.sizes.borderWidth, borderColor: t.colors.border },
}));
