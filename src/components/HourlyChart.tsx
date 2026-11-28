import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { theme } from '../constants/theme';
import { HourlyMetric } from '../types';

interface HourlyChartProps {
  metrics: HourlyMetric[];
}

export const HourlyChart: React.FC<HourlyChartProps> = ({ metrics }) => {
  const chartWidth = 300;
  const chartHeight = 120;
  const barAreaHeight = 90;

  const maxCount = Math.max(
    1,
    ...metrics.map((m) => m.relaxed + m.touching + m.clenching)
  );

  const barWidth = 10;
  const gap = (chartWidth - metrics.length * barWidth) / Math.max(1, metrics.length - 1);

  const hasAnyData = metrics.some((m) => m.relaxed + m.touching + m.clenching > 0);

  if (!hasAnyData) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>
          Ainda não há registros suficientes para traçar o mapa de horários.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {metrics.map((m, idx) => {
          const x = idx * (barWidth + gap);
          const total = m.relaxed + m.touching + m.clenching;

          const totalH = total > 0 ? Math.max(6, (total / maxCount) * barAreaHeight) : 3;
          const clenchH = total > 0 ? (m.clenching / total) * totalH : 0;
          const touchH = total > 0 ? (m.touching / total) * totalH : 0;
          const relaxH = total > 0 ? (m.relaxed / total) * totalH : 0;

          const baseY = barAreaHeight;

          return (
            <React.Fragment key={m.hour}>
              {total === 0 ? (
                <Rect
                  x={x}
                  y={baseY - 3}
                  width={barWidth}
                  height={3}
                  rx={1.5}
                  fill={theme.colors.surfaceSubtle}
                />
              ) : (
                <>
                  {/* Base: Relaxado */}
                  {relaxH > 0 && (
                    <Rect
                      x={x}
                      y={baseY - relaxH}
                      width={barWidth}
                      height={relaxH}
                      rx={2}
                      fill={theme.colors.relaxed}
                    />
                  )}
                  {/* Meio: Encostado */}
                  {touchH > 0 && (
                    <Rect
                      x={x}
                      y={baseY - relaxH - touchH}
                      width={barWidth}
                      height={touchH}
                      rx={2}
                      fill={theme.colors.touching}
                    />
                  )}
                  {/* Topo: Apertando */}
                  {clenchH > 0 && (
                    <Rect
                      x={x}
                      y={baseY - relaxH - touchH - clenchH}
                      width={barWidth}
                      height={clenchH}
                      rx={2}
                      fill={theme.colors.clenching}
                    />
                  )}
                </>
              )}

              {/* Rótulo de hora a cada 3 horas */}
              {m.hour % 3 === 1 && (
                <SvgText
                  x={x + barWidth / 2}
                  y={chartHeight - 4}
                  fontSize="9"
                  fill={theme.colors.textMuted}
                  textAnchor="middle"
                >
                  {`${m.hour}h`}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.relaxed }]} />
          <Text style={styles.legendText}>Afastados</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.touching }]} />
          <Text style={styles.legendText}>Encostado</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.clenching }]} />
          <Text style={styles.legendText}>Apertando</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  emptyBox: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
  },
});
