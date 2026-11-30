'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Receipt,
  CreditCard,
  Search,
  ExternalLink,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Quotation, Invoice, PaymentRecord } from '../../types/crm';
import { formatINR, formatDate } from '../../lib/formatters';
import { Badge } from '../../components/ui/Badge';

type EventCategoryFilter = 'all' | 'quotations' | 'invoices' | 'payments';
type OutcomeFilter =
  | 'all'
  | 'quote_accepted'
  | 'quote_not_accepted'
  | 'invoice_paid'
  | 'invoice_unpaid';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(raw?: string): string {
  if (!raw) return '';
  return raw.slice(0, 10);
}

function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getQuotationAcceptanceMeta(q: Quotation): {
  label: string;
  isAccepted: boolean;
  tone: 'green' | 'amber' | 'red';
} {
  if (q.status === 'Accepted' || q.status === 'Converted') {
    return {
      label: q.status === 'Converted' ? 'Accepted (Converted)' : 'Accepted',
      isAccepted: true,
      tone: 'green',
    };
  }
  if (q.status === 'Rejected' || q.status === 'Expired') {
    return {
      label: `Not Accepted (${q.status})`,
      isAccepted: false,
      tone: 'red',
    };
  }
  return {
    label: `Not Accepted Yet (${q.status})`,
    isAccepted: false,
    tone: 'amber',
  };
}

function getInvoicePaymentMeta(inv: Invoice): {
  label: string;
  isPaid: boolean;
  tone: 'green' | 'amber' | 'red';
} {
  if (inv.status === 'Paid' || (inv.grandTotal > 0 && inv.balanceDue <= 0)) {
    return {
      label: 'Payment Received',
      isPaid: true,
      tone: 'green',
    };
  }
  if (inv.status === 'Partially Paid' || (inv.amountPaid > 0 && inv.balanceDue > 0)) {
    return {
      label: `Partially Paid (${formatINR(inv.amountPaid)} of ${formatINR(inv.grandTotal)})`,
      isPaid: false,
      tone: 'amber',
    };
  }
  if (inv.status === 'Cancelled') {
    return {
      label: 'Cancelled',
      isPaid: false,
      tone: 'red',
    };
  }
  return {
    label: `Payment Not Received (${inv.status})`,
    isPaid: false,
    tone: 'red',
  };
}

const pillToneStyles: Record<'green' | 'amber' | 'red', { bg: string; color: string; border: string }> = {
  green: { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
  amber: { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  red: { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' },
};

export default function CalendarPage() {
  const { quotations, invoices, payments, searchQuery, isLoading } = useCrm();

  const today = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [categoryFilter, setCategoryFilter] = useState<EventCategoryFilter>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [localSearch, setLocalSearch] = useState('');

  const combinedSearch = (localSearch || searchQuery).trim().toLowerCase();
  const currentMonthKey = getMonthKey(viewYear, viewMonth);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(y => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(y => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const goToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(formatDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const filteredQuotations = useMemo(() => {
    if (categoryFilter === 'invoices' || categoryFilter === 'payments') return [];
    if (outcomeFilter === 'invoice_paid' || outcomeFilter === 'invoice_unpaid') return [];

    return quotations.filter(q => {
      const matchesSearch =
        !combinedSearch ||
        q.clientName.toLowerCase().includes(combinedSearch) ||
        q.quotationNumber.toLowerCase().includes(combinedSearch) ||
        q.projectTitle.toLowerCase().includes(combinedSearch);
      if (!matchesSearch) return false;

      const meta = getQuotationAcceptanceMeta(q);
      if (outcomeFilter === 'quote_accepted' && !meta.isAccepted) return false;
      if (outcomeFilter === 'quote_not_accepted' && meta.isAccepted) return false;
      return true;
    });
  }, [quotations, categoryFilter, outcomeFilter, combinedSearch]);

  const filteredInvoices = useMemo(() => {
    if (categoryFilter === 'quotations' || categoryFilter === 'payments') return [];
    if (outcomeFilter === 'quote_accepted' || outcomeFilter === 'quote_not_accepted') return [];

    return invoices.filter(inv => {
      const matchesSearch =
        !combinedSearch ||
        inv.clientName.toLowerCase().includes(combinedSearch) ||
        inv.invoiceNumber.toLowerCase().includes(combinedSearch) ||
        inv.projectTitle.toLowerCase().includes(combinedSearch);
      if (!matchesSearch) return false;

      const meta = getInvoicePaymentMeta(inv);
      if (outcomeFilter === 'invoice_paid' && !meta.isPaid) return false;
      if (outcomeFilter === 'invoice_unpaid' && meta.isPaid) return false;
      return true;
    });
  }, [invoices, categoryFilter, outcomeFilter, combinedSearch]);

  const filteredPayments = useMemo(() => {
    if (categoryFilter === 'quotations' || categoryFilter === 'invoices') return [];
    if (outcomeFilter === 'quote_accepted' || outcomeFilter === 'quote_not_accepted' || outcomeFilter === 'invoice_unpaid') {
      return [];
    }

    return payments.filter(p => {
      if (!combinedSearch) return true;
      return (
        p.clientName.toLowerCase().includes(combinedSearch) ||
        p.paymentNumber.toLowerCase().includes(combinedSearch) ||
        p.invoiceNumber.toLowerCase().includes(combinedSearch)
      );
    });
  }, [payments, categoryFilter, outcomeFilter, combinedSearch]);

  // Group events by YYYY-MM-DD
  const eventsByDay = useMemo(() => {
    const map: Record<
      string,
      {
        quotations: Quotation[];
        invoices: Invoice[];
        payments: PaymentRecord[];
      }
    > = {};

    const ensureDay = (dateKey: string) => {
      if (!map[dateKey]) {
        map[dateKey] = { quotations: [], invoices: [], payments: [] };
      }
      return map[dateKey];
    };

    filteredQuotations.forEach(q => {
      const key = toDateKey(q.quotationDate || q.createdAt);
      if (key) ensureDay(key).quotations.push(q);
    });

    filteredInvoices.forEach(inv => {
      const key = toDateKey(inv.invoiceDate || inv.createdAt);
      if (key) ensureDay(key).invoices.push(inv);
    });

    filteredPayments.forEach(p => {
      const key = toDateKey(p.paymentDate);
      if (key) ensureDay(key).payments.push(p);
    });

    return map;
  }, [filteredQuotations, filteredInvoices, filteredPayments]);

  // Monthly KPI summary (based on viewed month)
  const monthSummary = useMemo(() => {
    const monthQuotes = filteredQuotations.filter(q =>
      toDateKey(q.quotationDate || q.createdAt).startsWith(currentMonthKey)
    );
    const acceptedQuotes = monthQuotes.filter(q => getQuotationAcceptanceMeta(q).isAccepted);

    const monthInvoices = filteredInvoices.filter(inv =>
      toDateKey(inv.invoiceDate || inv.createdAt).startsWith(currentMonthKey)
    );
    const paidInvoices = monthInvoices.filter(inv => getInvoicePaymentMeta(inv).isPaid);
    const unpaidInvoices = monthInvoices.filter(inv => !getInvoicePaymentMeta(inv).isPaid && inv.status !== 'Cancelled');

    const monthPayments = filteredPayments.filter(p =>
      toDateKey(p.paymentDate).startsWith(currentMonthKey) && p.status !== 'Refunded'
    );
    const totalPaymentReceived = monthPayments.reduce((acc, p) => acc + p.amount, 0);
    const totalInvoicedAmount = monthInvoices.reduce((acc, inv) => acc + inv.grandTotal, 0);
    const totalPendingBalance = unpaidInvoices.reduce((acc, inv) => acc + inv.balanceDue, 0);

    return {
      monthQuotes,
      acceptedQuotesCount: acceptedQuotes.length,
      notAcceptedQuotesCount: monthQuotes.length - acceptedQuotes.length,
      monthInvoices,
      paidInvoicesCount: paidInvoices.length,
      unpaidInvoicesCount: unpaidInvoices.length,
      totalInvoicedAmount,
      totalPendingBalance,
      monthPayments,
      totalPaymentReceived,
    };
  }, [filteredQuotations, filteredInvoices, filteredPayments, currentMonthKey]);

  // Calendar grid cells
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateKey: string }> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, dateKey: `empty-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateKey: formatDateKey(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: `empty-end-${cells.length}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = eventsByDay[selectedDate] || {
    quotations: [],
    invoices: [],
    payments: [],
  };

  const selectedDayTotalCount =
    selectedDayEvents.quotations.length +
    selectedDayEvents.invoices.length +
    selectedDayEvents.payments.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#171717', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarDays size={20} color="#2563EB" />
            <span>Quotation & Invoice Calendar</span>
          </h1>
          <p style={{ fontSize: '13px', color: '#737373', marginTop: '2px' }}>
            Track quotations given (accepted or not) and invoices given (payment received or pending) by date.
          </p>
        </div>

        {/* Month Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={goToPrevMonth}
            aria-label="Previous month"
            style={{
              padding: '0.45rem 0.65rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <div style={{
            minWidth: '155px',
            textAlign: 'center',
            fontWeight: 700,
            fontSize: '14px',
            color: '#171717',
            padding: '0.45rem 0.75rem',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '6px',
          }}>
            {monthLabel}
          </div>
          <button
            type="button"
            onClick={goToNextMonth}
            aria-label="Next month"
            style={{
              padding: '0.45rem 0.65rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={16} />
          </button>
          <button
            type="button"
            onClick={goToToday}
            style={{
              padding: '0.45rem 0.85rem',
              backgroundColor: '#171717',
              color: '#FFFFFF',
              borderRadius: '6px',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Today
          </button>
        </div>
      </div>

      {/* Month KPI Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '0.85rem',
      }}>
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '0.9rem 1rem' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#737373' }}>Quotations Given ({monthLabel})</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#171717', marginTop: '4px' }}>
            {monthSummary.monthQuotes.length}
          </div>
          <div style={{ fontSize: '12px', marginTop: '4px', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ color: '#15803D', fontWeight: 600 }}>{monthSummary.acceptedQuotesCount} Accepted</span>
            <span style={{ color: '#B45309', fontWeight: 600 }}>{monthSummary.notAcceptedQuotesCount} Not Accepted</span>
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '0.9rem 1rem' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#737373' }}>Invoices Given ({monthLabel})</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#171717', marginTop: '4px' }}>
            {monthSummary.monthInvoices.length}{' '}
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#4B5563' }}>
              ({formatINR(monthSummary.totalInvoicedAmount)})
            </span>
          </div>
          <div style={{ fontSize: '12px', marginTop: '4px', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ color: '#15803D', fontWeight: 600 }}>{monthSummary.paidInvoicesCount} Paid</span>
            <span style={{ color: '#B91C1C', fontWeight: 600 }}>{monthSummary.unpaidInvoicesCount} Unpaid / Partial</span>
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '0.9rem 1rem' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#737373' }}>Payments Received ({monthLabel})</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#15803D', marginTop: '4px' }}>
            {formatINR(monthSummary.totalPaymentReceived)}
          </div>
          <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px' }}>
            {monthSummary.monthPayments.length} payment transaction{monthSummary.monthPayments.length === 1 ? '' : 's'}
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '0.9rem 1rem' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#737373' }}>Pending Balance (Month Invoices)</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: monthSummary.totalPendingBalance > 0 ? '#B91C1C' : '#171717', marginTop: '4px' }}>
            {formatINR(monthSummary.totalPendingBalance)}
          </div>
          <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px' }}>
            {monthSummary.unpaidInvoicesCount} invoice{monthSummary.unpaidInvoicesCount === 1 ? '' : 's'} awaiting settlement
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '8px',
        padding: '0.75rem 1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          {(
            [
              { key: 'all', label: 'All Activity' },
              { key: 'quotations', label: 'Quotations Given' },
              { key: 'invoices', label: 'Invoices Given' },
              { key: 'payments', label: 'Payments Received' },
            ] as Array<{ key: EventCategoryFilter; label: string }>
          ).map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategoryFilter(tab.key)}
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '12px',
                fontWeight: 600,
                border: '1px solid',
                borderColor: categoryFilter === tab.key ? '#171717' : '#E5E7EB',
                backgroundColor: categoryFilter === tab.key ? '#171717' : '#FFFFFF',
                color: categoryFilter === tab.key ? '#FFFFFF' : '#4B5563',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value as OutcomeFilter)}
            style={{
              padding: '0.4rem 0.65rem',
              borderRadius: '6px',
              border: '1px solid #E5E7EB',
              fontSize: '12.5px',
              color: '#171717',
              backgroundColor: '#FFFFFF',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="quote_accepted">Quotation: Accepted</option>
            <option value="quote_not_accepted">Quotation: Not Accepted</option>
            <option value="invoice_paid">Invoice: Payment Received</option>
            <option value="invoice_unpaid">Invoice: Payment Pending / Unpaid</option>
          </select>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            border: '1px solid #E5E7EB',
            borderRadius: '6px',
            padding: '0.35rem 0.6rem',
            backgroundColor: '#F9FAFB',
          }}>
            <Search size={14} color="#737373" />
            <input
              type="text"
              placeholder="Filter client, quote#, inv#..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '12.5px',
                width: '175px',
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Calendar + Day Inspector Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 2fr) minmax(300px, 1fr)',
        gap: '1rem',
        alignItems: 'start',
      }}>
        {/* Monthly Calendar Grid */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          {/* Weekday Headers */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            backgroundColor: '#F9FAFB',
            borderBottom: '1px solid #E5E7EB',
          }}>
            {WEEKDAYS.map(day => (
              <div
                key={day}
                style={{
                  padding: '0.6rem 0.5rem',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: '#6B7280',
                  textAlign: 'center',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          }}>
            {calendarDays.map((cell, idx) => {
              if (cell.day === null) {
                return (
                  <div
                    key={cell.dateKey}
                    style={{
                      minHeight: '108px',
                      backgroundColor: '#FAFAFA',
                      borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid #F3F4F6',
                      borderBottom: '1px solid #F3F4F6',
                    }}
                  />
                );
              }

              const dayEvents = eventsByDay[cell.dateKey] || {
                quotations: [],
                invoices: [],
                payments: [],
              };
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDate;
              const totalCount =
                dayEvents.quotations.length +
                dayEvents.invoices.length +
                dayEvents.payments.length;

              const previewPills: Array<{
                id: string;
                text: string;
                tone: 'green' | 'amber' | 'red';
              }> = [];

              dayEvents.quotations.forEach(q => {
                const meta = getQuotationAcceptanceMeta(q);
                previewPills.push({
                  id: `q-${q.id}`,
                  text: `Q: ${q.clientName} (${meta.isAccepted ? 'Acc' : q.status})`,
                  tone: meta.tone,
                });
              });

              dayEvents.invoices.forEach(inv => {
                const meta = getInvoicePaymentMeta(inv);
                previewPills.push({
                  id: `i-${inv.id}`,
                  text: `INV: ${inv.clientName} (${meta.isPaid ? 'Paid' : inv.status === 'Partially Paid' ? 'Partial' : 'Unpaid'})`,
                  tone: meta.tone,
                });
              });

              dayEvents.payments.forEach(p => {
                previewPills.push({
                  id: `p-${p.id}`,
                  text: `PAY: ${formatINR(p.amount)}`,
                  tone: 'green',
                });
              });

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  style={{
                    minHeight: '108px',
                    padding: '0.45rem',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid #F3F4F6',
                    borderBottom: '1px solid #F3F4F6',
                    outline: isSelected ? '2px solid #2563EB' : 'none',
                    outlineOffset: '-2px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '24px',
                        height: '24px',
                        borderRadius: '9999px',
                        fontSize: '12px',
                        fontWeight: isToday || isSelected ? 700 : 600,
                        backgroundColor: isToday ? '#2563EB' : 'transparent',
                        color: isToday ? '#FFFFFF' : '#171717',
                      }}
                    >
                      {cell.day}
                    </span>
                    {totalCount > 0 && (
                      <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#6B7280' }}>
                        {totalCount}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', width: '100%' }}>
                    {previewPills.slice(0, 3).map(pill => {
                      const tone = pillToneStyles[pill.tone];
                      return (
                        <div
                          key={pill.id}
                          title={pill.text}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 600,
                            padding: '2px 5px',
                            borderRadius: '4px',
                            backgroundColor: tone.bg,
                            color: tone.color,
                            border: `1px solid ${tone.border}`,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {pill.text}
                        </div>
                      );
                    })}
                    {previewPills.length > 3 && (
                      <div style={{ fontSize: '10px', fontWeight: 600, color: '#4B5563', paddingLeft: '2px' }}>
                        +{previewPills.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details Panel */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}>
          <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '0.75rem' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' }}>
              Selected Date
            </div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#171717', marginTop: '2px' }}>
              {formatDate(selectedDate)}
            </div>
            <div style={{ fontSize: '12px', color: '#737373', marginTop: '2px' }}>
              {selectedDayTotalCount === 0
                ? 'No quotations, invoices, or payments recorded on this date.'
                : `${selectedDayEvents.quotations.length} quotation(s), ${selectedDayEvents.invoices.length} invoice(s), ${selectedDayEvents.payments.length} payment(s)`}
            </div>
          </div>

          {isLoading ? (
            <div style={{ fontSize: '13px', color: '#737373' }}>Loading calendar data...</div>
          ) : selectedDayTotalCount === 0 ? (
            <div style={{
              padding: '1.5rem 1rem',
              textAlign: 'center',
              backgroundColor: '#F9FAFB',
              borderRadius: '6px',
              border: '1px dashed #E5E7EB',
              fontSize: '12.5px',
              color: '#6B7280',
            }}>
              Click any highlighted day on the calendar to inspect quotations and invoices for that date.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Quotations Given */}
              {selectedDayEvents.quotations.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={14} color="#2563EB" />
                    <span>Quotations Given ({selectedDayEvents.quotations.length})</span>
                  </div>
                  {selectedDayEvents.quotations.map(q => {
                    const meta = getQuotationAcceptanceMeta(q);
                    const tone = pillToneStyles[meta.tone];
                    return (
                      <div
                        key={q.id}
                        style={{
                          border: '1px solid #E5E7EB',
                          borderRadius: '6px',
                          padding: '0.7rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#171717' }}>{q.clientName}</div>
                            <div style={{ fontSize: '11.5px', color: '#6B7280', fontFamily: 'monospace' }}>
                              {q.quotationNumber} • {q.projectTitle}
                            </div>
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: '#171717' }}>
                            {formatINR(q.grandTotal)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: tone.bg,
                            color: tone.color,
                            border: `1px solid ${tone.border}`,
                          }}>
                            {meta.tone === 'green' ? <CheckCircle2 size={12} /> : meta.tone === 'red' ? <XCircle size={12} /> : <Clock size={12} />}
                            <span>{meta.label}</span>
                          </span>
                          <Link
                            href={`/quotations/${q.id}`}
                            style={{ fontSize: '11.5px', fontWeight: 600, color: '#2563EB', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                          >
                            <span>View</span>
                            <ExternalLink size={11} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Invoices Given */}
              {selectedDayEvents.invoices.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Receipt size={14} color="#7C3AED" />
                    <span>Invoices Given ({selectedDayEvents.invoices.length})</span>
                  </div>
                  {selectedDayEvents.invoices.map(inv => {
                    const meta = getInvoicePaymentMeta(inv);
                    const tone = pillToneStyles[meta.tone];
                    return (
                      <div
                        key={inv.id}
                        style={{
                          border: '1px solid #E5E7EB',
                          borderRadius: '6px',
                          padding: '0.7rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#171717' }}>{inv.clientName}</div>
                            <div style={{ fontSize: '11.5px', color: '#6B7280', fontFamily: 'monospace' }}>
                              {inv.invoiceNumber} • {inv.projectTitle}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#171717' }}>
                              {formatINR(inv.grandTotal)}
                            </div>
                            {inv.balanceDue > 0 && (
                              <div style={{ fontSize: '11px', color: '#B91C1C', fontWeight: 600 }}>
                                Due: {formatINR(inv.balanceDue)}
                              </div>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: tone.bg,
                            color: tone.color,
                            border: `1px solid ${tone.border}`,
                          }}>
                            {meta.tone === 'green' ? <CheckCircle2 size={12} /> : meta.tone === 'red' ? <XCircle size={12} /> : <Clock size={12} />}
                            <span>{meta.label}</span>
                          </span>
                          <Link
                            href={`/invoices/${inv.id}`}
                            style={{ fontSize: '11.5px', fontWeight: 600, color: '#2563EB', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                          >
                            <span>View</span>
                            <ExternalLink size={11} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Payments Received */}
              {selectedDayEvents.payments.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={14} color="#15803D" />
                    <span>Payments Received ({selectedDayEvents.payments.length})</span>
                  </div>
                  {selectedDayEvents.payments.map(p => (
                    <div
                      key={p.id}
                      style={{
                        border: '1px solid #DCFCE7',
                        backgroundColor: '#F0FDF4',
                        borderRadius: '6px',
                        padding: '0.7rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#171717' }}>{p.clientName}</div>
                        <div style={{ fontSize: '11.5px', color: '#4B5563' }}>
                          {p.paymentNumber} • Inv: {p.invoiceNumber} • {p.paymentMode}
                        </div>
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#15803D' }}>
                        +{formatINR(p.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Month Activity Tables (Quotations Given & Invoices Given in Selected Month) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '1rem',
      }}>
        {/* Month Quotations Table */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #E5E7EB',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#171717' }}>
              Quotations Given in {monthLabel}
            </div>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 600 }}>
              {monthSummary.monthQuotes.length} total
            </span>
          </div>

          {monthSummary.monthQuotes.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '13px', color: '#737373' }}>
              No quotations given in {monthLabel}.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', textAlign: 'left', color: '#6B7280' }}>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Date</th>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Client / Quote #</th>
                    <th style={{ padding: '0.6rem 0.85rem', textAlign: 'right' }}>Amount</th>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Accepted?</th>
                  </tr>
                </thead>
                <tbody>
                  {monthSummary.monthQuotes.map(q => {
                    const meta = getQuotationAcceptanceMeta(q);
                    return (
                      <tr key={q.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '0.6rem 0.85rem', whiteSpace: 'nowrap', color: '#4B5563' }}>
                          {formatDate(q.quotationDate || q.createdAt)}
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem' }}>
                          <Link href={`/quotations/${q.id}`} style={{ fontWeight: 700, color: '#171717' }}>
                            {q.clientName}
                          </Link>
                          <div style={{ fontSize: '11px', color: '#6B7280', fontFamily: 'monospace' }}>
                            {q.quotationNumber}
                          </div>
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem', textAlign: 'right', fontWeight: 600 }}>
                          {formatINR(q.grandTotal)}
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem' }}>
                          <Badge status={q.status} />
                          <div style={{ fontSize: '11px', color: meta.isAccepted ? '#15803D' : '#6B7280', marginTop: '2px' }}>
                            {meta.isAccepted ? 'Accepted' : 'Not accepted'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Month Invoices Table */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #E5E7EB',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#171717' }}>
              Invoices Given in {monthLabel}
            </div>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 600 }}>
              {monthSummary.monthInvoices.length} total
            </span>
          </div>

          {monthSummary.monthInvoices.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '13px', color: '#737373' }}>
              No invoices given in {monthLabel}.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', textAlign: 'left', color: '#6B7280' }}>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Date</th>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Client / Invoice #</th>
                    <th style={{ padding: '0.6rem 0.85rem', textAlign: 'right' }}>Total / Due</th>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Payment?</th>
                  </tr>
                </thead>
                <tbody>
                  {monthSummary.monthInvoices.map(inv => {
                    const meta = getInvoicePaymentMeta(inv);
                    return (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '0.6rem 0.85rem', whiteSpace: 'nowrap', color: '#4B5563' }}>
                          {formatDate(inv.invoiceDate || inv.createdAt)}
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem' }}>
                          <Link href={`/invoices/${inv.id}`} style={{ fontWeight: 700, color: '#171717' }}>
                            {inv.clientName}
                          </Link>
                          <div style={{ fontSize: '11px', color: '#6B7280', fontFamily: 'monospace' }}>
                            {inv.invoiceNumber}
                          </div>
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem', textAlign: 'right' }}>
                          <div style={{ fontWeight: 600 }}>{formatINR(inv.grandTotal)}</div>
                          {inv.balanceDue > 0 && (
                            <div style={{ fontSize: '11px', color: '#B91C1C' }}>
                              Due {formatINR(inv.balanceDue)}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem' }}>
                          <Badge status={inv.status} />
                          <div style={{ fontSize: '11px', color: meta.isPaid ? '#15803D' : '#6B7280', marginTop: '2px' }}>
                            {meta.isPaid ? 'Received' : inv.amountPaid > 0 ? 'Partial' : 'Not received'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
