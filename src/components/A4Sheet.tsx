import React, { useRef } from 'react';
import { SheetMetadata, SheetState } from '../types/assessment';
import { calcRowTotals, formatScore, parseScore } from '../utils/storage';

interface A4SheetProps {
  sheet: SheetState;
  interactive?: boolean;
  breakAfter?: boolean;
  onChange?: (next: SheetState) => void;
  onQuickFillColumn?: (type: 'behavior' | 'indicator', colIndex: number, value: string) => void;
}

export const A4Sheet: React.FC<A4SheetProps> = ({
  sheet,
  interactive = true,
  breakAfter = false,
  onChange,
  onQuickFillColumn,
}) => {
  const tableRef = useRef<HTMLTableElement>(null);
  const { metadata, rowCount, rows } = sheet;
  const visibleRows = rows.slice(0, rowCount);

  const behaviorMaxSum = metadata.behaviorMaxPoints.reduce((a, b) => a + b, 0);
  const getGroupMaxPoints = (groupIndex: number) => {
    const base = groupIndex * 3;
    return (
      (metadata.indicatorMaxPoints[base] ?? 0.5) +
      (metadata.indicatorMaxPoints[base + 1] ?? 0) +
      (metadata.indicatorMaxPoints[base + 2] ?? 0)
    );
  };
  const indicatorMaxSum = metadata.indicatorMaxPoints.reduce((a, b) => a + b, 0);

  const updateMeta = <K extends keyof SheetMetadata>(key: K, value: SheetMetadata[K]) => {
    if (!onChange) return;
    onChange({
      ...sheet,
      metadata: {
        ...sheet.metadata,
        [key]: value,
      },
    });
  };

  const updateBehaviorHeader = (idx: number, val: string) => {
    const next = [...metadata.behaviorHeaders] as [string, string, string, string];
    next[idx] = val;
    updateMeta('behaviorHeaders', next);
  };

  const updateBehaviorMax = (idx: number, val: string) => {
    const parsed = Math.max(0, parseScore(val));
    const next = [...metadata.behaviorMaxPoints] as [number, number, number, number];
    next[idx] = parsed;
    updateMeta('behaviorMaxPoints', next);
  };

  const updateGroupTitle = (idx: number, val: string) => {
    const next = [...metadata.groupTitles] as [string, string, string, string];
    next[idx] = val;
    updateMeta('groupTitles', next);
  };

  const updateIndicatorHeader = (idx: number, val: string) => {
    const next = [...metadata.indicatorHeaders];
    next[idx] = val;
    updateMeta('indicatorHeaders', next);
  };

  const updateGroupMax = (groupIndex: number, val: string) => {
    const parsed = Math.max(0, parseScore(val));
    const next = [...metadata.indicatorMaxPoints];
    const base = groupIndex * 3;
    next[base] = parsed;
    next[base + 1] = 0;
    next[base + 2] = 0;
    updateMeta('indicatorMaxPoints', next);
  };

  const updateRowName = (rowIndex: number, name: string) => {
    if (!onChange) return;
    const nextRows = [...rows];
    nextRows[rowIndex] = { ...nextRows[rowIndex], name };
    onChange({ ...sheet, rows: nextRows });
  };

  const updateBehaviorScore = (rowIndex: number, colIndex: number, rawVal: string) => {
    if (!onChange) return;
    const sanitized = rawVal.replace(/[^\d.,]/g, '');
    const maxVal = metadata.behaviorMaxPoints[colIndex] ?? 1;
    let finalVal = sanitized;
    if (sanitized !== '' && !sanitized.endsWith('.') && !sanitized.endsWith(',')) {
      const numeric = parseScore(sanitized);
      if (numeric > maxVal) {
        finalVal = formatScore(maxVal);
      }
    }
    const nextRows = [...rows];
    const nextBehaviors = [...nextRows[rowIndex].behaviors] as [string, string, string, string];
    nextBehaviors[colIndex] = finalVal;
    nextRows[rowIndex] = { ...nextRows[rowIndex], behaviors: nextBehaviors };
    onChange({ ...sheet, rows: nextRows });
  };

  const updateGroupScore = (rowIndex: number, groupIndex: number, rawVal: string) => {
    if (!onChange) return;
    const sanitized = rawVal.replace(/[^\d.,]/g, '');
    const maxVal = getGroupMaxPoints(groupIndex);
    let finalVal = sanitized;
    if (sanitized !== '' && !sanitized.endsWith('.') && !sanitized.endsWith(',')) {
      const numeric = parseScore(sanitized);
      if (numeric > maxVal) {
        finalVal = formatScore(maxVal);
      }
    }
    const base = groupIndex * 3;
    const nextRows = [...rows];
    const nextIndicators = [...nextRows[rowIndex].indicators];
    nextIndicators[base] = finalVal;
    nextIndicators[base + 1] = '';
    nextIndicators[base + 2] = '';
    nextRows[rowIndex] = { ...nextRows[rowIndex], indicators: nextIndicators };
    onChange({ ...sheet, rows: nextRows });
  };

  // Spreadsheet-style keyboard navigation (ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Enter)
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    const totalCols = 9; // name(0) + 4 behaviors(1..4) + 4 merged indicator groups(5..8)
    let targetRow = rowIdx;
    let targetCol = colIdx;

    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      targetRow = Math.min(rowCount - 1, rowIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      targetRow = Math.max(0, rowIdx - 1);
    } else if (e.key === 'ArrowLeft') {
      // In RTL, ArrowLeft moves visually forward (higher col index)
      if (
        e.currentTarget.selectionStart === e.currentTarget.value.length ||
        colIdx > 0
      ) {
        e.preventDefault();
        targetCol = Math.min(totalCols - 1, colIdx + 1);
      } else {
        return;
      }
    } else if (e.key === 'ArrowRight') {
      // In RTL, ArrowRight moves visually backward (lower col index)
      if (e.currentTarget.selectionStart === 0 || colIdx > 0) {
        e.preventDefault();
        targetCol = Math.max(0, colIdx - 1);
      } else {
        return;
      }
    } else {
      return;
    }

    const nextInput = tableRef.current?.querySelector<HTMLInputElement>(
      `input[data-rc="${targetRow}-${targetCol}"]`
    );
    if (nextInput) {
      nextInput.focus();
      nextInput.select();
    }
  };

  return (
    <div className={`a4-sheet ${breakAfter ? 'a4-sheet-break' : ''}`}>
      {/* Header Metadata Strip */}
      <div className="a4-top">
        <div className="a4-top-col text-right">
          <div>
            المؤسسة:{' '}
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('school', e.currentTarget.textContent || '')}
              >
                {metadata.school}
              </span>
            ) : (
              <span>{metadata.school}</span>
            )}
          </div>
          <div>
            المادة:{' '}
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('subject', e.currentTarget.textContent || '')}
              >
                {metadata.subject}
              </span>
            ) : (
              <span>{metadata.subject}</span>
            )}
          </div>
          <div>
            الأستاذ(ة):{' '}
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('teacher', e.currentTarget.textContent || '')}
              >
                {metadata.teacher}
              </span>
            ) : (
              <span>{metadata.teacher}</span>
            )}
          </div>
        </div>

        <div className="a4-title-box">
          {interactive ? (
            <span
              className="a4-inline-edit px-1"
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => updateMeta('cardTitle', e.currentTarget.textContent || '')}
            >
              {metadata.cardTitle}
            </span>
          ) : (
            <span>{metadata.cardTitle}</span>
          )}
        </div>

        <div className="a4-top-col text-right">
          <div>
            السنة الدراسية:{' '}
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('academicYear', e.currentTarget.textContent || '')}
              >
                {metadata.academicYear}
              </span>
            ) : (
              <span>{metadata.academicYear}</span>
            )}
          </div>
          <div>
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('levelLabel', e.currentTarget.textContent || '')}
              >
                {metadata.levelLabel}
              </span>
            ) : (
              <span>{metadata.levelLabel}</span>
            )}
          </div>
          <div>
            الميدان:{' '}
            {interactive ? (
              <span
                className="a4-inline-edit px-1"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => updateMeta('fieldLabel', e.currentTarget.textContent || '')}
              >
                {metadata.fieldLabel}
              </span>
            ) : (
              <span>{metadata.fieldLabel}</span>
            )}
          </div>
        </div>
      </div>

      {/* Assessment Table */}
      <table
        ref={tableRef}
        className="a4-table"
        style={{ '--rows': rowCount } as React.CSSProperties}
      >
        <colgroup>
          <col style={{ width: '6mm' }} />
          <col style={{ width: '34mm' }} />
          <col />
          <col />
          <col />
          <col />
          <col style={{ width: '8mm' }} />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col style={{ width: '8mm' }} />
          <col style={{ width: '10mm' }} />
        </colgroup>

        <thead>
          <tr>
            <th rowSpan={3} className="a4-v">
              <div className="a4-v-inner">الرقم</div>
            </th>
            <th rowSpan={3} className="g">
              الاسم واللقب
            </th>
            <th colSpan={5} className="g">
              {interactive ? (
                <span
                  className="a4-inline-edit px-1"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    updateMeta('behaviorSectionTitle', e.currentTarget.textContent || '')
                  }
                >
                  {metadata.behaviorSectionTitle}
                </span>
              ) : (
                metadata.behaviorSectionTitle
              )}
            </th>
            <th colSpan={13} className="g">
              {interactive ? (
                <span
                  className="a4-inline-edit px-1"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    updateMeta('skillsSectionTitle', e.currentTarget.textContent || '')
                  }
                >
                  {metadata.skillsSectionTitle}
                </span>
              ) : (
                metadata.skillsSectionTitle
              )}
            </th>
            <th rowSpan={3} className="a4-v">
              <div className="a4-v-inner">
                {interactive ? (
                  <span
                    className="a4-inline-edit"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      updateMeta('finalAvgLabel', e.currentTarget.textContent || '')
                    }
                  >
                    {metadata.finalAvgLabel}
                  </span>
                ) : (
                  metadata.finalAvgLabel
                )}
              </div>
            </th>
          </tr>

          <tr>
            {metadata.behaviorHeaders.map((label, idx) => (
              <th key={idx} rowSpan={2} className="a4-v s a4-v-beh relative group">
                <div className="a4-v-inner">
                  {interactive ? (
                    <span
                      className="a4-inline-edit"
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => updateBehaviorHeader(idx, e.currentTarget.textContent || '')}
                    >
                      {label}
                    </span>
                  ) : (
                    label
                  )}
                </div>
                {interactive && onQuickFillColumn && (
                  <button
                    type="button"
                    title="تعبئة العمود بالعلامة الكاملة للأسماء المدخلة"
                    onClick={() =>
                      onQuickFillColumn(
                        'behavior',
                        idx,
                        formatScore(metadata.behaviorMaxPoints[idx] ?? 1)
                      )
                    }
                    className="no-print absolute bottom-0.5 inset-x-0.5 opacity-0 group-hover:opacity-100 focus:opacity-100 bg-slate-900/80 text-white text-[7px] py-0.5 rounded transition-opacity cursor-pointer"
                  >
                    تعبئة
                  </button>
                )}
              </th>
            ))}
            <th rowSpan={2} className="a4-v">
              <div className="a4-v-inner">
                {interactive ? (
                  <span
                    className="a4-inline-edit"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      updateMeta('behaviorSumLabel', e.currentTarget.textContent || '')
                    }
                  >
                    {metadata.behaviorSumLabel}
                  </span>
                ) : (
                  metadata.behaviorSumLabel
                )}
              </div>
            </th>
            {metadata.groupTitles.map((title, idx) => (
              <th key={idx} colSpan={3} className="g s">
                {interactive ? (
                  <span
                    className="a4-inline-edit block"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => updateGroupTitle(idx, e.currentTarget.textContent || '')}
                  >
                    {title}
                  </span>
                ) : (
                  title
                )}
              </th>
            ))}
            <th rowSpan={2} className="a4-v">
              <div className="a4-v-inner">
                {interactive ? (
                  <span
                    className="a4-inline-edit"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      updateMeta('skillsSumLabel', e.currentTarget.textContent || '')
                    }
                  >
                    {metadata.skillsSumLabel}
                  </span>
                ) : (
                  metadata.skillsSumLabel
                )}
              </div>
            </th>
          </tr>

          <tr>
            {[0, 1, 2, 3].map((gIdx) => {
              const base = gIdx * 3;
              return (
                <th key={gIdx} colSpan={3} className="a4-v s a4-merged-indicators relative group">
                  <div className="a4-v-inner">
                    {[0, 1, 2].map((offset) => {
                      const idx = base + offset;
                      return (
                        <div key={idx}>
                          {interactive ? (
                            <span
                              className="a4-inline-edit"
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateIndicatorHeader(idx, e.currentTarget.textContent || '')
                              }
                            >
                              {metadata.indicatorHeaders[idx]}
                            </span>
                          ) : (
                            metadata.indicatorHeaders[idx]
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {interactive && onQuickFillColumn && (
                    <button
                      type="button"
                      title="تعبئة المجموعة بالعلامة الكاملة للأسماء المدخلة"
                      onClick={() =>
                        onQuickFillColumn('indicator', base, formatScore(getGroupMaxPoints(gIdx)))
                      }
                      className="no-print absolute bottom-0.5 inset-x-1 opacity-0 group-hover:opacity-100 focus:opacity-100 bg-slate-900/80 text-white text-[7px] py-0.5 rounded transition-opacity cursor-pointer"
                    >
                      تعبئة
                    </button>
                  )}
                </th>
              );
            })}
          </tr>

          <tr className="a4-pt tabular-nums">
            <td />
            <td />
            {metadata.behaviorMaxPoints.map((pt, idx) => (
              <td key={idx}>
                {interactive ? (
                  <span
                    className="a4-inline-edit block"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => updateBehaviorMax(idx, e.currentTarget.textContent || '1')}
                  >
                    {formatScore(pt)}
                  </span>
                ) : (
                  formatScore(pt)
                )}
              </td>
            ))}
            <td>{formatScore(behaviorMaxSum)}</td>
            {[0, 1, 2, 3].map((gIdx) => {
              const maxPts = getGroupMaxPoints(gIdx);
              return (
                <td key={gIdx} colSpan={3}>
                  {interactive ? (
                    <span
                      className="a4-inline-edit block"
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => updateGroupMax(gIdx, e.currentTarget.textContent || '1.5')}
                    >
                      {formatScore(maxPts)}
                    </span>
                  ) : (
                    formatScore(maxPts)
                  )}
                </td>
              );
            })}
            <td>{formatScore(indicatorMaxSum)}</td>
            <td />
          </tr>
        </thead>

        <tbody>
          {visibleRows.map((row, rIdx) => {
            const totals = calcRowTotals(row);
            return (
              <tr key={row.id}>
                <td className="tabular-nums font-semibold">
                  {String(rIdx + 1).padStart(2, '0')}
                </td>
                <td className="nm">
                  {interactive ? (
                    <input
                      type="text"
                      data-rc={`${rIdx}-0`}
                      value={row.name}
                      onChange={(e) => updateRowName(rIdx, e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, rIdx, 0)}
                      className="a4-cell-input nm"
                      aria-label={`اسم التلميذ ${rIdx + 1}`}
                    />
                  ) : (
                    <span className="block text-right pr-1 truncate">{row.name}</span>
                  )}
                </td>

                {row.behaviors.map((val, bIdx) => (
                  <td key={bIdx}>
                    {interactive ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        data-rc={`${rIdx}-${1 + bIdx}`}
                        value={val}
                        onChange={(e) => updateBehaviorScore(rIdx, bIdx, e.target.value)}
                        onKeyDown={(e) => handleCellKeyDown(e, rIdx, 1 + bIdx)}
                        className="a4-cell-input"
                        aria-label={`سلوك ${bIdx + 1} للتلميذ ${rIdx + 1}`}
                      />
                    ) : (
                      <span className="tabular-nums">{val}</span>
                    )}
                  </td>
                ))}

                <td className="sm tabular-nums">
                  {totals.hasAnyScore ? formatScore(totals.behaviorSum) : ''}
                </td>

                {[0, 1, 2, 3].map((gIdx) => {
                  const base = gIdx * 3;
                  const hasLegacySplit =
                    (row.indicators[base + 1] ?? '').trim() !== '' ||
                    (row.indicators[base + 2] ?? '').trim() !== '';
                  const groupValue = hasLegacySplit
                    ? formatScore(
                        parseScore(row.indicators[base] ?? '') +
                          parseScore(row.indicators[base + 1] ?? '') +
                          parseScore(row.indicators[base + 2] ?? '')
                      )
                    : (row.indicators[base] ?? '');

                  return (
                    <td key={gIdx} colSpan={3}>
                      {interactive ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          data-rc={`${rIdx}-${5 + gIdx}`}
                          value={groupValue}
                          onChange={(e) => updateGroupScore(rIdx, gIdx, e.target.value)}
                          onKeyDown={(e) => handleCellKeyDown(e, rIdx, 5 + gIdx)}
                          className="a4-cell-input"
                          aria-label={`مؤشرات المجموعة ${gIdx + 1} للتلميذ ${rIdx + 1}`}
                        />
                      ) : (
                        <span className="tabular-nums">{groupValue}</span>
                      )}
                    </td>
                  );
                })}

                <td className="sm tabular-nums">
                  {totals.hasAnyScore ? formatScore(totals.skillsSum) : ''}
                </td>
                <td className="sm tabular-nums">
                  {totals.hasAnyScore ? formatScore(totals.total) : ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
